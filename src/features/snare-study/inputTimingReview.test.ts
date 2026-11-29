import {expect,it} from 'vitest'
import {compareInputTiming} from './inputTimingReview'
const expected=[0,125,250,375,500].map((timeMs,i)=>({timeMs,accent:i===4,grace:false,hand:'R' as const,group:'roll'}))
it('corrects a known offset and aligns dense strokes without turning an inserted hit into a missing expected note',()=>{const hits=[{timeMs:40,velocity:60},{timeMs:165,velocity:60},{timeMs:210,velocity:20},{timeMs:290,velocity:60},{timeMs:415,velocity:60},{timeMs:540,velocity:100}];const result=compareInputTiming(expected,hits,40,50);expect(result.matches).toHaveLength(5);expect(result.extra).toHaveLength(1);expect(result.missing).toHaveLength(0);expect(result.meanAbsoluteErrorMs).toBe(0);expect(result.intervals.map(i=>i.observedMs)).toEqual([125,125,125,125]);expect(result.accentVelocity).toBe(100)})
it('reports a dropped strike and keeps uncalibrated bias separate from interval accuracy',()=>{const report=compareInputTiming(expected,expected.filter((_,i)=>i!==2).map(e=>({timeMs:e.timeMs+30,velocity:50})),0,50);expect(report.missing).toHaveLength(1);expect(report.biasMs).toBe(30);expect(report.meanAbsoluteErrorMs).toBe(30);expect(()=>compareInputTiming(expected,[],999)).toThrow()})

it('rejects a nonfinite matching window before alignment',()=>{expect(()=>compareInputTiming(expected,[],0,NaN)).toThrow();expect(()=>compareInputTiming(expected,[],0,Infinity)).toThrow()})
