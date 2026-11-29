import {chartPlaybackNote} from './chartTieReview'
import {expressionLevel} from './noteExpression'
import type {ChartBar,ChartInstrument} from './chartKit'
export function chartScheduledHits(bar:ChartBar,instrument:ChartInstrument,slot:number,entry=false){if(!bar.rhythmEvents){const dynamic=chartPlaybackNote(bar,instrument,slot,entry);return dynamic?[{offset:0,dynamic,grace:undefined,articulation:undefined}]:[]}
 return bar.rhythmEvents.filter(e=>e.instrument===instrument&&e.kind==='note'&&(!e.tieFromPrevious||entry&&e.step===0)).flatMap(e=>Array.from({length:e.roll??1},(_,i)=>{const step=e.step+i*e.duration/(e.roll??1);return {offset:Math.round((step-slot)*1e10)/1e10,step,dynamic:e.dynamic,grace:i===0?e.grace:undefined,articulation:e.articulation,expression:expressionLevel(bar,instrument,step),hand:e.hand?(Math.floor(i/2)%2?e.hand==='R'?'L':'R':e.hand):undefined}})).filter(hit=>Math.floor(hit.step+1e-8)===slot)
}
