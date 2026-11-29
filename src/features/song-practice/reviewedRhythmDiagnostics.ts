import {rhythmIntervals} from './rhythmIntervals'
import {decomposeTime} from './rhythmTime'
import { CHART_INSTRUMENTS } from './chartKit'
import type { ChartInstrument } from './chartKit'
import type { RhythmEvent } from './rhythmTypes'
export interface SlotRange { start: number; end: number;endExclusive?:number }
/** Per-voice interval sweep avoids allocating one cell for every notation tick. */
export function diagnoseReviewedRhythm(events:readonly RhythmEvent[],slots=16){return CHART_INSTRUMENTS.filter(voice=>events.some(e=>e.instrument===voice)).map(instrument=>{const spans=rhythmIntervals(events,instrument,slots);const collect=(predicate:(n:number)=>boolean)=>{const groups:{start:number;end:number}[]=[];for(const s of spans.filter(s=>predicate(s.owners.length))){const last=groups.at(-1);if(last&&Math.abs(last.end-s.start)<1e-7)last.end=s.end;else groups.push({start:s.start,end:s.end})}return groups.map(g=>Number.isInteger(g.start)&&Number.isInteger(g.end)?{start:g.start+1,end:g.end}:{start:g.start+1,end:g.end+1,endExclusive:g.end})};return {instrument,gaps:collect(n=>n===0),overlaps:collect(n=>n>1),conflictEvents:[...new Set(spans.filter(s=>s.owners.length>1).flatMap(s=>s.owners))],overflowEvents:events.flatMap((e,i)=>e.instrument===instrument&&e.step+e.duration>slots?[i]:[])}})}
export function fillNextReviewedGap(events: readonly RhythmEvent[], instrument: ChartInstrument, slots = 16): RhythmEvent[] {
 const voice = diagnoseReviewedRhythm(events, slots).find((item) => item.instrument === instrument)
 const gap = voice?.gaps[0] ?? (voice ? undefined : { start: 1, end: slots })
 if (!gap) return [...events]
 const added: RhythmEvent[] = []
 let step = gap.start - 1
 while (step < (gap.endExclusive??gap.end)-.001) {
  const remaining = (gap.endExclusive??gap.end) - step
  const duration = remaining >= 4 ? 4 : remaining >= 2 ? 2 : remaining>=1?1:decomposeTime(step,remaining)[0].duration
  added.push({ instrument, step, duration, kind: 'rest', dynamic: 2, restOrigin:'gap' }); step += duration
 }
 if (events.length + added.length > 4096) return [...events]
 return [...events, ...added]
}
export function formatSlotRanges(ranges: readonly SlotRange[]) { return ranges.map((range) => range.start === range.end ? `${range.start}` : `${range.start}-${range.end}`).join(', ') || 'None' }
