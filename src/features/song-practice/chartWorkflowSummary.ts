import {barSeconds} from './tempoMap'
import {chartOffsets,barSlots} from './meterModel'
import {chartSection} from './songChartLogic'
import type {SongChart} from './songChartLogic'
import {playbackStart,validPickup} from './chartPickup'
import {reviewStatus} from './chartReviewLogic'
export function chartTimingSummary(chart:SongChart){const offsets=chartOffsets(chart),section=chartSection(chart),start=chart.studio?.fractional?offsets[chart.studio.fractional.startBar]+chart.studio.fractional.startStep:playbackStart(chart,section.start),finish=chart.studio?.fractional?offsets[chart.studio.fractional.endBar]+chart.studio.fractional.endStep:offsets[section.end+1],count=finish-start;return {startBar:section.start,endBar:section.end,startStep:start-offsets[section.start],slots:count,beats:count/4,seconds:chart.bars.slice(section.start,section.end+1).reduce((n,bar,i)=>n+barSeconds(chart,section.start+i,i===0?start-offsets[section.start]:0,i===section.end-section.start?finish-offsets[section.end]:barSlots(bar)),0),countInSeconds:((chart.studio?.countIn??(chart.countIn?4:0))+(chart.studio?.preRoll??0))*(chart.studio?.pulse??4)/4*60/chart.bpm,pickupConflict:!validPickup(chart)}}
export function chartCorrectionSummary(chart:SongChart){return chart.bars.map((bar,index)=>({index,review:reviewStatus(chart,index),durationMode:bar.rhythmEvents?'reviewed':'grid',sourcePage:chart.review?.bars[index]?.page,sourceCrops:chart.review?.bars[index]?.crops?.length??0} as const))}
