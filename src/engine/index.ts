import type {Action, Analysis, Champion, Draft, Match, Recommendation, Role, Side} from './types'
import {axes,champions,pool} from './pool'
export * from './types'
export * from './pool'
export * from './grid'

export const order: Omit<Action,'id'>[] = [...'BRBRBRBRRBBRRBRBRBBR'].map((s,i)=>({
 side:s==='B'?'blue':'red',type:i<6 || (i>=12 && i<16)?'ban':'pick'
}))
export function next(d:Draft):Omit<Action,'id'>|null{return order[d.actions.length]??null}
const other=(s:Side)=>s==='blue'?'red':'blue'
const picks=(actions:Action[],s:Side)=>actions.filter(a=>a.type==='pick'&&a.side===s).map(a=>pool.get(a.id)!).filter(Boolean)

// Backtracking preserves flex picks until a full role assignment is possible.
export function assign(team:Champion[],used:Role[]=[]):Role[]|null {
 if(!team.length)return []
 for(const r of team[0].roles){
  if(used.includes(r))continue
  const rest=assign(team.slice(1),[...used,r])
  if(rest)return [r,...rest]
 }
 return null
}
export function legal(d:Draft,id:string){
 const step=next(d), c=pool.get(id)
 if(!step || !c || d.fearless.includes(id) || d.actions.some(a=>a.id===id))return false
 return step.type==='ban' || !!assign([...picks(d.actions,step.side),c])
}
export function play(d:Draft,id:string):Draft{
 if(!legal(d,id))throw Error('Illegal draft action: '+id)
 return {...d,actions:[...d.actions,{...next(d)!,id}]}
}
export function advance(d:Draft):Draft {
 if(d.actions.length!==20)throw Error('Complete the current draft first')
 return {actions:[],fearless:[...new Set([...d.fearless,...d.actions.filter(a=>a.type==='pick').map(a=>a.id)])]}
}
function matrix(rows:string){
 return rows.split(' ').map(pair=>pair.split('/'))
}
export const synergies=matrix('xayah/rakan lucian/nami jinx/lulu aphelios/thresh vi/ahri jarvaniv/orianna jarvaniv/rumble nocturne/orianna malphite/yasuo wukong/yasuo ornn/azir kaisa/nautilus senna/tahmkench kalista/renataglasc missfortune/rell ashe/zyra ezreal/karma sejuani/jax kennen/neeko kogmaw/lulu zeri/milio maokai/jayce galio/camille')
export const counters=matrix('poppy/leesin poppy/rakan poppy/jarvaniv poppy/camille braum/missfortune braum/ornn janna/rell janna/alistar milio/ashe malphite/jayce malphite/kalista fiora/ornn gwen/ksante syndra/azir galio/akali lissandra/leblanc vi/zeri vi/ezreal xayah/vi trundle/sejuani trundle/sion renataglasc/kalista renekton/yone jax/camille taliyah/yasuo taliyah/kalista nocturne/jhin gragas/jax caitlyn/kaisa')
const links=(pairs:string[][],a:Champion[],b:Champion[])=>pairs.filter(([x,y])=>a.some(c=>c.id===x)&&b.some(c=>c.id===y))
const radar=(team:Champion[])=>axes.map((_,i)=>team.length?Math.round(team.reduce((s,c)=>s+c.stats[i],0)/team.length):0)
const clamp=(n:number)=>Math.min(100,Math.max(0,Math.round(n)))
function weakest(v:number[]){return v.indexOf(Math.min(...v))}
export function balance(team:Champion[]){
 const cores=team.filter(c=>c.roles[0]!=='SUP')
 const ad=cores.reduce((n,c)=>n+(c.damage==='AD'?1:c.damage==='Mixed'?0.5:0),0)
 return cores.length<2?0:1-Math.abs(2*ad/cores.length-1)
}
function quality(a:Champion[],b:Champion[]){
 if(!a.length)return 0
 const v=radar(a)
 const coverage=v.reduce((s,x)=>s+Math.min(x,65),0)/6
 const tempo= a.some(c=>c.tags.includes("Early"))&&a.some(c=>c.tags.includes("Late"))?2:0
 const layers= v[1]>=50&&v[4]>=50?2:0
 return 4*balance(a)+tempo+layers+coverage*.55+Math.min(...v)*.18+links(synergies,a,a).length*4+3*(links(counters,a,b).length-links(counters,b,a).length)
}
function advantage(actions:Action[]){
 const b=picks(actions,'blue'),r=picks(actions,'red')
 // Shrink noisy opening scores toward neutral, never imply a win probability.
 return clamp(50+(quality(b,r)-quality(r,b))*Math.min(b.length,r.length)/5)
}
export function analyze(d:Draft):Analysis{
 const curve=[50,...d.actions.map((_,i)=>advantage(d.actions.slice(0,i+1)))]
 const b=picks(d.actions,'blue'), r=picks(d.actions,'red')
 const blue=radar(b),red=radar(r)
 const insights:string[]=[]
 for(const [label,team,opp] of [['Blue',b,r],['Red',r,b]] as const){
  if(!team.length)continue
  const v=radar(team),i=weakest(v)
  const need=axes[i]
  insights.push(label+' · '+need+' is lowest ('+v[i]+'). '+[
   'Set vision early and force approaches through narrow paths.',
   'Avoid blind face-checks. Use range before committing.',
   'Layer control and focus one target at a time.',
   'Trade early priority for objectives before late fights.',
   'Threaten a flank instead of trading poke.',
   'Hold one disruption cooldown for the back line.'
  ][i])
  for(const [x,y] of links(synergies,team,team)) insights.push(label+' pair · '+pool.get(x)!.name+' + '+pool.get(y)!.name)
  for(const [x,y] of links(counters,team,opp)) insights.push(label+' answer · '+pool.get(x)!.name+' into '+pool.get(y)!.name)
 }
 if(!insights.length)insights.push('Draft two sides to compare coverage. Bans deny options without adding team strength.')
 return {blue,red,curve,edge:curve[curve.length-1],insights}
}
export function recommend(d:Draft,limit=5):Recommendation[]{
 const step=next(d)
 if(!step)return []
 const s=step.type==='ban'?other(step.side):step.side
 const a=picks(d.actions,s),b=picks(d.actions,other(s))
 const v=radar(a)
 return champions.filter(c=>legal(d,c.id)&&!!assign([...a,c])).map(champion=>{
  const team=[...a,champion]
  const gain=quality(team,b)-quality(a,b)
  const flex=champion.roles.filter(role=>assign(a,[role])).length
  const need=weakest(v)
  const reasons=[step.type==='ban'?'Deny '+s+' '+champion.roles.join('/'):'Covers '+assign(team)!.at(-1)]
  for(const [x,y] of synergies)if((x===champion.id||y===champion.id)&&team.some(c=>c.id===(x===champion.id?y:x))) reasons.push('Pairs with '+pool.get(x===champion.id?y:x)!.name)
  for(const [x,y] of counters)if(x===champion.id&&b.some(c=>c.id===y))reasons.push('Answers '+pool.get(y)!.name)
  if(a.length&&champion.stats[need]>v[need])reasons.push('Raises '+axes[need])
  if(balance(team)>balance(a))reasons.push('Diversifies damage · '+champion.damage)
  if(flex>1)reasons.push(flex+' open roles')
  const high=champion.stats.indexOf(Math.max(...champion.stats))
  reasons.push(axes[high]+' '+champion.stats[high])
  return {champion,score:clamp(a.length?65+gain*2.6+flex*2:gain*1.8+flex*3),reasons}
 }).sort((a,b)=>b.score-a.score || (a.champion.id<b.champion.id?-1:1)).slice(0,Math.max(0,limit))
}
export {objectives,routes,objectiveNames,summarizeTempo} from './tempo'
export * from './series'
export * from './scouting'
function sample(name:string,blue:string,red:string,ids:string,winner:Side,counts:number[],top:boolean):Match{
 const d=ids.split(' ').reduce(play,{actions:[],fearless:[]} as Draft)
 const [g,h,dragons,b,t]=counts
 const pair=(blue:number,total:number)=>({blue,red:total-blue})
 const macro:import('./types').Macro={control:{grubs:pair(g,3),herald:pair(h,1),dragon:pair(dragons,5),baron:pair(b,2),firstTower:pair(t,1)},routes:{blue:top?'top':'bot',red:top?'bot':'invade'}}
 return {macro,name:'Synthetic Pro Series Sample · '+name,blue,red,actions:d.actions,warnings:[],winner}
}
export const samples=[
 sample('Dive vs peel','Northstar','Ember','rumble aurora kalista neeko skarner yone vi azir xayah ahri kaisa rakan ornn poppy leona alistar sejuani camille nautilus ksante','blue',[3,1,2,1,1],true),
 sample('Front to back','Ember','Northstar','vi ahri kalista rakan skarner ambessa ornn rumble jarvaniv jinx lulu orianna gwen azir poppy wukong varus maokai viktor braum','red',[1,0,3,0,1],false),
 sample('Side pressure','Arc','Delta','poppy xayah vi jinx sejuani neeko jax gnar leesin nidalee jayce ashe ezreal nautilus renataglasc alistar syndra lucian nami thresh','red',[2,1,1,0,0],true)
]




