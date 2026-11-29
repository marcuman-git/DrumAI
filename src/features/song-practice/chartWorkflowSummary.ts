import {chartOffsets,barSlots,chartTempo} from './meterModel'
import {chartSection} from './songChartLogic'
import type {SongChart} from './songChartLogic'
import {playbackStart,validPickup} from './chartPickup'
import {reviewStatus} from './chartReviewLogic'
export function chartTimingSummary(chart:SongChart){const offsets=chartOffsets(chart),section=chartSection(chart),start=playbackStart(chart,section.start),count=offsets[section.end+1]-start;return {startBar:section.start,endBar:section.end,startStep:start-offsets[section.start],slots:count,beats:count/4,seconds:chart.bars.slice(section.start,section.end+1).reduce((n,bar,i)=>n+(barSlots(bar)-(i===0?start-offsets[section.start]:0))*15/chartTempo(chart,section.start+i),0),countInSeconds:chart.countIn?240/chart.bpm:0,pickupConflict:!validPickup(chart)}}
export function chartCorrectionSummary(chart:SongChart){return chart.bars.map((bar,index)=>({index,review:reviewStatus(chart,index),durationMode:bar.rhythmEvents?'reviewed':'grid',sourcePage:chart.review?.bars[index]?.page,sourceCrops:chart.review?.bars[index]?.crops?.length??0} as const))}
