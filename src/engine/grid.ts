import {readMacro} from './tempo'
import {Decompress} from 'fzstd'
import {keyOf,pool} from './pool'
import type {Action,Match,Side} from './types'
import {order,legal} from './index'

type Row = Record<string,any>
const list=(x:unknown):Row[]=>Array.isArray(x)?x.filter(v=>v&&typeof v==='object'):[]
const label=(v:unknown)=>typeof v==='string'?v.trim().slice(0,120):''
const sideOf=(v:unknown):Side|undefined=>{
 const s=label(v).toLowerCase()
 if(s==='blue'||s==='red')return s
}
const alias:Record<string,string>={monkeyking:'wukong',renata:'renataglasc',nunu:'nunuandwillump'}
function normalize(game:Row,teams:Row[],fallback:string):Match{
 const raw=list(game.draftActions??game.actions)
 const teamRows:Partial<Record<Side,Row>>={}
 if(game.winner!=null&&!sideOf(game.winner))throw Error('Invalid winner side')
 const names={blue:'Blue',red:'Red'}
 const sides=new Map<string,Side>()
 let winner=sideOf(game.winner)
 for(const t of list(game.teams)){
  const s=sideOf(t.side??t.color)
  if(!s)continue
  if(teamRows[s])throw Error('Duplicate team side')
  teamRows[s]=t
  if(t.id!=null)sides.set(String(t.id),s)
  names[s]=label(t.name)||label(teams.find(x=>String(x.id)===String(t.id))?.name)||names[s]
  if(t.won===true){
   if(winner&&winner!==s)throw Error('Conflicting winner')
   winner=s
  }
 }
 const actions:Action[]=[],warnings:string[]=[]
 for(const a of raw){
  const expected=order[actions.length]
  if(!expected)throw Error('More than 20 actions in one game')
  const kind=label(a.type??a.actionType).toLowerCase()
  const type=['ban','banned','team-banned-character'].includes(kind)?'ban':['pick','picked','team-picked-character'].includes(kind)?'pick':null
  const who=a.drafter??a.actor??a.team
  if(a.side!=null&&!sideOf(a.side))throw Error('Invalid draft side')
  const side=sideOf(a.side??who?.side)??sides.get(String(who?.id??a.teamId??a.drafterId))
  if(!side)warnings.push('Side inferred from standard order at step '+(actions.length+1))
  if(type!==expected.type || (side&&side!==expected.side))throw Error('Unexpected draft order at step '+(actions.length+1))
  const item=a.draftable??a.character??a.champion??a.target
  const k=keyOf(label(item?.name??item?.character?.name??item?.state?.name??item??a.characterName??a.id))
  const id=Object.hasOwn(alias,k)?alias[k]:k
  if(!pool.has(id))throw Error('Unsupported champion at step '+(actions.length+1)+': '+(k||'missing name'))
  if(actions.some(x=>x.id===id))throw Error('Duplicate champion: '+id)
  if(!legal({actions,fearless:[]},id))warnings.push('Off-role pick at step '+(actions.length+1)+'; review only')
  actions.push({...expected,id})
 }
 if(!actions.length)throw Error('No draft actions')
 if(actions.length<20)warnings.push('Partial draft: '+actions.length+'/20')
 const blue=label(game.blue)||names.blue,red=label(game.red)||names.red
 if(blue===red)throw Error('Expected two distinct teams')
 const macro=readMacro(game,teamRows,warnings)
 return {name:label(game.name)||fallback,blue,red,actions,winner,warnings,...(macro?{macro}:{})}
}
class Feed {
 games=new Map<string,Row>()
 teams:Row[]=[]
 events=new Map<string,Row[]>()
 seen=new Set<string>()
 row(x:Row){
  if(!x||typeof x!=='object')throw Error('Expected a JSON object')
  const state=x.seriesState??x.data?.seriesState??x
  if(list(state.teams).length)this.teams=list(state.teams)
  const games=state.draftActions||state.actions?[state]:list(state.games)
  games.forEach((g:Row,i:number)=>{
   const id=String(g.id??g.gameId??g.sequenceNumber??i+1)
   const prev=this.games.get(id)
   const merged={...prev,...g}
   if(prev?.teams&&g.teams){
    const ts=list(prev.teams)
    for(const t of list(g.teams)){
     const idx=ts.findIndex(v=>t.id!=null?v.id===t.id:v.side===t.side)
     if(idx<0)ts.push(t)
     else ts[idx]={...ts[idx],...t}
    }
    merged.teams=ts
   }
   if(!list(g.draftActions).length&&prev?.draftActions)merged.draftActions=prev.draftActions
   this.games.set(id,merged)
  })
  for(const e of list(x.events??[x])){
   if(!['team-picked-character','team-banned-character'].includes(e.type))continue
   const id=String(e.gameId??e.game?.id??state.gameId??list(state.games).at(-1)?.id??1)
   const seq=e.id??(x.sequenceNumber!=null&&e.sequenceNumber!=null?x.sequenceNumber+'-'+e.sequenceNumber:null)
   if(seq!=null){
    const key=id+'/'+seq
    if(this.seen.has(key))continue
    this.seen.add(key)
   }
   const rows=this.events.get(id)??[]
   rows.push(e)
   this.events.set(id,rows)
   if(!this.games.has(id))this.games.set(id,{})
  }
  if(this.games.size>100)throw Error('Import a single series')
 }
 result(){
  const matches:Match[]=[],errors:string[]=[]
  for(const [id,g] of this.games){
   const source=g.draftActions??g.actions
   const actions=list(source)
   if(source!=null&&(!Array.isArray(source)||actions.length!==source.length)){errors.push('Invalid actions for '+id);continue}
   const fallback=this.events.get(id)??[]
   if(!actions.length&&!fallback.length)continue
   try{
    matches.push(normalize({...g,draftActions:actions.length?actions:fallback},this.teams,'Game '+(g.sequenceNumber??id)))
   }catch(e){errors.push('Game '+id+' · '+(e as Error).message)}
  }
  if(!matches.length)throw Error(errors.join('; ')||'No supported draft in this file')
  for(const m of matches)m.warnings.push(...errors)
  return matches
 }
}
export function parseGrid(text:string):Match[]{
 const feed=new Feed()
 let value
 try{value=JSON.parse(text.replace(/^\uFEFF/,''))}
 catch{
  text.split(/\r?\n/).forEach((line,i)=>{
   if(!line.trim())return
   try{feed.row(JSON.parse(line))}catch{throw Error('Invalid JSONL row '+(i+1))}
  })
  return feed.result()
 }
 if(Array.isArray(value))value.forEach((x,i)=>feed.row(x?.actions && x.id==null ? {...x,id:String(i+1)} : x))
 else feed.row(value)
 return feed.result()
}
export async function parseGridFile(file:File):Promise<Match[]>{
 const mb=1024*1024
 if(file.size>128*mb)throw Error('File exceeds 128 MiB')
 const bytes=new Uint8Array(await file.arrayBuffer())
 const compressed=file.name.toLowerCase().endsWith('.zst')||bytes[0]===0x28
 const decode=new TextDecoder('utf-8',{fatal:true})
 if(!compressed&&!/\.jsonl$/i.test(file.name))return parseGrid(decode.decode(bytes))
 const feed=new Feed()
 let rest='',size=0
 function chunk(data:Uint8Array){
  size+=data.length
  if(size>512*mb)throw Error('Decoded feed exceeds 512 MiB')
  const lines=(rest+decode.decode(data,{stream:true})).split('\n')
  rest=lines.pop()!
  if(rest.length>16*mb)throw Error('JSONL row too large')
  for(const line of lines)if(line.trim())feed.row(JSON.parse(line))
 }
 const z=compressed?new Decompress(chunk):null
 for(let offset=0;offset<bytes.length;offset+=65536){
  const part=bytes.subarray(offset,offset+65536)
  if(z)z.push(part,offset+part.length===bytes.length)
  else chunk(part)
  if(offset%(2*mb)===0)await new Promise(resolve=>setTimeout(resolve,0))
 }
 rest+=decode.decode()
 if(rest.trim())feed.row(JSON.parse(rest))
 return feed.result()
}

