import type {Macro,Objective,Ratio,Route,Side,Tempo} from './types'
export const objectives:Objective[]=['grubs','herald','dragon','baron','firstTower']
export const routes:Route[]=['top','bot','invade']
export const objectiveNames:Record<Objective,string>={grubs:'Grubs',herald:'Herald',dragon:'Dragon',baron:'Baron',firstTower:'First tower'}
function ratio(count:number,total:number):Ratio{
 return {count,total,rate:total?Math.round(100*count/total):null}
}
export function summarizeTempo(rows:{macro?:Macro;side:Side}[]):Tempo{
 const control={} as Tempo['control'],path={} as Tempo['routes']
 for(const obj of objectives){
  let count=0,total=0
  for(const row of rows){
   const pair=row.macro?.control?.[obj]
   if(!pair)continue
   count+=pair[row.side]
   total+=pair.blue+pair.red
  }
  control[obj]=ratio(count,total)
 }
 const observed=rows.map(x=>x.macro?.routes?.[x.side]).filter(Boolean)
 for(const r of routes)path[r]=ratio(observed.filter(x=>x===r).length,observed.length)
 return {control,routes:path}
}
export function syntheticTempo(counts:number[],paths:number[]):Tempo{
 const control={} as Tempo['control'],route={} as Tempo['routes']
 objectives.forEach((o,i)=>control[o]=ratio(counts[i],[60,20,80,20,20][i]))
 routes.forEach((r,i)=>route[r]=ratio(paths[i],20))
 return {control,routes:route}
}

type Row=Record<string,any>
const object=(x:unknown):x is Row=>!!x&&typeof x==='object'&&!Array.isArray(x)
function validate(n:unknown,key:string){
 if(typeof n!=='number'||!Number.isInteger(n)||n<0||n>1000)throw Error('Expected an objective count for '+key)
 return n
}
const aliases:Record<string,Objective>={
 grubs:'grubs',voidgrub:'grubs',voidgrubs:'grubs',killvoidgrub:'grubs',
 herald:'herald',riftherald:'herald',killriftherald:'herald',
 dragon:'dragon',dragons:'dragon',killdragon:'dragon',baron:'baron',baronnashor:'baron',
 killbaron:'baron',killbaronnashor:'baron',firsttower:'firstTower',firstturret:'firstTower',destroyfirsttower:'firstTower'
}
function key(raw:string){return raw.toLowerCase().replace(/[^a-z]/g,'')}
function getCounts(t:Row){
 const data=t.objectives, result:Partial<Record<Objective,number>>={}
 if(data==null)return result
 if(!object(data)&&!Array.isArray(data))throw Error('Invalid team objectives')
 const entries=Array.isArray(data)?data.map((o:Row)=>[o?.type??o?.name,o?.count??o?.completed]):Object.entries(data)
 for(const [name,count] of entries){
  if(typeof name!=='string')continue
  const k=aliases[key(name)]
  if(!k||count==null)continue
  result[k]=validate(typeof count==='boolean'?Number(count):count,k)
 }
 return result
}
export function readMacro(game:Row,teams:Partial<Record<Side,Row>>,warnings:string[]):Macro|undefined{
 const m=game.macro??{}
 if(!object(m)||!object(m.control??{})||!object(m.routes??{}))throw Error('Invalid macro object')
 const blue=getCounts(teams.blue??{}),red=getCounts(teams.red??{})
 const control:NonNullable<Macro['control']>={},observed:NonNullable<Macro['routes']>={}
 for(const k of objectives){
  const raw=m.control?.[k]
  if(raw!==undefined&&!object(raw))throw Error('Invalid objective pair: '+k)
  const b=raw===undefined?blue[k]:raw.blue,r=raw===undefined?red[k]:raw.red
  if(b==null||r==null){
   if(raw!==undefined)throw Error('Both sides required: '+k)
   if(b!=null||r!=null)warnings.push('Incomplete '+k+' totals omitted')
   continue
  }
  const pair={blue:validate(b,k),red:validate(r,k)}
  if(k==='firstTower'&&pair.blue+pair.red>1)throw Error('Only one first tower per game')
  control[k]=pair
 }
 for(const s of ['blue','red'] as const){
  const route=m.routes?.[s]??teams[s]?.earlyJunglePath
  if(route==null)continue
  if(!routes.includes(route))throw Error('Expected top, bot or invade for '+s)
  observed[s]=route
 }
 if(!Object.keys(control).length&&!Object.keys(observed).length)return
 return {control,routes:observed}
}

