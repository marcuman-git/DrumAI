import {chartOffsets,barSlots} from './meterModel'
import {CHART_INSTRUMENTS,notesFor} from './chartKit'
import {chartScheduledHits} from './chartScheduledHits'
import {chartSection} from './songChartLogic'
import type {SongChart} from './songChartLogic'
import {playbackStart} from './chartPickup'
import {defaultMix,mixLevel} from './chartPracticeSettings'
/** Actual section attacks, including entry ties and grace strokes. Display grouping is irrelevant. */
export function chartPlaybackAudit(chart:SongChart){
 const offsets=chartOffsets(chart),section=chartSection(chart),first=playbackStart(chart,section.start)
 return chart.bars.flatMap((bar,index)=>index<section.start||index>section.end?[]:CHART_INSTRUMENTS.flatMap(instrument=>Array.from({length:barSlots(bar)},(_,slot)=>offsets[index]+slot<first?[]:chartScheduledHits(bar,instrument,slot,offsets[index]+slot===first).map(hit=>({bar:index,instrument,step:slot+hit.offset,grace:hit.grace??0,muted:mixLevel(chart.mix??defaultMix(),instrument)<=0,projected:notesFor(bar,instrument)[slot]}))).flat()))
}
