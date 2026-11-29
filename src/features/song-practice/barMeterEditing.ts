import type {ChartBar} from './chartKit'
import {completeBar,CHART_INSTRUMENTS,notesFor} from './chartKit'
import {barMeter,meterSlots} from './meterModel'
import type {ScoreMeter} from './meterModel'
import type {SongChart} from './songChartLogic'
import {isSongChart} from './songChartLogic'
import {reviewedBar,fillReviewedRests} from './reviewedRhythm'
import {reviewAfterBarEdits} from './chartReviewLogic'
export function blankMeterBar(meter:ScoreMeter):ChartBar{return {...completeBar(meterSlots(meter)),...(meter==='2/4'?{beats:2 as const}:meter==='4/4'?{}:{meter})}}
export function setBarMeter(chart:SongChart,index:number,meter:ScoreMeter):SongChart{const original=chart.bars[index],slots=meterSlots(meter);if(original.rhythmEvents?.some(e=>e.kind==='note'&&e.step+e.duration>slots)||CHART_INSTRUMENTS.some(name=>notesFor(original,name).slice(slots).some(Boolean)))throw Error('A note would cross the new bar end. Review or restructure it first.');let bar:ChartBar={...blankMeterBar(meter),tempo:original.tempo};if(original.rhythmEvents){let events=original.rhythmEvents.filter(e=>e.step<slots).map(e=>({...e,duration:Math.min(e.duration,slots-e.step)}));for(const name of new Set(events.map(e=>e.instrument)))events=fillReviewedRests(events,name,slots);bar={...bar,...reviewedBar(events,slots,chart.bars[index-1]),meter}}else for(const name of CHART_INSTRUMENTS)bar[name]=Array.from({length:Math.max(16,slots)},(_,i)=>i<slots?notesFor(original,name)[i]??0:0);const bars=chart.bars.map((b,i)=>i===index?bar:b),meters=new Set(bars.map(barMeter)),next:SongChart={...chart,bars,meter:meters.size===1?barMeter(bars[0]):'mixed',review:reviewAfterBarEdits(chart,bars)};if(!isSongChart(next))throw Error('Meter change would break a tie or source review. Recheck adjacent bars.');return next}
