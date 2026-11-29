import type {SongChart} from './songChartLogic'
import {isSongChart} from './songChartLogic'
import type {RhythmEvent} from './rhythmTypes'
import {editableScoreEvents,repairCoverage} from './scoreEditing'
import {chartOffsets,barSlots,chartBarAt} from './meterModel'
import {decomposeTime,sameTime} from './rhythmTime'
import {reviewedBar} from './reviewedRhythm'
export interface NoteSelection {bar:number;instrument:RhythmEvent['instrument'];step:number}
export const selectionKey=(s:NoteSelection)=>`${s.bar}:${s.instrument}:${s.step}`
export function selectedPhrase(chart:SongChart,selection:NoteSelection[]){return selection.map(s=>{const event=editableScoreEvents(chart.bars[s.bar]).find(e=>e.kind==='note'&&e.instrument===s.instrument&&sameTime(e.step,s.step));if(!event)throw Error('Selection changed. Select notes again.');return {bar:s.bar,event}})}
export function transformPhrase(chart:SongChart,selection:NoteSelection[],changes:Partial<Pick<RhythmEvent,'instrument'|'duration'|'dynamic'|'hand'>>,delta=0,copy=false,remove=false){
 const originals=selectedPhrase(chart,selection),offsets=chartOffsets(chart),events=chart.bars.map(b=>editableScoreEvents(b).filter(e=>e.kind==='note'||e.restOrigin==='explicit'))
 if(!originals.length)throw Error('Select at least one note.')
 if(!copy)for(const s of selection)events[s.bar]=events[s.bar].filter(e=>!(e.kind==='note'&&e.instrument===s.instrument&&sameTime(e.step,s.step)))
 if(!remove)for(const {bar,event} of originals){const revised={...event,...changes,sourceAnchor:copy||delta||changes.instrument?undefined:event.sourceAnchor},start=offsets[bar]+event.step+delta;let cursor=start,remaining=revised.duration,part=0
  if(start<0||start+remaining>offsets.at(-1)!)throw Error('Phrase exceeds the chart. Insert a blank bar first.')
  while(remaining>1e-6){const i=chartBarAt(chart,cursor),length=Math.min(remaining,offsets[i+1]-cursor);for(const fragment of decomposeTime(cursor-offsets[i],length)){events[i].push({...revised,...fragment,tieFromPrevious:part>0||(!copy&&!delta&&!changes.instrument&&event.tieFromPrevious),grace:part?undefined:revised.grace});part++}cursor+=length;remaining-=length}
 }
 const bars:SongChart['bars']=[]
 for(let i=0;i<events.length;i++){const covered=repairCoverage(events[i],barSlots(chart.bars[i]),bars[i-1]);bars.push({...chart.bars[i],...reviewedBar(covered,barSlots(chart.bars[i]),bars[i-1]),meter:chart.bars[i].meter,tempo:chart.bars[i].tempo})}
 const next={...chart,bars};if(!isSongChart(next))throw Error('Phrase edit breaks a tie or overlaps notes. Select the whole tied phrase or choose free space.');return next
}
export function swingPhrase(chart:SongChart,selection:NoteSelection[]){let next=chart;const notes=selectedPhrase(chart,selection);for(const {bar,event} of notes){if(event.duration!==2||event.step%4!==0)continue;const second=notes.find(n=>n.bar===bar&&n.event.instrument===event.instrument&&sameTime(n.event.step,event.step+2));if(!second)continue;next=transformPhrase(next,[{bar,instrument:event.instrument,step:event.step},{bar,instrument:event.instrument,step:second.event.step}],{},0,false,true);const offsets=chartOffsets(next); // insert both thirds atomically by using a temporary selection-free bar rebuild
 const events=next.bars.map(b=>editableScoreEvents(b).filter(e=>e.kind==='note'||e.restOrigin==='explicit'));events[bar].push({...event,duration:8/3},{...second.event,step:event.step+8/3,duration:4/3});const bars:SongChart['bars']=[];events.forEach((e,i)=>bars.push({...next.bars[i],...reviewedBar(repairCoverage(e,barSlots(next.bars[i]),bars[i-1]),barSlots(next.bars[i]),bars[i-1]),meter:next.bars[i].meter,tempo:next.bars[i].tempo}));next={...next,bars};void offsets}return next}
