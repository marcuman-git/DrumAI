import {rhythmIntervals} from './rhythmIntervals'
import {validExpression} from './noteExpression'
import {barSlots} from './meterModel'
import {RHYTHM_TICKS,timeTick,alignedTime,supportedDuration,sameTime,decomposeTime} from './rhythmTime'
import {validSourceAnchor} from './sourceTrace'
import { CHART_INSTRUMENTS, completeBar } from './chartKit'
import type { ChartBar, ChartInstrument } from './chartKit'
import type { RhythmEvent } from './rhythmTypes'
export type { RhythmEvent } from './rhythmTypes'
export function validRhythmEvents(value: unknown, slots = 16): value is RhythmEvent[] {
  return Array.isArray(value) && value.length <= 4096 && value.every((event) => event && (event.limb===undefined||event.kind==='note'&&['RH','LH','RF','LF'].includes(event.limb))&&(event.rudiment===undefined||typeof event.rudiment==='string'&&event.rudiment.length<=80)&&(event.note===undefined||typeof event.note==='string'&&event.note.length<=500)&&(event.hold===undefined||event.kind==='note'&&Number.isFinite(event.hold)&&event.hold>=1&&event.hold<=4)&&validExpression(event,slots) && (event.sourceAnchor===undefined||validSourceAnchor(event.sourceAnchor)) && CHART_INSTRUMENTS.includes(event.instrument) && alignedTime(event.step) && event.step >= 0 && event.step < slots && supportedDuration(event.duration,event.tuplet) && timeTick(event.step+event.duration)<=slots*RHYTHM_TICKS+1e-5 && (event.grace===undefined||event.kind==='note'&&!event.tieFromPrevious&&[1,2].includes(event.grace))&&(event.articulation===undefined||event.kind==='note'&&['rimshot','cross-stick','marcato','choke','let-ring','open','closed','half-open','buzz','fermata'].includes(event.articulation))&&(event.restOrigin===undefined||event.kind==='rest'&&['gap','explicit'].includes(event.restOrigin))&&['note', 'rest'].includes(event.kind) && [1, 2, 3].includes(event.dynamic))
}
export function checkReviewedRhythm(events: RhythmEvent[], slots = 16, previousBar?: ChartBar) {
  let overlaps = 0; let missing = 0
  if (!validRhythmEvents(events, slots)) return { valid: false, overlaps: 0, missing: slots, voices: 0 }
  if (events.some(event => event.tieFromPrevious !== undefined && typeof event.tieFromPrevious !== 'boolean' || event.tieFromPrevious && (event.kind !== 'note' || !events.some(previous => previous.instrument === event.instrument && previous.kind === 'note' && sameTime(previous.step+previous.duration,event.step)) && !(event.step === 0 && previousBar?.rhythmEvents?.some(previous => previous.instrument === event.instrument && previous.kind === 'note' && sameTime(previous.step+previous.duration,barSlots(previousBar))))))) return { valid: false, overlaps: 0, missing: slots, voices: 0 }
  const used = [...new Set(events.map((event) => event.instrument))]
  for (const instrument of used) {
    const intervals=rhythmIntervals(events,instrument,slots)
    overlaps+=intervals.filter(i=>i.owners.length>1).reduce((n,i)=>n+i.end-i.start,0)
    missing+=intervals.filter(i=>!i.owners.length).reduce((n,i)=>n+i.end-i.start,0)
  }
  return { valid: used.length > 0 && !overlaps && !missing, overlaps, missing, voices: used.length }
}
export function reviewedBar(events: RhythmEvent[], slots = 16, previousBar?: ChartBar): ChartBar {
  if (!checkReviewedRhythm(events, slots, previousBar).valid) throw new Error('Resolve missing time and overlaps before confirming.')
  const bar: ChartBar = { ...completeBar(slots), ...(slots === 8 ? { beats: 2 as const } : slots===12?{beats:3 as const}:slots===20?{beats:5 as const}:slots===16?{}:{meter:(slots===10?'5/8':slots===14?'7/8':slots===18?'9/8':slots===22?'11/8':slots===28?'7/4':'12/8') as import('./meterModel').ScoreMeter}) }
  for (const event of events) if (event.kind === 'note' && !event.tieFromPrevious) bar[event.instrument]![Math.floor(event.step+1e-8)] = event.dynamic
  bar.rhythmEvents = events.map(({ limb,rudiment,note,hold,instrument, step, duration, kind, dynamic, tieFromPrevious,sourceAnchor,grace,articulation,restOrigin,hand,roll,mark,hairpin,hairpinEnd,endMark,tuplet }) => ({ ...(limb?{limb}:{}),...(rudiment?{rudiment}:{}),...(note?{note}:{}),...(hold?{hold}:{}),...(tuplet?{tuplet}:{}),instrument, step, duration, kind, dynamic, ...(tieFromPrevious ? { tieFromPrevious } : {}),...(sourceAnchor?{sourceAnchor:{...sourceAnchor}}:{}),...(restOrigin?{restOrigin}:{}),...(grace?{grace}:{}),...(articulation?{articulation}:{}),...(hand?{hand}:{}),...(roll?{roll}:{}),...(mark?{mark}:{}),...(hairpin?{hairpin}:{}),...(hairpinEnd!==undefined?{hairpinEnd}:{}),...(endMark?{endMark}:{}) }))
  return bar
}
export function validReviewedBar(bar: ChartBar, previousBar?: ChartBar): boolean {
  const slots = barSlots(bar)
  if (bar.rhythmEvents === undefined) return true
  if (!checkReviewedRhythm(bar.rhythmEvents, slots, previousBar).valid) return false
  const expected = reviewedBar(bar.rhythmEvents, slots, previousBar)
  return CHART_INSTRUMENTS.every((instrument) => {
    const actual = bar[instrument] ?? Array<number>(Math.max(16,Math.ceil(slots))).fill(0)
    return Array.isArray(actual) && actual.length === Math.max(16,Math.ceil(slots)) && actual.every((value, step) => value === expected[instrument]![step])
  })
}
export function fillReviewedRests(events:RhythmEvent[],instrument:ChartInstrument,slots=16):RhythmEvent[]{
 const added:RhythmEvent[]=[];for(const gap of rhythmIntervals(events,instrument,slots).filter(i=>!i.owners.length)){const startTime=gap.start,length=gap.end-gap.start;if(Number.isInteger(startTime)&&Number.isInteger(length))for(let step=startTime;step<gap.end;step++)added.push({instrument,step,duration:1,kind:'rest',dynamic:2,restOrigin:'gap'});else for(const fragment of decomposeTime(startTime,length))added.push({...fragment,instrument,kind:'rest',dynamic:2})}
 if(events.length+added.length>4096)throw Error('Rest fill exceeds event capacity.');return [...events,...added]
}
