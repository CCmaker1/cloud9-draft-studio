import {summarizeTempo,syntheticTempo} from './tempo'
import {assign} from './index'
import {pool,roles} from './pool'
import type {Match,Side} from './types'

export function scout(matches:Match[],team:string){
 const appearances=matches.flatMap(m=>{const side:Side|undefined=m.blue===team?'blue':m.red===team?'red':undefined
 return side?[{side,m}]:[]})
 function record(side:Side){
  const finished=appearances.filter(x=>x.side===side&&x.m.winner)
  const wins=finished.filter(x=>x.m.winner===side).length
  return {wins,games:finished.length,rate:finished.length?Math.round(100*wins/finished.length):null}
 }
 const picks:Record<string,string[]>={}
 const openings:string[]=[]
 for(const {side,m} of appearances){
  const teamPicks=m.actions.filter(a=>a.type==='pick'&&a.side===side).map(a=>pool.get(a.id)!).filter(Boolean)
  if(teamPicks.length)openings.push(teamPicks[0].id)
  const allocation=assign(teamPicks)
  allocation?.forEach((role,i)=>(picks[role]??=[]).push(teamPicks[i].id))
 }
 const frequency=(ids:string[])=>[...new Set(ids)].map(id=>({id,count:ids.filter(v=>v===id).length})).sort((a,b)=>b.count-a.count)
 return {team,tempo:summarizeTempo(appearances.map(({m,side})=>({macro:m.macro,side}))),games:appearances.length,blue:record('blue'),red:record('red'),openings:frequency(openings),
  byRole:roles.map(role=>({role,depth:new Set(picks[role]).size,pool:frequency(picks[role]??[])}))}
}
export const profiles=[
 {team:'Northstar',tempo:syntheticTempo([39,13,37,11,12],[12,5,3]),players:['Birch','Pace','Quill','Halo','Echo'],blue:{wins:7,games:10},red:{wins:4,games:10},firstPick:'vi',plan:'Hold mid priority for the first river rotation.',pools:['camille gnar ornn jax','vi leesin maokai','ahri azir syndra','kaisa jinx ezreal varus','nautilus rakan leona']},
 {team:'Ember',tempo:syntheticTempo([24,9,49,14,8],[4,14,2]),players:['Flint','Vale','Glint','Coda','Ash'],blue:{wins:5,games:10},red:{wins:6,games:10},firstPick:'azir',plan:'Trade early pressure for a protected carry and grouped objective fights.',pools:['ksante rumble poppy','sejuani jarvaniv wukong vi','azir orianna viktor hwei','xayah varus ashe','rakan braum lulu thresh']}
].map(p=>({...p,label:'Synthetic Pro Series Sample',roster:roles.map((role,i)=>({role,player:p.players[i],pool:p.pools[i].split(' '),depth:p.pools[i].split(' ').length}))}))

