import type {RhythmEvent} from './rhythmTypes'
import {staffLayout,writtenHeadActive} from './scorePresentation'
import {barMeter} from './meterModel'
import {staffRestNotation} from './staffRestNotation'
import {reviewedNotationBeams} from './reviewedNotationBeams'
import {durationNotation,sameTime} from './rhythmTime'
import { barSlots } from './chartMeter'
import { groupedGridNotation } from './gridNotationGrouping'
import { useState,useRef,memo } from 'react'
import { staffCountLabel } from './staffCountLabels'
import type { StaffCountMode } from './staffCountLabels'
import { CHART_INSTRUMENTS, notesFor } from './songChartLogic'
import type { ChartBar } from './songChartLogic'
const DEFAULT_HEAD_Y = { 'Hi-hat': 50, Snare: 70, Kick: 90, Crash: 35, Ride: 45, 'Kick 2': 95, 'Floor tom 2': 85, 'Floor tom 1': 80, 'Tom 3': 75, 'Tom 2': 65, 'Tom 1': 60, 'Pedal hi-hat': 100, 'Open hi-hat': 50, China: 30, Splash: 40, 'Ride bell': 45 }

/** Simultaneous sixteenth-note strikes share one stem on a percussion staff. */
export const ChartStaffNotation=memo(function ChartStaffNotation({ bar, barNumber, activeStep, playheadStep, notationZoom=100, initialCountMode = 'eighth', countMode: controlledCountMode, onCountModeChange, instruments = CHART_INSTRUMENTS, nextBar, compact = false, dark = false, onSelectStep, onSelectEvent,onMoveEvent,selectedEvent,hideCountLabels=false,publisher }: { publisher?:import('./drumNotationProfiles').DrumNotationProfile;hideCountLabels?:boolean; onSelectEvent?:(event:RhythmEvent)=>void; onMoveEvent?:(event:RhythmEvent,step:number)=>void; selectedEvent?:Pick<RhythmEvent,'instrument'|'step'|'kind'>; notationZoom?:number; playheadStep?:number; compact?:boolean; dark?:boolean; onSelectStep?:(step:number)=>void; nextBar?:ChartBar; bar: ChartBar; barNumber: number; activeStep: number; initialCountMode?: StaffCountMode; countMode?: StaffCountMode; onCountModeChange?: (mode: StaffCountMode) => void; instruments?: readonly typeof CHART_INSTRUMENTS[number][] }) {
  const HEAD_Y={...DEFAULT_HEAD_Y,...Object.fromEntries(Object.entries(publisher?.positions??{}).map(([v,o])=>[v,55+o!*10]))} as typeof DEFAULT_HEAD_Y
  const [localCountMode, setCountMode] = useState<StaffCountMode>(initialCountMode)
  const countMode = controlledCountMode ?? localCountMode
  const drag=useRef<{event:RhythmEvent;x:number}|null>(null),movedClick=useRef(false)
  const [crashStyle, setCrashStyle] = useState<'ledger' | 'circle'>('ledger')
  const displayBar = groupedGridNotation(bar, countMode)
  const beams=reviewedNotationBeams(displayBar.rhythmEvents??[],['6/8','9/8','12/8'].includes(barMeter(bar))?6:4)
  const slots = barSlots(bar)
  const visibleRests=displayBar.rhythmEvents?staffRestNotation(displayBar.rhythmEvents,slots,instruments,bar.rhythmEvents?undefined:countMode==='quarter'?4:countMode==='eighth'?2:1):[]
  const displaySteps=[...new Set([...Array.from({length:slots},(_,i)=>i),...(displayBar.rhythmEvents?.map(e=>e.step)??[]),...visibleRests.map(e=>e.step),...(activeStep>=0?[activeStep]:[])])].sort((a,b)=>a-b)
  const smallestGap=Math.min(1,...displaySteps.slice(1).map((s,i)=>s-displaySteps[i]).filter(v=>v>0))
  const tuplets=instruments.flatMap(instrument=>{const events=(displayBar.rhythmEvents??[]).filter(e=>e.instrument===instrument).sort((a,b)=>a.step-b.step),groups:{instrument:typeof instrument;start:number;end:number;count:number}[]=[];for(let i=0;i<events.length;i++){const a=events[i],spec=durationNotation(a.duration),count=spec.tuplet?.actual;if(!count)continue;const group=events.slice(i,i+count);if(group.length===count&&group.every((e,j)=>sameTime(e.duration,a.duration)&&sameTime(e.step,a.step+j*a.duration))){groups.push({instrument,start:a.step,end:group.at(-1)!.step,count});i+=count-1}}return groups})
  const inkColor=dark?'#d4d4d8':'#18181b'
  const {width,start,left,spacing,end,signatureX}=staffLayout(compact,slots); const cursor=playheadStep??activeStep
  return <section className="min-w-0 space-y-2" aria-label="Drum staff notation">
    {!compact && <><h4 className="font-semibold">Musical Staff - Bar {barNumber}</h4>
    <p className="text-xs text-zinc-400">One {barMeter(bar)} percussion staff. Reviewed bars show straight/dotted durations, within-bar ties and rests; grid symbols follow the selected count mode where onsets allow grouping. Source PDFs may use different positions. Parentheses mean ghost notes.</p>
    <div className="flex flex-wrap gap-3"><label className="text-sm">Count labels<select aria-label="Staff count labels" value={countMode} onChange={(event) => { const mode = event.target.value as StaffCountMode; setCountMode(mode); onCountModeChange?.(mode) }} className="ml-2 rounded bg-zinc-900 p-2"><option value="quarter">Quarter: 1 2 3 4</option><option value="eighth">Eighth: 1 & 2 &</option><option value="sixteenth">Sixteenth: 1 e & a</option></select></label><label className="text-sm">Crash head style<select aria-label="Crash head style" value={crashStyle} onChange={(event) => setCrashStyle(event.target.value as 'ledger' | 'circle')} className="ml-2 rounded bg-zinc-900 p-2"><option value="ledger">Cross with ledger line</option><option value="circle">Circled cross</option></select></label></div>
    <p className="text-xs text-zinc-400">Count mode also groups grid symbols where no stroke is lost. This is a display assumption, not PDF rhythm recognition. Reviewed durations remain authoritative. Playback onsets are unchanged. Cymbal legends vary by publisher.</p>
    </>}
    <div className={compact ? dark ? "overflow-auto rounded bg-zinc-950 p-1" : "overflow-auto rounded bg-zinc-100 p-1" : "overflow-auto rounded-lg border border-white/20 bg-zinc-100 p-2"}>
      <svg role="img" aria-label={`Bar ${barNumber} drum notation`} viewBox={`0 -25 ${width} ${bar.rhythmEvents?.some(e=>e.hand||e.mark||e.hairpin)?230:190}`} className="block h-auto w-full max-w-full" style={{ color: inkColor,minWidth:smallestGap<.5?width*Math.min(4,.5/smallestGap):displaySteps.length>20?displaySteps.length*24:compact&&notationZoom>100?400*notationZoom/100:undefined }}>
        <title>One percussion staff for the supported drum kit</title>
        {[55, 65, 75, 85, 95].map((y) => <line key={y} x1={left} y1={y} x2={end} y2={y} stroke="currentColor" strokeWidth={0.7} />)}
        <line data-testid="staff-start-barline" x1={left} y1={55} x2={left} y2={95} stroke="currentColor" /><line data-testid="staff-end-barline" x1={end} y1={55} x2={end} y2={95} stroke="currentColor" />
        <path d={`M ${left+8} 64 v 22 M ${left+12} 64 v 22`} stroke="currentColor" strokeWidth={2} />
        <text data-testid="meter-numerator" x={signatureX} y={71} textAnchor="middle" fontSize={15} fill="currentColor">{barMeter(bar).split('/')[0]}</text><text data-testid="meter-denominator" x={signatureX} y={88} textAnchor="middle" fontSize={15} fill="currentColor">{barMeter(bar).split('/')[1]}</text>
        {beams.filter(b=>instruments.includes(b.instrument)).map((beam,i)=>{const x=start+beam.from*spacing+(['Kick','Kick 2','Pedal hi-hat'].includes(beam.instrument)?15:25),end=beam.stub?x+(beam.stub==='right'?1:-1)*Math.min(18,spacing*.5):start+beam.to*spacing+(['Kick','Kick 2','Pedal hi-hat'].includes(beam.instrument)?15:25),y=['Kick','Kick 2','Pedal hi-hat'].includes(beam.instrument)?HEAD_Y[beam.instrument]+32-(beam.level-1)*7:HEAD_Y[beam.instrument]-32+(beam.level-1)*7;return <path key={i} aria-label={`${beam.instrument} beam level ${beam.level}${beam.stub?' partial':''}`} d={`M ${x} ${y} H ${end}`} stroke="currentColor" strokeWidth={3} fill="none"/>})}
        {tuplets.map((group,i)=>{const x=start+group.start*spacing+20,end=start+group.end*spacing+20,y=HEAD_Y[group.instrument]-50;return <g key={i} aria-label={`${group.instrument} ${group.count===3?'triplet':'quintuplet'} group`} stroke="currentColor"><path d={`M ${x-7} ${y+4} v -4 H ${end+7} v 4`} fill="none"/><text x={(x+end)/2} y={y-3} textAnchor="middle" fontSize={11} stroke="none" fill="currentColor">{group.count}</text></g>})}
        {cursor>=0&&<rect data-testid="score-playhead" x={start+20+Math.min(slots,cursor)*spacing-.75} y={50} width={1.5} height={50} fill="#fbbf24" opacity={.65}/>}
        {displaySteps.map((step) => {
          const x = start + step * spacing + 20; const color = activeStep === step ? dark ? '#fbbf24' : '#b45309' : inkColor
          const hits = instruments.filter((instrument) => displayBar.rhythmEvents?displayBar.rhythmEvents.some(e=>e.instrument===instrument&&sameTime(e.step,step)&&e.kind==='note'):notesFor(bar, instrument)[step] !== 0)
          const headOffsets = new Map<string, number>()
          const ordered = [...hits].sort((a, b) => HEAD_Y[a] - HEAD_Y[b])
          ordered.forEach((instrument, index) => {
            const previous = ordered[index - 1]
            headOffsets.set(instrument, previous && HEAD_Y[instrument] - HEAD_Y[previous] <= 8 && headOffsets.get(previous) === 0 ? -11 : 0)
          })
          const stemTop = hits.length ? Math.min(...hits.map((instrument) => HEAD_Y[instrument])) - 32 : 0
          return <g key={step}>
            
            {!displayBar.rhythmEvents && !hits.length && <g stroke={color} fill={color} strokeWidth={1.5}>
              <path d={`M ${x + 7} 62 l -9 30 M ${x + 6} 64 q -6 9 -12 1 M ${x + 3} 74 q -6 9 -12 1`} fill="none" /><circle cx={x - 7} cy={63} r={2.3} /><circle cx={x - 10} cy={73} r={2.3} />
            </g>}
            {instruments.map((instrument) => {
              const event=displayBar.rhythmEvents?.find(item=>item.instrument===instrument&&sameTime(item.step,step)&&item.kind==='note')??visibleRests.find(item=>item.instrument===instrument&&sameTime(item.step,step))
              const headActive=writtenHeadActive(displayBar,instrument,step,cursor); const voiceColor=headActive?(dark?'#fbbf24':'#b45309'):inkColor
              const y=event?.kind==='rest'?75:HEAD_Y[instrument]
              const note=displayBar.rhythmEvents?(event?.kind==='note'?event.dynamic:0):notesFor(bar,instrument)[step];const spec=durationNotation(event?.duration??1);const value=spec.label.toLowerCase()
              return <g key={instrument} data-testid={`staff-${instrument}-${step}`} data-active={activeStep === step} aria-label={`${instrument} slot ${step + 1}: ${event ? value + ' ' + event.kind : displayBar.rhythmEvents ? 'continuation or inactive voice' : ['sixteenth rest', 'ghost sixteenth note', 'sixteenth note', 'accented sixteenth note'][note]}`} stroke={voiceColor} fill={voiceColor}>
                <title>{`${instrument} slot ${step + 1}: ${event ? (event.tieFromPrevious ? 'tied continuation' : event.kind) : ['rest', 'ghost', 'note', 'accent'][note]}`}</title>
                {event?.kind === 'rest' && <g data-testid={`review-rest-${instrument}-${step}`}>
                  {['whole','half'].includes(spec.type)?<rect x={x-6} y={y-4} width={12} height={4}/>:spec.type==='quarter' ? <path d={`M ${x} ${y - 12} l -5 7 8 7 -6 7 5 7`} fill="none" strokeWidth={2} /> : <><path d={`M ${x + 4} ${y - 10} l -8 24`} fill="none" strokeWidth={2} /><circle cx={x} cy={y - 8} r={3} />{Array.from({length:Math.max(0,spec.flags-1)},(_,i)=><circle key={i} cx={x-3-i*3} cy={y+1+i*7} r={3}/>)}</>}
                </g>}
                {displayBar.rhythmEvents && event?.kind === 'note' && spec.type!=='whole' && <path data-testid={`review-stem-${instrument}-${step}`} d={`M ${x + (['Kick','Kick 2','Pedal hi-hat'].includes(instrument)?-5:5)} ${y} V ${y + (['Kick','Kick 2','Pedal hi-hat'].includes(instrument)?32:-32)}${Array.from({length:beams.some(b=>b.instrument===instrument&&(sameTime(b.from,step)||sameTime(b.to,step)))?0:spec.flags},(_,i)=>['Kick','Kick 2','Pedal hi-hat'].includes(instrument)?` M ${x-5} ${y+32-i*7} q -15 -8 -8 -18`:` M ${x+5} ${y-32+i*7} q 15 8 8 18`).join('')}`} fill="none" strokeWidth={1.5} />}
                {note > 0 && headOffsets.get(instrument) === -11 && <path d={`M ${x - 5} ${y} H ${x + 5}`} fill="none" strokeWidth={1} />}
                {event && spec.dot && <circle cx={x+13} cy={y-2} r={2} />}
                {event?.kind==='note' && sameTime(event.step+event.duration,slots) && nextBar?.rhythmEvents?.some(item=>item.instrument===instrument&&item.step===0&&item.tieFromPrevious) && <path aria-label="Tie to next bar" d={`M ${x+7} ${y+9} Q ${width-50} ${y+25} ${width-12} ${y+9}`} fill="none" />}
                {event?.tieFromPrevious && <path aria-label={step===0?"Tie from previous bar":"Tied continuation"} d={`M ${step===0?left:x-spacing+7} ${y+9} Q ${step===0?left+12:x-spacing/2} ${y+25} ${x-7} ${y+9}`} fill="none" />}
                {(note > 0 || event?.kind === 'note') && <g data-note-active={headActive} transform={`translate(${headOffsets.get(instrument) ?? 0},0)`}>
                  {headActive&&<rect data-testid={`written-highlight-${instrument}-${step}`} x={x-11} y={y-10} width={22} height={20} rx={5} fill="#fbbf24" opacity={.25} stroke="none"/>}
                  {instrument === 'Ride bell'&&!publisher?.heads[instrument] ? <path d={`M ${x} ${y-6} l 6 6 -6 6 -6 -6 Z`} /> : (publisher?.heads[instrument]?publisher.heads[instrument]==='cross':['Hi-hat', 'Crash', 'Ride', 'Pedal hi-hat', 'Open hi-hat', 'China', 'Splash', 'Ride bell'].includes(instrument)) ? <><path d={`M ${x - 5} ${y - 4} l 10 8 M ${x - 5} ${y + 4} l 10 -8`} strokeWidth={2} fill="none" />{instrument === 'Open hi-hat' && <circle cx={x} cy={y - 13} r={4} fill="none" strokeWidth={1.2} />}{instrument === 'China' && <circle cx={x} cy={y} r={8} fill="none" strokeWidth={1} />}{instrument === 'Splash' && <path d={`M ${x-10} ${y} H ${x+10} M ${x-10} ${y+10} H ${x+10}`} fill="none" strokeWidth={1}/>} {instrument === 'Crash' && (crashStyle === 'circle' ? <circle cx={x} cy={y} r={8} fill="none" strokeWidth={1} /> : <path data-testid={`crash-ledger-${step}`} d={`M ${x - 12} ${y} H ${x + 12}`} strokeWidth={1.2} fill="none" />)}</> : <ellipse cx={x} cy={y} rx={6} ry={4} transform={`rotate(-18 ${x} ${y})`} fill={event&&['half','whole'].includes(spec.type)?'none':undefined} strokeWidth={1.5} />}
                  {event?.hand&&<text x={x} y={153} fontSize={11} textAnchor="middle" stroke="none">{event.hand}</text>}{event?.mark&&<text x={x} y={174} fontSize={11} textAnchor="middle" stroke="none">{event.mark}</text>}{event?.roll&&<><path aria-label={`Measured roll: ${event.roll} strokes`} d={`M ${x-2} ${y-19} l 13 -6 M ${x-2} ${y-13} l 13 -6`} fill="none" strokeWidth={2}/><text x={x} y={y-47} fontSize={9} stroke="none">{event.roll}</text></>}{event?.hairpin&&<path aria-label={event.hairpin} d={event.hairpin==='crescendo'?`M ${x} 168 l 30 -4 M ${x} 168 l 30 4`:`M ${x} 164 l 30 4 M ${x} 172 l 30 -4`} fill="none"/>}{event?.grace&&Array.from({length:event.grace},(_,i)=><g key={i}><ellipse cx={x-18-i*10} cy={y+3} rx={3.5} ry={2.5}/><path d={`M ${x-15-i*10} ${y+3} v -19 l 6 4 M ${x-19-i*10} ${y-4} l 8 -5`} fill="none"/></g>)}{event?.articulation&&<text x={x} y={y-40} fontSize={9} stroke="none">{event.articulation}</text>}{note === 1 && <><text x={x - 13} y={y + 5} fontSize={18} stroke="none">(</text><text x={x + 8} y={y + 5} fontSize={18} stroke="none">)</text></>}
                </g>}
              </g>
            })}
            {!displayBar.rhythmEvents && hits.length > 0 && <g stroke={color} fill="none" strokeWidth={1.5}>
              <path d={`M ${x + 5} ${Math.max(...hits.map((instrument) => HEAD_Y[instrument]))} V ${stemTop} M ${x + 5} ${stemTop} q 15 8 8 18 M ${x + 5} ${stemTop + 7} q 15 8 8 18`} />
              {hits.some((instrument) => notesFor(bar, instrument)[step] === 3) && <path d={`M ${x - 6} ${stemTop - 12} l 12 4 -12 4`} strokeWidth={1.8} />}
            </g>}
            {!hideCountLabels&&<text data-testid={`staff-count-${step}`} x={x} y={133} textAnchor="middle" fontSize={11} fill={color}>{staffCountLabel(step, countMode,slots)}</text>}
            {onSelectStep && <rect role="button" tabIndex={0} aria-label={`Start at bar ${barNumber}, slot ${step+1}`} x={x-spacing/2} y={0} width={spacing} height={145} fill="transparent" className="cursor-pointer focus-visible:stroke-cyan-600" onClick={()=>onSelectStep(step)} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelectStep(step)}}}/>}
            {onSelectEvent&&instruments.flatMap(instrument=>{const event=displayBar.rhythmEvents?.find(e=>e.instrument===instrument&&sameTime(e.step,step)&&(e.kind==='note'||visibleRests.some(r=>r.instrument===instrument&&sameTime(r.step,step))));if(!event)return [];const y=event.kind==='rest'?75:HEAD_Y[instrument],selected=selectedEvent?.instrument===instrument&&sameTime(selectedEvent.step,step)&&selectedEvent.kind===event.kind;return [<g key={'edit-'+instrument}>{selected&&<rect x={x-11} y={y-12} width={22} height={24} rx={4} stroke="#67e8f9" strokeWidth={1.5} fill="none"/>}<rect role="button" tabIndex={0} aria-label={`Edit ${instrument} ${event.kind} in bar ${barNumber} at slot ${step+1}`} x={x-10} y={y-12} width={20} height={24} fill="transparent" className="cursor-pointer focus-visible:stroke-cyan-300" onClick={e=>{e.stopPropagation();if(movedClick.current){movedClick.current=false;return}onSelectEvent(event)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();onSelectEvent(event)}}} onPointerDown={e=>{if(e.button!==0||event.kind!=='note'||!onMoveEvent)return;drag.current={event,x:e.clientX};e.currentTarget.setPointerCapture?.(e.pointerId)}} onPointerUp={e=>{const held=drag.current;drag.current=null;if(!held||!onMoveEvent)return;const rendered=e.currentTarget.ownerSVGElement?.getBoundingClientRect().width??width,delta=Math.round((e.clientX-held.x)*width/rendered/spacing);if(delta){movedClick.current=true;onMoveEvent(held.event,held.event.step+delta)}}} onPointerCancel={()=>{drag.current=null}}/></g>]})}
          </g>
        })}
      </svg>
    </div>
    {!compact && <p className="text-xs text-zinc-400">Coverage gaps in inactive instruments do not add source rest symbols. Shared silence is shown once; explicitly reviewed source rests are retained. Continuing durations have no new strike. Playback triggers note onsets only. Grid editing discards duration review and turns tied heads into separate grid strikes. Recheck ties before confirming again.</p>}
  </section>
})
