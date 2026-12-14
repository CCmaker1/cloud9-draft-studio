import {objectives,objectiveNames,routes,type Tempo} from '../engine'

export function TempoPanel({tempo}:{tempo:Tempo}) {
  return <div className="tempo" aria-label="Objective control and opening routes">
    <div className="tempo-heading">Objective share · secured / observed</div>
    {objectives.map(k=>{
      const {rate,count,total}=tempo.control[k]
      return <div key={k} className="tempo-line">
        <span>{objectiveNames[k]}</span>
        <span className="tempo-track" aria-hidden="true"><i style={{width:(rate??0)+'%'}} /></span>
        <span>{rate===null?'—':count+'/'+total+' · '+rate+'%'}</span>
      </div>
    })}
    <div className="tempo-heading">Opening jungle route · {tempo.routes.top.total} tagged games</div>
    <div className="tag-row">{routes.map(k=>
       <span className="mini-tag" key={k}>{k==='invade'?'Invade':k==='top'?'Toward top':'Toward bot'} {tempo.routes[k].rate===null?'—':tempo.routes[k].rate+'%'}</span>)}</div>
  </div>
}

