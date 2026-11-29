import type {ChartBar,ChartInstrument} from './chartKit'
import {barSlots} from './meterModel'
import {sameTime} from './rhythmTime'
/** Written note heads hold their colour through their duration, including roll subdivisions. */
export function writtenHeadActive(bar:ChartBar,instrument:ChartInstrument,step:number,position:number){
 if(position<0)return false
 const event=bar.rhythmEvents?.find(e=>e.kind==='note'&&e.instrument===instrument&&sameTime(e.step,step))
 return event?position>=event.step&&position<event.step+event.duration:sameTime(step,position)
}
export function staffLayout(compact:boolean,slots:number){const width=compact?440:1080,left=compact?12:24,signatureX=left+34,start=compact?62:90,end=width-18,spacing=(end-start-24)/slots;return {width,left,signatureX,start,end,spacing,x:(step:number)=>start+20+step*spacing}}
/** Audio output timestamps align visuals with the audible clock rather than the scheduling clock. */
export function audibleScoreTime(context:AudioContext,nowMs:number){
 const stamp=context.getOutputTimestamp?.()
 if(stamp&&typeof stamp.contextTime==='number'&&typeof stamp.performanceTime==='number'&&Number.isFinite(stamp.contextTime)&&Number.isFinite(stamp.performanceTime)&&stamp.performanceTime>0&&stamp.contextTime>0)return Math.max(0,Math.min(context.currentTime,stamp.contextTime+(nowMs-stamp.performanceTime)/1000))
 const latency=Math.min(.5,(Number.isFinite(context.outputLatency)?Math.max(0,context.outputLatency):0)+(Number.isFinite(context.baseLatency)?Math.max(0,context.baseLatency):0))
 return Math.max(0,context.currentTime-latency)
}
export function boundedPlayhead(bar:ChartBar,step:number){return Math.max(0,Math.min(barSlots(bar),step))}
