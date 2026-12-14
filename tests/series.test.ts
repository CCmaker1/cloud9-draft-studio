import {createSeries,advance,play,switchGame,draftChampion,currentDraft,undo,redo,resetGame,resetSeries,scout,samples,profiles,pool,recommend,balance} from '../src/engine'
import {it,expect} from 'vitest'
it.each([3,5] as const)('walks Bo%i with reversible history',best=>{
 let s=createSeries(best)
 expect(()=>switchGame(s,1)).toThrow()
 for(let i=0;i<best;i++){
  if(i)s=switchGame(s,i)
  expect(currentDraft(s).fearless).toHaveLength(10*i)
  for(let j=0;j<20;j++)s=draftChampion(s,recommend(currentDraft(s),1)[0].champion.id)
  expect(redo(undo(s))).toEqual(s)
 }
 expect(()=>switchGame(s,best)).toThrow()
 expect(undo(switchGame(s,0)).games).toHaveLength(1)
 expect(resetGame(s).games.at(-1)).toEqual([])
 expect(resetSeries(s)).toEqual(createSeries(best))
})
it('scouts by side without treating missing results as losses',()=>{
 const r=scout(samples,'Northstar')
 expect(r.games).toBe(2)
 expect(r.blue.rate).toBe(100)
 expect(r.red.rate).toBe(100)
 expect(scout([{...samples[0],winner:undefined}],'Northstar').blue.rate).toBeNull()
 for(const p of profiles)for(const player of p.roster)for(const id of player.pool)
 expect(pool.get(id)?.roles).toContain(player.role)
})
it('distinguishes physical stacks from balanced pairs',()=>{
 expect(balance([pool.get('jinx')!,pool.get('ahri')!])).toBe(1)
 expect(balance([pool.get('jinx')!,pool.get('vi')!])).toBe(0)
})
