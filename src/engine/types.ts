export type Side = 'blue' | 'red'
export type Role = 'TOP' | 'JGL' | 'MID' | 'ADC' | 'SUP'
export type Action = {side: Side; type: 'pick'|'ban'; id: string}
export type Damage = 'AD'|'AP'|'Mixed'
export type Champion = {id:string; name:string; damage:Damage; roles:Role[]; stats:number[]; tags:string[]}
export type Draft = {actions:Action[]; fearless:string[]}
export type Recommendation = {champion:Champion; score:number; reasons:string[]}
export type Analysis = {blue:number[]; red:number[]; edge:number; curve:number[]; insights:string[]}
export type Match = {name:string; actions:Action[]; blue:string; red:string; winner?:Side; macro?:Macro; warnings:string[]}



export type Objective='grubs'|'herald'|'dragon'|'baron'|'firstTower'
export type Route='top'|'bot'|'invade'
export type Macro={control?:Partial<Record<Objective,Record<Side,number>>>;routes?:Partial<Record<Side,Route>>}
export type Ratio={count:number;total:number;rate:number|null}
export type Tempo={control:Record<Objective,Ratio>; routes:Record<Route,Ratio>}
