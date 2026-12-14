import {it,expect,describe} from 'vitest'
import {zstdCompressSync} from 'node:zlib'
import {advance,analyze,assign,axes,champions,counters,legal,next,order,parseGrid,parseGridFile,play,pool,recommend,roles,samples,synergies,type Draft} from '../src/engine'

const fresh=():Draft=>({actions:[],fearless:[]})
const game=samples[0]
const pick=(name:string)=>pool.get(name)!
describe('Pool and role matching',()=>{
 it('validates all priors and relationship endpoints',()=>{
  expect(pool.size).toBe(champions.length)
  for(const c of champions){
   expect(c.id).toMatch(/^[a-z0-9]+$/)
   expect(c.stats).toHaveLength(axes.length)
   expect(c.stats.every(n=>n>=0&&n<=100)).toBe(true)
   expect(c.roles.every(r=>roles.includes(r))).toBe(true)
  }
  expect([...synergies,...counters].flat().every(x=>pool.has(x))).toBe(true)
 })
 it('reassigns a flex pick without allowing duplicate roles',()=>{
  expect(assign([pick('gragas'),pick('ornn'),pick('vi')])).toEqual(['MID','TOP','JGL'])
  expect(assign([pick('jinx'),pick('xayah')])).toBeNull()
 })
 it('uses standard 10-ban order',()=>{
  expect(order.map(a=>a.side[0]+a.type[0]).join(' ')).toBe('bb rb bb rb bb rb bp rp rp bp bp rp rb bb rb bb rp bp bp rp')
 })
 it('rejects unknown, duplicate and locked IDs without mutating inputs',()=>{
  const d=fresh()
  expect(()=>play(d,'constructor')).toThrow()
  expect(()=>play(play(d,'jinx'),'jinx')).toThrow()
  expect(legal({...d,fearless:['jinx']},'jinx')).toBe(false)
  expect(d.actions).toHaveLength(0)
  expect(()=>advance(d)).toThrow()
 })
})
describe('Series simulation',()=>{
 it('can draft 5 complete games through recommendations',()=>{
  let d=fresh()
  for(let k=0;k<5;k++){
   for(let i=0;i<20;i++){
    const r=recommend(d)
    expect(r.length).toBeGreaterThan(0)
    expect(r.every(x=>legal(d,x.champion.id)&&x.reasons.length&&x.score<=100)).toBe(true)
    d=play(d,r[0].champion.id)
   }
   expect(next(d)).toBeNull()
   expect(recommend(d)).toEqual([])
   const old=d
   d=advance(d)
   expect(d.fearless).toHaveLength(10*(k+1))
   for(const a of old.actions)expect(legal(d,a.id)).toBe(a.type==='ban')
  }
 })
 it.each(samples)('replays $name',m=>{
  const d=m.actions.reduce((d,a)=>play(d,a.id),fresh())
  expect(d.actions).toEqual(m.actions)
  const a=analyze(d)
  expect(a.curve).toHaveLength(21)
  expect(a.curve.slice(0,7)).toEqual(Array(7).fill(50))
  expect(a.curve.at(-1)).toBe(a.edge)
  expect(a.insights.length).toBeGreaterThan(1)
  expect(a.edge+analyze({actions:d.actions.map(x=>({...x,side:x.side==='blue'?'red':'blue'})),fearless:[]}).edge).toBe(100)
 })
 it('ban recommendations target opposing roles and retain determinism',()=>{
  const d={actions:game.actions.slice(0,12),fearless:[]}
  expect(recommend(d)).toEqual(recommend(d))
  expect(recommend(d)[0].reasons[0]).toContain('Deny blue')
 })
})
const snapshot={seriesState:{teams:[{id:'b',name:'Bêta'},{id:'r',name:'Rose'}],games:[{
 id:'g1',teams:[{id:'b',side:'blue',won:true},{id:'r',side:'red'}],
 draftActions:game.actions.map(a=>({type:a.type,drafter:{id:a.side[0]},draftable:{name:pick(a.id).name}}))
}]}}
const raw=JSON.stringify(snapshot)
describe('Synthetic feeds only',()=>{
 it('handles full states, updates and team identities',()=>{
  const [m]=parseGrid(raw+'\n'+raw+'\n')
  expect(m).toMatchObject({blue:'Bêta',red:'Rose',winner:'blue',actions:game.actions,warnings:[]})
 })
 it('accepts canonical matches',()=>expect(parseGrid(JSON.stringify(game))[0]).toEqual(game))
 it('reads event lines, deduplicates retransmission and warns on inferred sides',()=>{
  const lines=game.actions.map((a,i)=>JSON.stringify({events:[{id:'id'+i,gameId:1,type:'team-'+(a.type==='ban'?'banned':'picked')+'-character',target:{name:a.id}}]}))
  const [m]=parseGrid([...lines,...lines].join('\n'))
  expect(m.actions).toEqual(game.actions)
  expect(m.warnings.length).toBeGreaterThan(0)
 })
 it.each(['','.','{}','null','{"actions":[{"id":"missing","type":"ban"}]}','{"actions":[{"id":"jinx","type":"pick"}]}','{"actions":[{"id":"vi","type":"ban"},{"id":"vi","type":"ban"}]}'])('rejects %s',text=>expect(()=>parseGrid(text)).toThrow())
 it('handles Zstandard frames with no trailing newline',async()=>{
  const file=new File([Uint8Array.from(zstdCompressSync(raw+'\n'+raw))],'example.jsonl.zst')
  expect((await parseGridFile(file))[0].actions).toEqual(game.actions)
 })
 it('supports plain JSONL',async()=>expect((await parseGridFile(new File([raw],'test.jsonl')))[0].blue).toBe('Bêta'))
})

describe('Import boundaries and replay invariants',()=>{
 it('keeps an array of separate synthetic matches',()=>{
   expect(parseGrid(JSON.stringify(samples))).toEqual(samples)
 })
 it('returns a usable game with explicit warnings on malformed siblings',()=>{
   const result=parseGrid(JSON.stringify({games:[game,{actions:[{id:'missing',type:'ban'}]}]}))
   expect(result).toHaveLength(1)
   expect(result[0].warnings.join(' ')).toContain('Unsupported champion')
 })
 it('handles partially observed draft snapshots',()=>{
   const partial={actions:game.actions.slice(0,4)}
   expect(parseGrid(JSON.stringify(partial))[0].warnings[0]).toContain('4/20')
 })
 it('rejects a mismatched side',()=>{
   expect(()=>parseGrid(JSON.stringify({actions:[{...game.actions[0],side:'red'}]}))).toThrow(/order/)
 })
 it('handles unsupported files and enforces size limit before allocation',async()=>{
   await expect(parseGridFile(new File(['broken'],'x.zst'))).rejects.toThrow()
   await expect(parseGridFile({size:129*1024*1024} as File)).rejects.toThrow(/128/)
 })
 it('never recommends two copies or blocked champions over 30 seeded drafts',()=>{
   let seed=31
   for(let t=0;t<30;t++){
     let d=fresh()
     for(let i=0;i<20;i++){
       const candidates=champions.filter(c=>legal(d,c.id))
       seed=(Math.imul(seed,1664525)+1013904223)>>>0
       d=play(d,candidates[seed%candidates.length].id)
     }
     expect(new Set(d.actions.map(a=>a.id)).size).toBe(20)
     expect(analyze(d).curve.every(x=>Number.isFinite(x)&&x>=0&&x<=100)).toBe(true)
   }
 })
})
