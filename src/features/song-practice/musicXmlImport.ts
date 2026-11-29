import {xmlExpression} from './musicXmlExpression'
import {DYNAMIC_LEVELS} from './noteExpression'
import type {DynamicMark} from './noteExpression'
import {SCORE_METERS,meterSlots} from './meterModel'
import type {ScoreMeter} from './meterModel'
import {expandedMusicXmlMeasures} from './musicXmlRepeats'
import {supportedDuration,alignedTime,tickTime,timeTick,sameTime,validTuplet} from './rhythmTime'
import {fillReviewedRests,reviewedBar} from './reviewedRhythm'
import { checkReviewedRhythm } from './reviewedRhythm'
import type { RhythmEvent } from './rhythmTypes'
import { blankBar } from './songChartLogic'
import type { ChartBar, ChartInstrument, SongChart } from './songChartLogic'
const text = (node: Element, selector: string) => node.querySelector(selector)?.textContent?.trim() ?? ''
export function importMusicXml(xml: string, partId?:string): SongChart {
  if (xml.length > 8*1024*1024 || /<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('Use an uncompressed MusicXML file without a DTD, below8 MB.')
  const document = new DOMParser().parseFromString(xml, 'application/xml')
  if (document.querySelector('parsererror') || document.documentElement.localName !== 'score-partwise') throw new Error('Expected a valid score-partwise MusicXML document.')
  const parts = document.querySelectorAll('score-partwise > part')
  if (parts.length !== 1 && !partId) throw new Error('Select one percussion part before importing.')
  const part=partId?Array.from(parts).find(item=>item.getAttribute('id')===partId):parts[0]
  if(!part)throw Error('Selected part is missing.')
  const definitions=Array.from(document.querySelectorAll('part-list > score-part'))
  const definition=definitions.find(item=>item.getAttribute('id')===part.getAttribute('id')) ?? (parts.length===1 ? definitions[0] ?? document.createElement('score-part') : undefined)
  if(!definition)throw Error('Selected part has no instrument definition.')

  const mapping = new Map<string, ChartInstrument>()
  for (const item of definition.querySelectorAll('midi-instrument')) {
    const midi = Number(text(item, 'midi-unpitched'))
    // MusicXML midi-unpitched is one-based (GM drum-note number plus one).
    const gm: Record<number, ChartInstrument> = { 36: 'Kick 2', 37: 'Kick', 39: 'Snare', 41: 'Snare', 42: 'Floor tom 2', 44: 'Floor tom 1', 46: 'Tom 3', 48: 'Tom 2', 49: 'Tom 2', 51: 'Tom 1', 43: 'Hi-hat', 45: 'Pedal hi-hat', 47: 'Open hi-hat', 50: 'Crash', 58: 'Crash', 52: 'Ride', 54: 'Ride bell', 60: 'Ride', 53: 'China', 56: 'Splash' }
    const instrument = gm[midi]
    if (instrument) mapping.set(item.getAttribute('id') ?? '', instrument)
  }
  const measures = expandedMusicXmlMeasures(part)
  if (!measures.length || measures.length > 256) throw new Error('Import between one and256 complete 2/4 or 4/4 bars.')
  let divisions = 0; let bpm = 60; let meter:ScoreMeter|null=null; let chartMeter:ScoreMeter|'mixed'|null=null; let firstBpm:number|null=null;let directionMark:DynamicMark|undefined,directionHairpin:RhythmEvent['hairpin'];let markRevision=0
   const openTies=new Map<ChartInstrument,number>(); const previousBars:ChartBar[]=[]
  const locations:{bar:number;event:number;note:number}[]=[]
  const sharedVoices=new Map<string,Set<ChartInstrument>>()
  for(const note of part.querySelectorAll('note')){const instrument=mapping.get(note.querySelector('instrument')?.getAttribute('id')??'');const voice=text(note,'voice');if(instrument&&voice){const used=sharedVoices.get(voice)??new Set<ChartInstrument>();used.add(instrument);sharedVoices.set(voice,used)}}
  const bars = Array.from(measures, (measure) => {
    const attributes = measure.querySelector(':scope > attributes')
    if (attributes) {
      if (text(attributes, 'divisions')) divisions = Number(text(attributes, 'divisions'))
      if (attributes.querySelector('time')) { const beats = text(attributes, 'time > beats'); const value=beats+'/'+text(attributes,'time > beat-type');meter=SCORE_METERS.includes(value as ScoreMeter)?value as ScoreMeter:null }
    }
    if (!meter || !Number.isFinite(divisions) || divisions <= 0) throw new Error('Explicit divisions and 2/4 or 4/4 meter are required.')
    chartMeter=chartMeter&&chartMeter!==meter?'mixed':meter
    let slots = meterSlots(meter)
    const tempo = measure.querySelector(':scope > sound[tempo]')?.getAttribute('tempo')
    if (tempo) { const next = Number(tempo); if (!Number.isFinite(next) || next < 40 || next > 240) throw new Error('Tempo must be 40–240 BPM.'); bpm=next }
    if(firstBpm===null){if(!Number.isInteger(bpm))throw Error('Base tempo must be a whole BPM.');firstBpm=bpm;}const bar:ChartBar={...blankBar(),meter,tempo:bpm}; let cursor = 0; let previous = 0; let extent = 0; let hasPrevious = false; let events:RhythmEvent[]=[];const graceCounts=new Map<ChartInstrument,number>(); const voiceMap=new Map<string,ChartInstrument>([...sharedVoices].filter(([,names])=>names.size===1).map(([voice,names])=>[voice,[...names][0]])); 
    const locationMap=new Map<RhythmEvent,number>();const appliedMarks=new Map<ChartInstrument,number>();
    for (const entry of Array.from(measure.children)) {const beforeEvents=events.length;
      if(entry.localName==='direction'){const value=entry.querySelector('sound[tempo]')?.getAttribute('tempo');if(value){const next=Number(value),position=cursor+Number(text(entry,'offset')||0)/divisions*4;if(!Number.isFinite(next)||next<40||next>240||position<0||position>=slots)throw Error('Invalid tempo-change position or BPM.');if(position===0){bar.tempo=next;if(!previousBars.length)firstBpm=next}else{bar.tempoChanges=[...(bar.tempoChanges??[]),{step:position,bpm:next}].sort((a,b)=>a.step-b.step)}bpm=next}const mark=entry.querySelector('dynamics')?.firstElementChild?.localName;if(mark&&Object.hasOwn(DYNAMIC_LEVELS,mark)){directionMark=mark as DynamicMark;markRevision++}const wedge=entry.querySelector('wedge')?.getAttribute('type');if(wedge==='crescendo'||wedge==='diminuendo'){directionHairpin=wedge;markRevision++}if(wedge==='stop'){const end=cursor+Number(text(entry,'offset')||0)/divisions*4;for(const event of events)if(event.hairpin&&!event.hairpinEnd)event.hairpinEnd=end;directionHairpin=undefined};continue}
      if (!['note','backup','forward'].includes(entry.localName)) continue
      if(entry.querySelector('grace')){const name=mapping.get(entry.querySelector('instrument')?.getAttribute('id')??'');if(!name||entry.querySelector('rest'))throw Error('Grace notes require a mapped percussion instrument.');const count=(graceCounts.get(name)??0)+1;if(count>2)throw Error('Only flam and drag grace groups are supported.');graceCounts.set(name,count);continue}
      const duration = Number(text(entry, 'duration')) / divisions * 4
      const actual=Number(text(entry,'actual-notes')),normal=Number(text(entry,'normal-notes')),type=text(entry,'type'),base=({whole:16,half:8,quarter:4,eighth:2,'16th':1,'32nd':.5,'64th':.25} as Record<string,number>)[type]?( {whole:16,half:8,quarter:4,eighth:2,'16th':1,'32nd':.5,'64th':.25} as Record<string,number>)[type]*(entry.querySelector('dot')?1.5:1):duration*actual/normal
      const tuplet=entry.querySelector('time-modification')?{actual,normal,base}:undefined
      if(tuplet&&!validTuplet(tuplet))throw Error('Tuplet ratios require actual 2–32, normal 1–32 and an explicit supported note type.')
      const savedTuplet=tuplet&&(!!entry.querySelector('dot')||!(actual===3&&normal===2||actual===5&&normal===4||actual===7&&normal===4))?tuplet:undefined
      if(!alignedTime(duration)||duration<=0)throw Error('Invalid rhythmic timing.');if(entry.localName==='note'&&!supportedDuration(duration,tuplet))throw Error('Unsupported rhythmic value.');
      if (entry.localName === 'backup') { cursor=tickTime(timeTick(cursor-duration)); hasPrevious = false; if (cursor < 0) throw new Error('Invalid voice timing.'); continue }
      const chord = !!entry.querySelector('chord'); const start = chord ? previous : cursor
      if (chord && !hasPrevious) throw new Error('Chord has no preceding note.')
      if (timeTick(start+duration)>timeTick(slots)+1e-5 || start < 0) throw new Error('Incomplete or overflowing bar timing.')
      if (entry.localName === 'note' && !entry.querySelector('rest')) {
        const instrument = mapping.get(entry.querySelector('instrument')?.getAttribute('id') ?? '')
        if (!instrument || !entry.querySelector('unpitched')) throw new Error('Unsupported or unspecified instrument. Use supported GM drum/tom/cymbal voices; extras such as cowbell remain unsupported.')
        const dynamic=entry.querySelector('accent, strong-accent') ? 3 : entry.querySelector('notehead[parentheses="yes"]') ? 1 : 2
        const stop=!!entry.querySelector('tie[type="stop"]'); const tieStart=!!entry.querySelector('tie[type="start"]')
        if(stop && !sameTime(openTies.get(instrument)??-99,start) || !stop && openTies.has(instrument))throw new Error('Unsupported or broken tie. Ties must join adjacent reviewed notes of the same instrument.')
        if(stop)openTies.delete(instrument);if(tieStart)openTies.set(instrument,start+duration)
        if(!stop)bar[instrument]![Math.floor(start)] = dynamic
        const expression=xmlExpression(entry,duration);if((directionMark||directionHairpin)&&appliedMarks.get(instrument)!==markRevision){expression.mark??=directionMark;expression.hairpin??=directionHairpin;appliedMarks.set(instrument,markRevision)}
        if(supportedDuration(duration,tuplet))events.push({...expression,...(savedTuplet?{tuplet:savedTuplet}:{}),instrument,step:start,duration,kind:'note',dynamic,...(graceCounts.has(instrument)?{grace:graceCounts.get(instrument) as 1|2}:{}),...(text(entry,'other-articulation')?{articulation:text(entry,'other-articulation') as RhythmEvent['articulation']}:{}),...(stop?{tieFromPrevious:true}:{})});graceCounts.delete(instrument)
      }
      if(entry.localName==='note' && entry.querySelector('rest')) { if(entry.querySelector('tie'))throw new Error('Rests cannot be tied.'); const instrument=voiceMap.get(text(entry,'voice'))??(mapping.size===0?'Snare':undefined); if(instrument && supportedDuration(duration,tuplet))events.push({...(savedTuplet?{tuplet:savedTuplet}:{}),instrument,step:start,duration:duration as RhythmEvent['duration'],kind:'rest',dynamic:2,...(entry.getAttribute('print-object')==='no'?{restOrigin:'gap' as const}:entry.getAttribute('print-object')==='yes'?{restOrigin:'explicit' as const}:{})}) }
      if(events.length>beforeEvents)locationMap.set(events[events.length-1],Array.from(measure.querySelectorAll(':scope > note')).indexOf(entry));
      if (!chord) { previous = cursor; cursor=tickTime(timeTick(cursor+duration)); hasPrevious = entry.localName === 'note' }
      extent = Math.max(extent, start + duration)
    }
    if(directionHairpin)throw Error('Cross-bar hairpins require explicit per-bar expression review.');
    for(const [instrument,end] of openTies){if(!sameTime(end,slots))throw new Error('Tie does not reach the next bar.');openTies.set(instrument,0)}
    if(!sameTime(extent,slots)){if(measure.getAttribute('implicit')==='yes'&&extent>0&&extent<=32){slots=extent;bar.lengthSlots=extent}else throw new Error('incomplete measure: mark a genuine pickup/irregular measure implicit in the source or correct its timing.')} 
    if(graceCounts.size)throw Error('Grace note group has no following main note.');
    events=events.filter((event,index)=>events.findIndex(other=>JSON.stringify(other)===JSON.stringify(event))===index);
    for(const instrument of [...new Set(events.map(e=>e.instrument))])events=fillReviewedRests(events,instrument,slots)
    if(!checkReviewedRhythm(events,slots,previousBars.at(-1)).valid)throw Error('Resolve overlapping voices or broken ties before importing.');Object.assign(bar,reviewedBar(events,slots,previousBars.at(-1)))
    locations.push(...events.flatMap((event,index)=>locationMap.has(event)?[{bar:previousBars.length,event:index,note:locationMap.get(event)!}]:[]));
    previousBars.push(bar)
    return bar
  })
  if(openTies.size)throw new Error('Tie start has no following continuation.')
  return { importedSource:{format:'musicxml',xml,locations,partId:part.getAttribute('id')??'',barState:bars.map(b=>JSON.stringify(b)),expanded:measures.length!==part.querySelectorAll(':scope > measure').length||measures.some((m,i)=>Number(m.getAttribute('data-source-index'))!==i),title:(text(document.documentElement,'work-title')||'Imported MusicXML').slice(0,80),bpm:firstBpm??60},id: crypto.randomUUID(), title: (text(document.documentElement, 'work-title') || 'Imported MusicXML').slice(0, 80), bpm:firstBpm??60, bars,...(measures.some((m,i)=>Number(m.getAttribute('data-source-index'))!==i)?{barLabels:measures.map(m=>'Source bar '+(Number(m.getAttribute('data-source-index'))+1))}:{}), ...(chartMeter&&chartMeter!=='4/4'?{meter:chartMeter}:{}) }
}
