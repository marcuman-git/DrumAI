import type {ChartBar} from './chartKit'
import type {SongChart} from './songChartLogic'
export const SCORE_METERS=['2/4','3/4','4/4','5/4','6/8','7/8','9/8','12/8','2/2','3/2','5/8','6/4','7/4','8/8','10/8','11/8'] as const
export type ScoreMeter=typeof SCORE_METERS[number]
export function meterSlots(meter:ScoreMeter){const [n,d]=meter.split('/').map(Number);return n*16/d}
export function barMeter(bar:ChartBar):ScoreMeter{return bar.meter??(bar.beats===2?'2/4':bar.beats===3?'3/4':bar.beats===5?'5/4':'4/4')}
export function barSlots(bar:ChartBar){return bar.lengthSlots??meterSlots(barMeter(bar))}
export function chartOffsets(chart:SongChart){const offsets=[0];for(const bar of chart.bars)offsets.push(offsets.at(-1)!+barSlots(bar));return offsets}
export function chartBarAt(chart:SongChart,index:number){const offsets=chartOffsets(chart);const found=offsets.findIndex((end,i)=>i>0&&index<end);return found<0?chart.bars.length-1:Math.max(0,found-1)}
export function chartTempo(chart:SongChart,index:number){const base=chart.bars[0]?.tempo??chart.bpm;return chart.bars[index]?.tempo===undefined?chart.bpm:chart.bpm*chart.bars[index].tempo!/base}

export function chartTempoRange(chart:SongChart){const base=chart.bars[0]?.tempo??chart.bpm,ratios=chart.bars.map(bar=>(bar.tempo??base)/base);return {min:Math.ceil(40/Math.min(...ratios)),max:Math.floor(240/Math.max(...ratios))}}
