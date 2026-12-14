import type {Draft,Action} from './types'
import {play} from './index'

export type Series={bestOf:3|5; current:number; games:Action[][]; future:Action[][]}
export function createSeries(bestOf:3|5=5):Series{
 if(bestOf!==3&&bestOf!==5)throw Error('Choose Bo3 or Bo5')
 return {bestOf,current:0,games:[[]],future:[[]]}
}
export function currentDraft(s:Series):Draft{
 return {actions:s.games[s.current],fearless:s.games.slice(0,s.current).flat().filter(a=>a.type==='pick').map(a=>a.id)}
}
export function switchGame(s:Series,index:number):Series{
 if(!Number.isInteger(index)||index<0||index>=s.bestOf||index>s.games.length)throw Error('Invalid game')
 if(index===s.games.length){
  if(s.games.at(-1)?.length!==20)throw Error('Finish the previous game')
  return {...s,current:index,games:[...s.games,[]],future:[...s.future,[]]}
 }
 return {...s,current:index}
}
// Editing history forks the series. Later games cannot remain valid by assumption.
function replace(s:Series,actions:Action[],future:Action[]):Series{
 return {...s,games:[...s.games.slice(0,s.current),actions],future:[...s.future.slice(0,s.current),future]}
}
export function draftChampion(s:Series,id:string):Series{
 return replace(s,play(currentDraft(s),id).actions,[])
}
export function undo(s:Series){
 const a=s.games[s.current]
 return a.length?replace(s,a.slice(0,-1),[a[a.length-1],...s.future[s.current]]):s
}
export function redo(s:Series){
 const [a,...rest]=s.future[s.current]
 return a?replace(s,play(currentDraft(s),a.id).actions,rest):s
}
export const resetGame=(s:Series)=>replace(s,[],[])
export const resetSeries=(s:Series)=>createSeries(s.bestOf)

