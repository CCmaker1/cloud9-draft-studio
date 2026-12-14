import {it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
import {objectives,profiles,parseGrid,scout,samples,parseGridFile,recommend,play,advance,type Draft} from '../src/engine'
const raw=readFileSync('public/synthetic-grid.json','utf8')
it('matches pasted and uploaded series states and resolves side names',async()=>{
 const fromFile=await parseGridFile(new File([raw],'fixture.json'))
 expect(fromFile).toEqual(parseGrid(raw))
 const left=scout(fromFile,'Synthetic Coast'),right=scout(fromFile,'Synthetic Ridge')
 expect(left.tempo.control.dragon).toEqual({count:3,total:4,rate:75})
 expect(right.tempo.control.dragon.rate).toBe(25)
 expect(left.tempo.routes.bot.rate).toBe(100)
 expect(right.tempo.routes.top.rate).toBe(100)
 expect(right.tempo.control.firstTower.rate).toBe(0)
 expect(left.tempo.control.grubs.rate).toBe(33)
 expect(left.tempo.control.herald.rate).toBe(100)
 expect(left.tempo.control.baron.rate).toBe(50)
})
it('merges a late partial update without discarding the draft or the opposing side',()=>{
 const updated=raw.replace(/\s/g,'')+'\n'+JSON.stringify({seriesState:{games:[{id:'g1',teams:[{id:'a',objectives:{dragon:1}}]}]}})
 const result=parseGrid(updated)
 expect(result[0].actions).toHaveLength(20)
 expect(result[0].macro?.control?.dragon).toEqual({blue:1,red:1})
})
it('weights by observed captures, not average percentages',()=>{
 const team=scout(samples,'Northstar')
 expect(team.tempo.control.grubs).toEqual({count:5,total:6,rate:83})
 expect(team.tempo.routes.invade.rate).toBe(50)
 expect(team.tempo.control.firstTower.rate).toBe(50)
})
it('does not fabricate observations when macro fields are absent',()=>{
 const x=scout([{...samples[0],macro:undefined}],'Northstar')
 expect(x.tempo.control.baron.rate).toBeNull()
 expect(x.tempo.routes.bot.rate).toBeNull()
})
it('covers five objective types and twenty tagged games in each fictional profile',()=>{
 expect(profiles).toHaveLength(2)
 for(const p of profiles){
  expect(p.label).toBe('Synthetic Pro Series Sample')
  expect(Object.values(p.tempo.routes).reduce((s,r)=>s+r.count,0)).toBe(20)
  for(const o of objectives)expect(p.tempo.control[o].rate).toBeGreaterThan(0)
 }
})
it.each([{control:{dragon:{blue:-1,red:2}}},{control:{firstTower:{blue:1,red:1}}},{routes:{red:'unknown'}},{control:{baron:{blue:1}}}])('rejects invalid macro %j',macro=>{
 expect(()=>parseGrid(JSON.stringify({...samples[0],macro}))).toThrow()
})
it.each([{winner:'invalid'},{actions:[null]},{actions:[{type:'unban',id:'vi'}]},{actions:[{side:'purple',type:'ban',id:'vi'}]}])('rejects invalid match %j',bad=>{
 expect(()=>parseGrid(JSON.stringify({...samples[0],...bad}))).toThrow()
})
it('filters all bans, picks and series locks at every step',()=>{
 let d:Draft=advance({...samples[0],fearless:[]})
 for(let i=0;i<20;i++){
  const blocked=new Set([...d.fearless,...d.actions.map(a=>a.id)])
  const top=recommend(d)
  expect(top).toHaveLength(5)
  expect(top.every(x=>!blocked.has(x.champion.id))).toBe(true)
  d=play(d,top[0].champion.id)
 }
})

