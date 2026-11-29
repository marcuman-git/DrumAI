import {scoreText} from './scoreLocalization'
import type {ChartInstrument} from './chartKit'
import {FractionalLoopPanel} from './FractionalLoopPanel'
import {KitSamplesPanel} from './KitSamplesPanel'
import {prepareKitPlayer} from './kitSamplePlayer'
import type {KitSamples} from './kitSamplePlayer'
import {PerformanceHistoryPanel} from './PerformanceHistoryPanel'
import {StudioSettingsPanel} from './StudioSettingsPanel'
import {newChartReview} from './chartReviewLogic'
import {SourceDocuments} from './SourceDocuments'
import {ProjectOrganizationPanel} from './ProjectOrganizationPanel'
import type {ProjectOrganization} from './projectOrganization'
import {barTimeSpans,barSeconds} from './tempoMap'
import {arrangementPlayback} from './songStructure'
import {PdfDraftScoreActions} from './PdfDraftScoreActions'
import {PracticeTools} from './PracticeTools'
import type {ExpectedKitHit} from './kitPerformance'
import {songSections} from './songPracticePlan'
import {SongProjectPanel} from './SongProjectPanel'
import {saveBackingSettings} from './songBackingTrack'
import {ScoreWorkspace} from './ScoreWorkspace'
import {audibleScoreTime} from './scorePresentation'
import {SongSectionPractice} from './SongSectionPractice'
import {SongSetupGuide} from './SongSetupGuide'
import {SongBackingTrack} from './SongBackingTrack'
import type {AttachedBacking} from './SongBackingTrack'
import {scheduleBackingSegment} from './songBackingTrack'
import {SCORE_METERS} from './meterModel'
import {setBarMeter,blankMeterBar} from './barMeterEditing'
import {barSlots,barMeter,chartOffsets,chartBarAt,chartTempoRange} from './meterModel'
import {backInBlackPracticeExcerpt} from './backInBlackPracticeExcerpt'
import {loadPracticeView,savePracticeWorkspace} from './songPracticeWorkspace'
import {ContinuousDrumScore} from './ContinuousDrumScore'
import type {ScorePosition} from './ContinuousDrumScore'
import {chartPlaybackAudit} from './chartPlaybackAudit'
import {withoutReviewedDurations} from './chartKit'
import {chartPlaybackFrames} from './chartPlaybackFrames'
import {chartScheduledHits} from './chartScheduledHits'
import {ChartReviewChecklist} from './ChartReviewChecklist'
import {createChartFromDraft,appendReviewedDraft} from './chartDraftWorkflow'
import {chartTimingSummary,chartCorrectionSummary} from './chartWorkflowSummary'
import { playbackStart, validPickup } from './chartPickup'
import { ReviewedBarEditor } from './ReviewedBarEditor'
import { boundaryTieVoices, setBoundaryTie } from './chartTieReview'
import { exportReviewedMusicXml } from './musicXmlExport'
import { ChartSourceReference } from './ChartSourceReference'
import { restructureReview } from './chartReviewLogic'
import type { SourceReferenceRequest } from './sourceReferenceNavigation'
import { downloadText } from './sourceReviewSession'
import { staffCountLabel } from './staffCountLabels'
import type { StaffCountMode } from './staffCountLabels'
import { changeChartMeter, chartSlots } from './chartMeter'
import type { RecognitionDraft } from './notationRecognition'
import { normalizeReview } from './chartReviewLogic'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useMemo } from 'react'
import { GlassCard } from '../../shared/components/GlassCard'
import { startPracticeSession, stopPracticeSession, trackPracticeEvent } from '../../core/services/storage/practiceEvents'
import { chartSection, CHART_INSTRUMENTS, notesFor, cycleChartNote, loadSongCharts, isSongChart, parseSongChart, saveSongCharts } from './songChartLogic'
import type { SongChart } from './songChartLogic'
import { ChartStaffNotation } from './ChartStaffNotation'
import { ChartPracticeControls } from './ChartPracticeControls'
import { defaultMix, defaultTraining, ladderBpm, mixLevel } from './chartPracticeSettings'
import { useChartHistory } from './useChartHistory'
import { MusicXmlImportPanel } from './MusicXmlImportPanel'

function canAppendDraftChart(chart:SongChart,draft:RecognitionDraft){try{appendReviewedDraft(chart,draft);return true}catch{return false}}
function canCreateDraftChart(draft:RecognitionDraft){try{createChartFromDraft(draft);return true}catch{return false}}
export function SongChartEditor({ recognitionDraft, onDraftConsumed, onSourceReference, onOpenSources, onPdfImport, projectPdf, initialWorkspaceMode = 'practice' }: { projectPdf?:File|null; onPdfImport?:(file:File|null)=>void; onOpenSources?:()=>void; initialWorkspaceMode?:'practice'|'edit'|'score'; recognitionDraft?: RecognitionDraft | null; onDraftConsumed?: () => void; onSourceReference?: (reference: SourceReferenceRequest) => void } = {}) {
  const { chart, setChart, commitChart, resetChart, canUndo, canRedo, undo, redo } = useChartHistory()
  const [workspaceMode,setWorkspaceMode]=useState(initialWorkspaceMode)
  const [focus,setFocus]=useState(()=>loadPracticeView(chart.id).focus??false)
  const [kitSamples,setKitSamples]=useState<KitSamples>({})
  const [documents,setDocuments]=useState<File[]>([])
  useEffect(()=>{if(projectPdf)setDocuments(files=>files.some(f=>f===projectPdf)?files:[...files.filter(f=>f.name!==projectPdf.name),projectPdf])},[projectPdf])
  const openChartSource=(reference:SourceReferenceRequest)=>{const file=documents.find(f=>f.name===reference.source);if(file&&file!==projectPdf)onPdfImport?.(file);onSourceReference?.(reference)}
  const [organization,setOrganization]=useState<ProjectOrganization|undefined>(undefined)
  const restartAfterTempo=useRef(false)
  const [sourceSelection,setSourceSelection]=useState<{bar:number;instrument:ChartInstrument;step:number;kind:'note'|'rest'}|undefined>(undefined)
  const [assessmentMarks,setAssessmentMarks]=useState<{bar:number;step:number;status:string}[]>([])
  const expectedKit=useRef<ExpectedKitHit[]>([]),stoppedAt=useRef(0)
  const [backingRevision,setBackingRevision]=useState(0)
  const [restoredTakes,setRestoredTakes]=useState<File[]>([])
  const [restoredAudio,setRestoredAudio]=useState<File|null>(null)
  const [backing,setBacking]=useState<AttachedBacking|null>(null)
  const [playhead,setPlayhead]=useState<ScorePosition|undefined>(undefined)
  const [zoom,setZoom]=useState(()=>loadPracticeView(chart.id).zoom)
  const [follow,setFollow]=useState(()=>loadPracticeView(chart.id).follow)
  const [seekPosition,setSeekPosition]=useState<ScorePosition>(()=>{const view=loadPracticeView(chart.id);return {bar:Math.min(view.bar,chart.bars.length-1),step:view.step}})
  const [workspaceMessage,setWorkspaceMessage]=useState('Practice workspace is saved automatically on this device.')
  const [visible, setVisible] = useState<readonly typeof CHART_INSTRUMENTS[number][]>(() => {
    const remembered=loadPracticeView(chart.id).instruments;if(remembered)return remembered
    try { const stored = JSON.parse(localStorage.getItem('drummaster-visible-chart-instruments') ?? 'null'); if (Array.isArray(stored)) return CHART_INSTRUMENTS.filter((name) => stored.includes(name)) } catch { /* Use all rows when preferences cannot be read. */ }
    return CHART_INSTRUMENTS
  })
  const changeVisible = (values: readonly typeof CHART_INSTRUMENTS[number][]) => { setVisible(values); try { localStorage.setItem('drummaster-visible-chart-instruments', JSON.stringify(values)) } catch { /* Visibility still works for this visit. */ } }
  const [confirmClear, setConfirmClear] = useState(false)
  const [cycles, setCycles] = useState(0)
  const [search, setSearch] = useState('')
  const [saved, setSaved] = useState(loadSongCharts)
  const [selectedSave, setSelectedSave] = useState('')
  const [storedBar, setSelectedBar] = useState(0)
  const selectedBar = Math.min(storedBar, chart.bars.length - 1)
  const [playing, setPlaying] = useState(false)
  const [countMode, setCountMode] = useState<StaffCountMode>(()=>loadPracticeView(chart.id).countMode)
  const [countBeat, setCountBeat] = useState<number | null>(null)
  const [active, setActive] = useState(-1)
  const [sounding, setSounding] = useState<string[]>([])
  const [activeBar, setActiveBar] = useState(0)
  const [loop, setLoop] = useState(()=>loadPracticeView(chart.id).loop)
  const [volume, setVolume] = useState(()=>loadPracticeView(chart.id).volume)
  const [message, setMessage] = useState('Click cells to cycle: rest  to  note  to  ghost  to  accent  to  rest. Each bar is 4/4 with sixteen slots.')
  const viewSong=useRef(chart.id)
  // oxlint-disable-next-line react/set-state-in-effect -- Restore this song's view from external device storage.
  useEffect(()=>{if(viewSong.current===chart.id)return;viewSong.current=chart.id;const view=loadPracticeView(chart.id);if(view.instruments)setVisible(view.instruments);setCountMode(view.countMode);setLoop(view.loop);setVolume(view.volume);setZoom(view.zoom);setFollow(view.follow);setFocus(view.focus??false);setSeekPosition({bar:Math.min(view.bar,chart.bars.length-1),step:Math.min(view.step,chartSlots(chart,Math.min(view.bar,chart.bars.length-1))-1)})},[chart])
  const checkpoint=useRef({chart,view:{instruments:visible,countMode,loop,volume,zoom,follow,focus,bar:seekPosition.bar,step:seekPosition.step}})
  useLayoutEffect(()=>{checkpoint.current={chart,view:{instruments:visible,countMode,loop,volume,zoom,follow,focus,bar:playing?activeBar:Math.min(seekPosition.bar,chart.bars.length-1),step:playing&&active>=0?active:Math.min(seekPosition.step,chartSlots(chart,Math.min(seekPosition.bar,chart.bars.length-1))-1)}}})
  useEffect(()=>{const timer=window.setTimeout(()=>{setWorkspaceMessage(savePracticeWorkspace(checkpoint.current.chart,checkpoint.current.view)?'Practice workspace saved on this device.':'Workspace could not be saved. Export chart JSON to keep your work.')},600);return()=>window.clearTimeout(timer)},[chart,countMode,loop,volume,zoom,follow,focus,seekPosition,playing,visible])
  useEffect(()=>()=>{savePracticeWorkspace(checkpoint.current.chart,checkpoint.current.view)},[])
  const generation = useRef(0)
  const owned = useRef<{ context: AudioContext; timer: number; frame: number; session: string | null; bars: number; cycleBars: number;completedCycles?:number } | null>(null)
  const config = useRef({ chart, loop, volume, countMode })
  useLayoutEffect(() => { config.current = { chart, loop, volume, countMode } }, [chart, loop, volume, countMode])
  const stop = (updateUI = true) => {
    generation.current += 1
    stoppedAt.current=performance.now()
    const resource = owned.current
    if (resource) {
      window.clearInterval(resource.timer); cancelAnimationFrame(resource.frame)
      if (resource.session) stopPracticeSession('song-practice', resource.session, { source: 'chart', completedBars: resource.bars, completedCycles: resource.completedCycles??Math.floor(resource.bars / resource.cycleBars) })
      void resource.context.close();window.speechSynthesis?.cancel();owned.current = null
    }
    if (updateUI) { setPlayhead(undefined);setPlaying(false); setCountBeat(null); setActive(-1); setSounding([]) }
  }
  useEffect(() => {
    const onHidden = () => { if (document.hidden) { stop(); setMessage('Chart stopped because this tab was hidden. Session saved.') } }
    document.addEventListener('visibilitychange', onHidden)
    return () => { document.removeEventListener('visibilitychange', onHidden); stop(false) }
  }, [])
  const start = async (position?:ScorePosition,arranged=false) => {
    const sourceChart=config.current.chart;let routed:ReturnType<typeof arrangementPlayback>|null=null;try{if(arranged)routed=arrangementPlayback(sourceChart)}catch(e){setMessage(e instanceof Error?e.message:'Invalid arrangement.');return}
    const chart=routed?.chart??sourceChart;const routeBar=(index:number)=>routed?.route[index]??index
    backing?.pausePreview();
    if(sourceChart.importProblems?.length){setMessage('Resolve the recovered source measures and mark them reviewed before playback.');return}if(!isSongChart(sourceChart)){setMessage('Resolve invalid chart timing or settings before playback.');return}
    stop();expectedKit.current=[];setAssessmentMarks([]);const token = generation.current
    setCycles(0); if ((chart.training ?? defaultTraining()).enabled) { setLoop(true); config.current.loop = true }
    setConfirmClear(false); setPlaying(true); setActiveBar(routeBar(position?.bar??chartSection(chart).start)); setMessage('Preparing chart audio...')
    let context: AudioContext | null = null
    try {
      context = new AudioContext(); await context.resume()
      if (token !== generation.current) { void context.close(); return }
      const audio = context; const play = await prepareKitPlayer(audio,chart.mix,kitSamples,chart.studio?.layeredKit);if(token!==generation.current){void audio.close();return}
      const resource = { context: audio, timer: 0, frame: 0, session: null as string | null, bars: 0, cycleBars: chartSection(chart).end - chartSection(chart).start + 1,completedCycles:0 }
      owned.current = resource
      const fractional=!routed?chart.studio?.fractional:undefined;const selectedSection=fractional?{start:fractional.startBar,end:fractional.endBar}:chartSection(chart); const section=position&& (position.bar<selectedSection.start||position.bar>selectedSection.end)?{start:position.bar,end:chart.bars.length-1}:selectedSection; const offsets=chartOffsets(chart); let first = fractional?offsets[fractional.startBar]+Math.floor(fractional.startStep):position ? offsets[position.bar]+Math.floor(position.step) : playbackStart(chart, section.start); let partialOffset=fractional?fractional.startStep%1:position?position.step%1:0; const limit = fractional?offsets[fractional.endBar]+fractional.endStep:offsets[section.end+1]
      resource.cycleBars=section.end-section.start+1
      let index = first; let next = audio.currentTime + (backing?.id===chart.id&&backing.settings.enabled ? .08 : .04); let end: number | null = null
      const training = chart.training ?? defaultTraining(); let scheduledCycles = 0
      let remainingCount = (chart.studio?.countIn??(chart.countIn ? 4 : 0))+(chart.studio?.preRoll??0); let countIndex = 0
      const spans:Array<{bar:number;step:number;start:number;end:number;finish:number}> = []
      const attached=backing?.id===chart.id&&backing.settings.enabled?backing:null
      const visuals: { index: number; time: number; boundary: boolean; count?: number;cycle?:number; sounding?: string[] }[] = []
      const schedule = () => {
        if (token !== generation.current) return
        if (end !== null && config.current.loop && (!training.enabled || scheduledCycles < training.repetitions)) { end = null; first = fractional?offsets[fractional.startBar]+Math.floor(fractional.startStep):playbackStart(chart,section.start); index = first;partialOffset=fractional?fractional.startStep%1:0 }
        while (end === null && next < audio.currentTime + (attached ? .2 : .04)) {
          let current = routed?{...config.current,chart:{...chart,bpm:config.current.chart.bpm*routed.base,mix:config.current.chart.mix}}:config.current
          if (remainingCount > 0) {
            const time = Math.max(next, audio.currentTime)
            const osc = audio.createOscillator(); const gain = audio.createGain()
            osc.type = 'sine'; osc.frequency.value = 980
            gain.gain.setValueAtTime(Math.max(0.0001, current.volume), time)
            gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045)
            osc.connect(gain); gain.connect(audio.destination); osc.start(time); osc.stop(time + 0.05)
            visuals.push({ index: -1, time, boundary: false, count: countIndex + 1 })
            countIndex += 1; remainingCount -= 1; next = time + (chart.studio?.pulse??4)/4*60 / current.chart.bpm
            continue
          }
          if (index >= limit) {
            scheduledCycles += 1;visuals.push({index:-1,time:next,boundary:false,cycle:scheduledCycles})
            if (!current.loop || (training.enabled && scheduledCycles >= training.repetitions)) { end = next; break }
            const bpm = Math.min(chartTempoRange(config.current.chart).max,ladderBpm(config.current.chart.bpm, training, scheduledCycles))
            if (bpm !== config.current.chart.bpm) { config.current.chart = { ...config.current.chart, bpm }; setChart((value) => ({ ...value, bpm })) }
            current = routed?{...config.current,chart:{...chart,bpm:config.current.chart.bpm*routed.base,mix:config.current.chart.mix}}:config.current
            first = fractional?offsets[fractional.startBar]+Math.floor(fractional.startStep):playbackStart(current.chart,chart.studio?.randomPassages?section.start+Math.floor(Math.random()*(section.end-section.start+1)):section.start); index = first;partialOffset=fractional?fractional.startStep%1:0
          }
          const time = next
          const intervalOffset=partialOffset;partialOffset=0
          const barIndex=chartBarAt(current.chart,index),bar=current.chart.bars[barIndex],slot=index-offsets[barIndex],intervalEnd=Math.min(slot+1,chartSlots(current.chart,barIndex),limit-offsets[barIndex])
          if(attached&&(index===first||slot===0))scheduleBackingSegment(audio,attached.buffer,routed?{...sourceChart,bpm:config.current.chart.bpm}:current.chart,routeBar(barIndex),slot+intervalOffset,time,attached.settings,fractional?Math.min(chartSlots(current.chart,barIndex),limit-offsets[barIndex]):undefined)
          for(const span of barTimeSpans(current.chart,barIndex,slot+intervalOffset,intervalEnd))spans.push({bar:barIndex,step:span.step,start:time+span.seconds,end:time+span.seconds+span.duration,finish:span.end})
          if(chart.studio?.click&&intervalOffset===0&&slot%(chart.studio.pulse??4)===0&&(!chart.studio.silentEvery||(barIndex+1)%chart.studio.silentEvery!==0)){const osc=audio.createOscillator(),gain=audio.createGain();osc.frequency.value=slot===0?1100:800;gain.gain.setValueAtTime(current.volume*.35,time);gain.gain.exponentialRampToValueAtTime(.0001,time+.025);osc.connect(gain);gain.connect(audio.destination);osc.start(time);osc.stop(time+.03)}
          for (const instrument of CHART_INSTRUMENTS) {
            for(const hit of chartScheduledHits(bar,instrument,slot,index===first||!!routed&&slot===0&&routed.route[barIndex-1]!==routeBar(barIndex)-1)){if(hit.offset<intervalOffset||slot+hit.offset>=intervalEnd-1e-8)continue;const onset=time+barSeconds(current.chart,barIndex,slot+intervalOffset,slot+hit.offset);if(onset<audio.currentTime-.035)continue;if(expectedKit.current.length<2048){const timeMs=performance.now()+(onset-audibleScoreTime(audio,performance.now()))*1000;expectedKit.current.push({instrument,timeMs,accent:hit.dynamic===3,grace:false,bar:routeBar(barIndex),step:slot+hit.offset,hand:'hand' in hit?hit.hand:undefined,group:`${routeBar(barIndex)}:${slot+hit.offset}`});for(let g=hit.grace??0;g>0;g--)expectedKit.current.push({instrument,timeMs:timeMs-g*35,accent:false,grace:true,bar:routeBar(barIndex),step:slot+hit.offset,hand:'hand' in hit?hit.hand:undefined,group:`${routeBar(barIndex)}:${slot+hit.offset}`})}const level=current.volume*(chart.studio?.fadeGuidance?Math.max(.15,1-scheduledCycles*.15):1)*mixLevel(current.chart.mix??defaultMix(),instrument);if(level<=0)continue;for(let grace=hit.grace??0;grace>0;grace--)play(instrument,Math.max(audio.currentTime,onset-grace*.035),true,level*.35);play(instrument,onset,hit.dynamic===1,level*('expression' in hit?hit.expression:1)*(hit.dynamic===3?1.35:.8),hit.articulation)}

          }
          for (const frame of chartPlaybackFrames(bar,slot,index===first,current.countMode,current.chart.mix,current.volume)) {
            if(frame.offset<intervalOffset||slot+frame.offset>=intervalEnd-1e-8)continue;visuals.push({index:offsets[barIndex]+frame.step,time:time+barSeconds(current.chart,barIndex,slot+intervalOffset,slot+frame.offset),boundary:false,sounding:frame.instruments})
          }
          visuals.sort((a,b)=>a.time-b.time)
          next = time + barSeconds(current.chart,barIndex,slot+intervalOffset,intervalEnd); index = Math.min(index+1,offsets[barIndex+1],limit)
          if (index === offsets[barIndex+1]) visuals.push({ index, time: next, boundary: true })
        }
      }
      const animate = () => {
        if (token !== generation.current) return
        const audible=audibleScoreTime(audio,performance.now())
        while(spans.length>1&&spans[0].end<=audible)spans.shift()
        const span=spans[0];if(span&&audible>=span.start&&audible<span.end)setPlayhead({bar:routeBar(span.bar),step:span.step+(audible-span.start)/(span.end-span.start)*(span.finish-span.step)})
        while (visuals.length && visuals[0].time <= audible) {
          const item = visuals.shift()!
          if(item.cycle!==undefined){resource.completedCycles=item.cycle;setCycles(item.cycle);continue}
          if (item.count !== undefined) { setCountBeat(item.count);if(chart.studio?.spoken&&'speechSynthesis' in window){const words={en:['one','two','three','four','five','six','seven','eight'],es:['uno','dos','tres','cuatro','cinco','seis','siete','ocho'],fr:['un','deux','trois','quatre','cinq','six','sept','huit']},speech=new SpeechSynthesisUtterance(words[chart.studio.language][(item.count-1)%8]);speech.lang=chart.studio.language;speech.rate=1.2;window.speechSynthesis.speak(speech)}continue }
          if (!resource.session) resource.session = startPracticeSession('song-practice', { source: 'chart', chartTitle: chart.title, bpm: config.current.chart.bpm, chartBars: chart.bars.length, sectionStart: section.start + 1, sectionEnd: section.end + 1 })
          setCountBeat(null)
          if (item.boundary) {
            resource.bars += 1
            setCycles(Math.floor(resource.bars / (section.end - section.start + 1)))
            void trackPracticeEvent('song-practice', 'score', { source: 'chart', completedBars: resource.bars, completedCycles: resource.completedCycles??Math.floor(resource.bars / resource.cycleBars), bpm: config.current.chart.bpm, measuredTiming: false }, resource.session)
          } else { const bar=chartBarAt(chart,item.index),step=item.index-chartOffsets(chart)[bar];setActiveBar(routeBar(bar));setActive(step);setSounding(item.sounding??[]);setSeekPosition({bar:routeBar(bar),step});if(chart.studio?.stickingPrompts&&'speechSynthesis' in window){const source=chart.bars[bar],hands=[...new Set(source.rhythmEvents?.filter(e=>e.kind==='note'&&Math.abs(e.step-step)<1e-7).map(e=>e.hand).filter(Boolean)??[])];if(hands.length){const reverse=chart.studio.hand==='reverse'||chart.studio.hand==='alternate'&&(resource.completedCycles??0)%2===1,words={en:{R:'right',L:'left'},es:{R:'derecha',L:'izquierda'},fr:{R:'droite',L:'gauche'}},text=hands.map(h=>words[chart.studio!.language][reverse?(h==='R'?'L':'R'):h as 'R'|'L']).join(' ');window.speechSynthesis.cancel();const speech=new SpeechSynthesisUtterance(text);speech.lang=chart.studio.language;speech.rate=1.5;window.speechSynthesis.speak(speech)}} }
        }
        if (end !== null && audible >= end) {
          if (config.current.loop && (!training.enabled || scheduledCycles < training.repetitions)) schedule()
          else { stop(); setMessage(training.enabled && scheduledCycles >= training.repetitions ? 'Repetition target completed. Session saved.' : 'Chart completed. Session saved.'); return }
        }
        resource.frame = requestAnimationFrame(animate)
      }
      schedule(); resource.timer = window.setInterval(schedule, 20); resource.frame = requestAnimationFrame(animate)
      setMessage((chart.countIn ?? 0) > 0 ? 'Count-in first, then the selected section. Keep counting through rests.' : 'Playing selected section. Tempo, volume, and note edits affect upcoming notes. Loop repeats the selected bars.')
    } catch {
      if (context && context.state !== 'closed') void context.close()
      if (token !== generation.current) return
      stop(); setMessage('Chart audio could not start. Check browser audio permissions and retry.')
    }
  }
  const selectSourcePoint=useEffectEvent((event:Event)=>{const p=(event as CustomEvent<{source:string;page:number;x:number;y:number}>).detail;if(!p||playing)return;const candidates=chart.bars.flatMap((bar,i)=>(bar.rhythmEvents??[]).filter(n=>n.sourceAnchor?.page===p.page&&(chart.review?.bars[i]?.source??chart.review?.source)===p.source).map(n=>({bar:i,event:n,distance:Math.hypot(n.sourceAnchor!.x-p.x,n.sourceAnchor!.y-p.y)}))).sort((a,b)=>a.distance-b.distance);const nearest=candidates[0];if(!nearest||nearest.distance>.08){setMessage('No linked note near this source position. Review a crop to establish note anchors first.');return}setSourceSelection({bar:nearest.bar,instrument:nearest.event.instrument,step:nearest.event.step,kind:nearest.event.kind});setSelectedBar(nearest.bar);setSeekPosition({bar:nearest.bar,step:nearest.event.step});setWorkspaceMode('score');setMessage('Linked source note located in the score editor.')})
  useEffect(()=>{const handler=(e:Event)=>selectSourcePoint(e);window.addEventListener('drummaster-source-point',handler);return()=>window.removeEventListener('drummaster-source-point',handler)},[])
  const restartAtTempo=useEffectEvent(()=>void start({bar:chartSection(chart).start,step:0}))
  useEffect(()=>{if(restartAfterTempo.current){restartAfterTempo.current=false;restartAtTempo()}},[chart.bpm])
  const persist = (update: boolean, keepIdentity=false) => {
    try {
      const entry: SongChart = { ...normalizeReview(chart), id: update ? selectedSave||chart.id : keepIdentity?chart.id:crypto.randomUUID(), title: chart.title.trim() }
      const next = update ? saved.map((item) => item.id === (selectedSave||chart.id) ? entry : item) : [...saved, entry]
      saveSongCharts(next); savePracticeWorkspace(entry,checkpoint.current.view); setSaved(next); resetChart(entry); setSelectedSave(entry.id); setMessage(update ? 'Selected chart updated.' : 'New chart saved on this device.')
    } catch { setMessage('Could not save. Enter a title and check browser storage.') }
  }
  const importFile = async (file: File) => {
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('Too large')
      const imported = parseSongChart(await file.text())
      stop(); resetChart(imported); setSelectedBar(0); setSelectedSave(''); setMessage('Chart imported into the editor. Save as new to retain it.')
    } catch { setMessage('Invalid chart JSON. Expected a DrumMaster AI Chart file, maximum 20 MB.') }
  }
  const detectedBars=recognitionDraft?.bars??(recognitionDraft?[recognitionDraft.bar]:[])
  const detectedMeter=detectedBars[0]?barMeter(detectedBars[0]):'4/4'
  const detectedCompatible=detectedBars.every(bar=>barMeter(bar)===detectedMeter)
  const shownBar = playing ? activeBar : Math.min(selectedBar, chart.bars.length - 1)
  const presentInstruments=useMemo(()=>CHART_INSTRUMENTS.filter(name=>chart.bars.some(bar=>notesFor(bar,name).some(Boolean)||bar.rhythmEvents?.some(event=>event.instrument===name&&event.kind==='note'))),[chart])
  const scoreInstruments=useMemo(()=>visible.filter(name=>presentInstruments.includes(name)),[visible,presentInstruments])
  const scorePosition=playing?{bar:activeBar,step:active}:{bar:Math.min(seekPosition.bar,chart.bars.length-1),step:Math.min(seekPosition.step,chartSlots(chart,Math.min(seekPosition.bar,chart.bars.length-1))-1)}
  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2"><button aria-pressed={workspaceMode==='practice'} onClick={()=>setWorkspaceMode('practice')} className="min-h-11 rounded border px-4 py-2">{scoreText(chart.studio?.language,'Practice score')}</button><button aria-pressed={workspaceMode==='edit'} onClick={()=>setWorkspaceMode('edit')} className="min-h-11 rounded border px-4 py-2">{scoreText(chart.studio?.language,'Edit and import')}</button><button aria-pressed={workspaceMode==='score'} onClick={()=>{stop();setWorkspaceMode('score')}} className="min-h-11 rounded border px-4 py-2">{scoreText(chart.studio?.language,'Score editor')}</button><span role="status" className="text-xs text-zinc-400">{workspaceMessage}</span></div>
<button disabled={playing||!chart.structure?.length&&!chart.navigation} className="min-h-11 rounded border px-3" onClick={()=>void start(undefined,true)}>Play compact arrangement</button>
<PerformanceHistoryPanel chart={chart} disabled={playing} onChart={setChart}/>
    <PracticeTools onAssessment={rows=>setAssessmentMarks(rows.flatMap(r=>[...r.missing.map(e=>({bar:Number(e.group.split(':')[0]),step:Number(e.group.split(':')[1]),status:'missed'})),...r.details.filter(d=>Math.abs(d.errorMs)>20).map(d=>({bar:Number(d.expected.group.split(':')[0]),step:Number(d.expected.group.split(':')[1]),status:d.errorMs<0?'early':'late'}))]))} chart={chart} playing={playing} loop={loop} volume={volume} backing={backing?.settings} expected={expectedKit} stoppedAt={stoppedAt} onPreset={p=>{setChart({...chart,bpm:p.bpm,section:p.section,countIn:p.countIn,mix:p.mix,training:p.training,studio:p.studio??chart.studio});setLoop(p.loop);setVolume(p.volume);setSeekPosition({bar:p.section?.start??0,step:0});if(p.backing){saveBackingSettings(p.backing);setRestoredAudio(backing?.file??restoredAudio);setBackingRevision(v=>v+1)}}} onAction={action=>{if(action==='stop'){stop();return}if(action==='restart'){void start({bar:chartSection(chart).start,step:0});return}if(action==='next'){stop();const sections=songSections(chart),next=sections.find(s=>s.start>seekPosition.bar)??sections[0];if(next){setChart({...chart,section:{start:next.start,end:next.end}});setSeekPosition({bar:next.start,step:0})}return}const next={...chart,bpm:chart.bpm+(action==='faster'?2:-2)};if(isSongChart(next)){if(playing){stop();restartAfterTempo.current=true}setChart(next)}}}/>
    <KitSamplesPanel chart={chart} samples={kitSamples} onSamples={setKitSamples} onChart={setChart} disabled={playing}/>
    <FractionalLoopPanel chart={chart} disabled={playing} onChart={setChart} onEnable={(bar,step)=>{setLoop(true);setSeekPosition({bar,step})}}/>
    <StudioSettingsPanel chart={chart} disabled={playing} onChart={setChart}/>
    <SourceDocuments files={documents} onFiles={setDocuments} onBind={file=>{const review=chart.review??newChartReview(chart);setChart({...chart,review:{...review,source:review.source||file.name,bars:review.bars.map((r,i)=>i===selectedBar?{...r,source:file.name,status:'Pending',signature:''}:r)}})}} onOpen={file=>onPdfImport?.(file)} disabled={playing}/>
    <ProjectOrganizationPanel value={organization} onChange={setOrganization}/>
    <SongProjectPanel project={{takes:backing?.takes??restoredTakes,kitSamples,documents,organization,chart,pdf:projectPdf??undefined,audio:backing?.file??restoredAudio??undefined,backing:backing?.settings,savedAt:0}} disabled={playing} onLoad={project=>{setRestoredTakes(project.takes??[]);setKitSamples(project.kitSamples??{});setDocuments(project.documents??[]);setOrganization(project.organization);stop();resetChart(project.chart);setSelectedBar(0);setSeekPosition({bar:0,step:project.chart.pickupOffset??0});setBacking(null);if(project.backing)saveBackingSettings(project.backing);setRestoredAudio(project.audio??null);onPdfImport?.(project.pdf??null);setBackingRevision(v=>v+1);setWorkspaceMode('practice')}}/>
    {workspaceMode==='score'&&recognitionDraft&&<PdfDraftScoreActions key={JSON.stringify(recognitionDraft)} chart={chart} draft={recognitionDraft} disabled={playing} onChart={entry=>{commitChart(entry);setSelectedBar(0);setSelectedSave('');setSeekPosition({bar:0,step:entry.pickupOffset??0})}} onConsumed={onDraftConsumed}/>}
    {workspaceMode==='score'&&<ScoreWorkspace sourceSelection={sourceSelection} kitSamples={kitSamples} chart={chart} playing={playing} index={selectedBar} onIndex={setSelectedBar} onChart={commitChart} onImport={entry=>{stop();resetChart(entry);setSelectedBar(0);setSelectedSave('');setSeekPosition({bar:0,step:entry.pickupOffset??0})}} onPdf={onPdfImport} onPractice={(start,end)=>{setChart(current=>({...current,section:{start,end}}));setSeekPosition({bar:start,step:start===0?chart.pickupOffset??0:0});setLoop(true);setWorkspaceMode('practice')}} onSave={()=>persist(!!selectedSave||saved.some(item=>item.id===chart.id),true)} onUndo={undo} onRedo={redo} canUndo={canUndo} canRedo={canRedo} onSource={openChartSource}/>}
    {workspaceMode==='practice'&&<><div hidden={focus} className="flex flex-wrap items-center gap-2"><label>Saved drum charts <select aria-label="Open saved drum chart" disabled={playing} value={selectedSave} onChange={event=>{const entry=saved.find(item=>item.id===event.target.value);if(entry){resetChart(structuredClone(entry));setSelectedSave(entry.id);setSelectedBar(0)}}} className="rounded bg-zinc-900 p-2"><option value="">Choose a saved song</option>{saved.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><button disabled={playing} onClick={()=>persist(!!selectedSave||saved.some(item=>item.id===chart.id),true)} className="min-h-11 rounded border px-3 py-2">{scoreText(chart.studio?.language,'Save score')}</button><button disabled={playing} onClick={()=>{commitChart(backInBlackPracticeExcerpt());setSelectedSave('');setSelectedBar(0);setMessage('Loaded four manually encoded source excerpt bars. Undo in Edit and import restores the previous chart. Save score to keep this excerpt.')}} className="min-h-11 rounded border px-3 py-2">Load Back in Black excerpt</button></div><div hidden={focus} className="space-y-3"><SongSetupGuide chart={chart} playing={playing} onImport={entry=>{resetChart(entry);setSelectedBar(0);setSeekPosition({bar:0,step:entry.pickupOffset??0});setSelectedSave('')}} onEdit={()=>setWorkspaceMode('edit')} onSources={onOpenSources} onReady={()=>setMessage('Select a passage, then Play score.')}/><SongSectionPractice key={'sections:'+chart.id} chart={chart} playing={playing} onChart={setChart} onRange={(start,end)=>{setChart(current=>({...current,section:{start,end}}));setSeekPosition({bar:start,step:start===0?chart.pickupOffset??0:0});setLoop(true)}}/><SongBackingTrack key={'backing:'+chart.id+':'+backingRevision} chart={chart} playing={playing} incomingTakes={restoredTakes} incomingFile={restoredAudio} onTrack={track=>{setBacking(track);setRestoredTakes(track?.takes??[]);setRestoredAudio(track?.file??null)}}/></div><ContinuousDrumScore assessmentMarks={assessmentMarks} cycles={cycles} focus={focus} onFocus={setFocus} playhead={playhead} tempoLocked={backing?.id===chart.id&&backing.settings.enabled} key={chart.id+':'+chart.bars.length} chart={chart} instruments={scoreInstruments} countMode={countMode} onCountMode={setCountMode} playing={playing} position={scorePosition} onPosition={position=>{setSeekPosition(position);setSelectedBar(position.bar)}} onPlay={()=>void start({...scorePosition,step:scorePosition.bar===0?Math.max(scorePosition.step,chart.pickupOffset??0):scorePosition.step})} onStop={()=>{setSeekPosition({...scorePosition,step:Math.max(0,scorePosition.step)});stop();setMessage('Score stopped. Session saved.')}} loop={loop} onLoop={()=>setLoop(value=>!value)} onRange={(start,end,enableLoop=true)=>{setChart(current=>({...current,section:{start,end}}));setSeekPosition({bar:start,step:start===0?chart.pickupOffset??0:0});if(enableLoop)setLoop(true)}} volume={volume} onVolume={setVolume} zoom={zoom} onZoom={setZoom} follow={follow} onFollow={setFollow} onTempo={bpm=>{const next={...chart,bpm};if(isSongChart(next))setChart(next);else setMessage('This base tempo would put a source tempo outside40–240 BPM.')}}/><div role="status" className="text-sm text-cyan-100">{countBeat!==null?'Count-in: '+countBeat+' / 4':playing?sounding.length?'Scheduled strokes: '+sounding.join(', '):'Rest — keep counting':message}</div><details hidden={focus}><summary className="cursor-pointer text-sm">Shown drum voices</summary><div className="flex flex-wrap gap-3">{presentInstruments.map(name=><label key={name}><input type="checkbox" checked={visible.includes(name)} onChange={event=>changeVisible(event.target.checked?CHART_INSTRUMENTS.filter(item=>item===name||visible.includes(item)):visible.filter(item=>item!==name))}/>{name}</label>)}</div></details><div hidden={focus}><ChartPracticeControls compactTraining chart={chart} setChart={setChart} playing={playing} cycles={cycles} instruments={scoreInstruments}/></div>{recognitionDraft&&<p role="alert">A reviewed draft is ready. Open Edit and import to create or append its chart.</p>}</>}
    <div hidden={workspaceMode!=='edit'} className="grid gap-3 lg:grid-cols-[2fr_1fr]">
    <GlassCard layout={false} className="min-w-0 space-y-3">
      <h3 className="text-lg font-semibold">Editable Drum Chart</h3>
      <MusicXmlImportPanel disabled={playing} onImport={(value) => { resetChart(value); setSelectedBar(0); setConfirmClear(false) }} />
      {recognitionDraft && <div role="alert" className="rounded border border-amber-200/50 bg-amber-950/25 p-3"><p>Experimental {detectedBars.length>1?`${detectedBars.length}-bar passage`:'draft'} from {recognitionDraft.source}, page {recognitionDraft.page}. Check its notes; detection is not guaranteed. Draft meter: {barMeter(recognitionDraft.bar)}. Select the matching chart meter before appending. Existing source references must match this PDF; use a separate chart for a different source.</p><div className="mt-2 flex gap-2"><button disabled={playing || !canAppendDraftChart(chart,recognitionDraft) || !detectedBars.length || !!chart.review?.source && chart.review.source !== recognitionDraft.source || !detectedCompatible || chart.meter!=='mixed'&&detectedMeter !== (chart.meter ?? '4/4') || chart.bars.length + detectedBars.length > 256} onClick={() => { commitChart(appendReviewedDraft(chart,recognitionDraft)); setSelectedBar(chart.bars.length); onDraftConsumed?.(); setMessage('Detected bars appended atomically. Existing bars remain intact; Undo can remove it. Save as new to retain the chart.') }} className="rounded bg-cyan-800 px-3 py-2 disabled:opacity-40">{detectedBars.length>1?'Add detected bars':'Add detected bar'}</button><button disabled={playing||!canCreateDraftChart(recognitionDraft)} onClick={()=>{try{commitChart(createChartFromDraft(recognitionDraft));setSelectedBar(0);setSelectedSave('');onDraftConsumed?.();setMessage('New chart created from the reviewed draft, including its verified pickup. Undo restores the previous editor chart. Save as new to retain it.')}catch(error){setMessage(error instanceof Error?error.message:'Draft could not create a chart.')}}} className="rounded border px-3 py-2">Create new chart from reviewed draft</button><button onClick={onDraftConsumed} className="rounded border border-white/25 px-3 py-2">Discard detected draft</button></div></div>}
      <div className="flex flex-wrap gap-2"><button disabled={playing || !canUndo} onClick={() => { undo(); setConfirmClear(false) }} className="rounded border border-white/25 px-3 py-2 disabled:opacity-40">Undo</button><button disabled={playing || !canRedo} onClick={() => { redo(); setConfirmClear(false) }} className="rounded border border-white/25 px-3 py-2 disabled:opacity-40">Redo</button><button disabled={playing} onClick={() => setConfirmClear(true)} className="rounded border border-amber-300/40 px-3 py-2 disabled:opacity-40">Clear current bar</button></div>
      {confirmClear && !playing && <div role="alert" className="rounded-lg border border-amber-300 bg-amber-950/50 p-3"><p>Clear notes in bar {shownBar + 1}? Other bars, labels, and saved charts stay unchanged.</p><div className="mt-2 flex gap-2"><button onClick={() => { setChart((current) => ({ ...current, bars: current.bars.map((bar, index) => index === shownBar ? blankMeterBar(barMeter(current.bars[shownBar])) : bar) })); setConfirmClear(false); setMessage('Bar cleared. Undo can restore its notes.') }} className="rounded bg-amber-700 px-3 py-2">Confirm clear bar</button><button onClick={() => setConfirmClear(false)} className="rounded border border-white/30 px-3 py-2">Cancel clear</button></div></div>}
      <p className="text-xs text-zinc-400">Undo/Redo retains the latest 50 chart edits during this visit. Disabled during playback. Saving, loading, or importing starts a new edit history; Undo does not change saved files or practice history.</p>
      <p className="text-xs text-zinc-400">Editable 4/4 grid with synchronized staff notation. Experimental PDF drafts require manual verification. Attach aligned audio in practice view to play a local backing track with this score.</p>
      <div className="grid gap-2 sm:grid-cols-2"><label className="text-sm">Style tag<input aria-label="Chart style" disabled={playing} maxLength={40} value={chart.style ?? ''} onChange={(event) => setChart((current) => ({ ...current, style: event.target.value }))} className="mt-1 w-full rounded border border-white/25 bg-zinc-900 p-2" placeholder="Rock, Funk..." /></label><label className="text-sm">Difficulty<select aria-label="Chart difficulty" disabled={playing} value={chart.difficulty ?? 'Beginner'} onChange={(event) => setChart((current) => ({ ...current, difficulty: event.target.value as SongChart['difficulty'] }))} className="mt-1 w-full rounded border border-white/25 bg-zinc-900 p-2">{['Beginner', 'Intermediate', 'Advanced', 'Expert'].map((value) => <option key={value}>{value}</option>)}</select></label></div>
      <button disabled={playing} onClick={() => { const copy = { ...structuredClone(chart), id: crypto.randomUUID(), title: (chart.title + ' copy').slice(0, 80) }; resetChart(copy); setSelectedSave(''); setSelectedBar(0); setMessage('Whole chart duplicated into editor. Save as new to retain it; original save is unchanged.') }} className="rounded border border-white/25 px-3 py-2 disabled:opacity-40">Duplicate whole chart</button>
      <label className="block text-sm">Chart title<input aria-label="Chart title" disabled={playing} maxLength={80} value={chart.title} onChange={(event) => setChart((current) => ({ ...current, title: event.target.value }))} className="mt-1 w-full rounded-lg border border-cyan-300/40 bg-zinc-800 p-2" /></label>
      <div className="flex flex-wrap gap-2">{chart.bars.map((_, index) => <button key={index} disabled={playing} aria-pressed={shownBar === index} onClick={() => { setSelectedBar(index); setConfirmClear(false) }} className={`rounded border px-3 py-2 ${shownBar === index ? 'border-amber-200 bg-amber-300/15' : 'border-white/20'}`}>Bar {index + 1}{chart.barLabels?.[index] ? `: ${chart.barLabels[index]}` : ''}</button>)}</div>
      <label className="block text-sm">Bar label<input aria-label="Bar label" disabled={playing} maxLength={40} value={chart.barLabels?.[selectedBar] ?? ''} onChange={(event) => setChart((current) => ({ ...current, barLabels: current.bars.map((_, index) => index === selectedBar ? event.target.value : current.barLabels?.[index] ?? '') }))} placeholder="Intro, Verse, Chorus..." className="mt-1 w-full rounded-lg border border-cyan-300/40 bg-zinc-800 p-2" /></label>
      <fieldset className="rounded border border-cyan-300/30 p-3"><legend className="px-1 text-sm font-semibold">Shown instruments</legend><div className="flex flex-wrap gap-3">{CHART_INSTRUMENTS.map((name) => <label key={name} className="text-sm"><input type="checkbox" checked={visible.includes(name)} onChange={(event) => changeVisible(event.target.checked ? CHART_INSTRUMENTS.filter((item) => item === name || visible.includes(item)) : visible.filter((item) => item !== name))} /> {name}</label>)}</div><div className="mt-2 flex gap-2"><button onClick={() => changeVisible(CHART_INSTRUMENTS)} className="rounded border border-white/25 px-3 py-2">Show all instruments</button><button onClick={() => changeVisible(['Hi-hat', 'Snare', 'Kick'])} className="rounded border border-white/25 px-3 py-2">Show basic kit</button></div><p className="mt-2 text-xs text-zinc-300">Visibility only: hidden notes still play and remain in saves. Use Mute to silence them. This device preference also filters the staff; hidden strokes may sound during visible rests.</p>{visible.length === 0 && <p className="text-sm text-amber-100">All instruments hidden. Show a row to edit notes.</p>}</fieldset>
      {chart.bars[shownBar].rhythmEvents&&<div className="rounded border border-emerald-300/40 p-3"><p>Reviewed timing is preserved. Edit notes, durations and ties in the duration editor; grid cells are read-only. Grid conversion removes reviewed durations, ties and event source points; Undo restores them.</p><button disabled={playing||chart.bars[shownBar].rhythmEvents!.some(e=>e.kind==='note'&&!Number.isInteger(e.step))} onClick={()=>{setChart(current=>({...current,bars:current.bars.map((bar,i)=>i===shownBar?withoutReviewedDurations(bar):bar)}));setMessage('This bar now uses grid editing. Reviewed durations and ties were removed; onsets remain. Undo restores the review.')}} className="rounded border p-2">Convert reviewed bar to grid editing</button>{chart.bars[shownBar].rhythmEvents!.some(e=>e.kind==='note'&&!Number.isInteger(e.step))&&<p>Fine onsets cannot be represented by this sixteenth grid. Use the duration editor to retain them.</p>}</div>}
      <ReviewedBarEditor onSourceReference={onSourceReference} key={JSON.stringify([shownBar,chart.bars,chart.review?.source,chart.review?.bars.map(reference=>[reference.page,reference.additionalPages,reference.crops])])} chart={chart} index={shownBar} disabled={playing} onApply={value=>{setChart(value);setMessage('Reviewed duration edits applied. Undo can restore the previous review.')}} />
      <ChartSourceReference chart={chart} setChart={setChart} index={shownBar} playing={playing} onNavigate={onSourceReference}/>
      <section aria-label="Cross-bar tie review" className="space-y-2 rounded border border-cyan-300/40 p-3"><strong>{shownBar>0?`Review ties from bar ${shownBar} to bar ${shownBar+1}`:'Select a later bar to review its incoming tie'}</strong><p className="text-xs">Compare the final note of the previous bar and first note of this bar against the source. Tying suppresses the new strike. Playback entering this bar directly sounds the continuation once. Editing the preceding bar can detach orphan ties; recheck the source.</p>{boundaryTieVoices(chart.bars,shownBar).map(instrument=><label key={instrument} className="block"><input aria-label={`Tie ${instrument} from previous bar`} type="checkbox" disabled={playing} checked={!!chart.bars[shownBar].rhythmEvents?.find(event=>event.instrument===instrument&&event.step===0)?.tieFromPrevious} onChange={event=>{try{setChart(setBoundaryTie(chart,shownBar,instrument,event.target.checked));setMessage('Boundary tie updated after your source review. Undo can restore it.')}catch(error){setMessage(error instanceof Error?error.message:'Tie review failed.')}}} /> I verified the {instrument} tie across this barline</label>)}{!boundaryTieVoices(chart.bars,shownBar).length&&<p>No adjacent reviewed note pair in this boundary. Both bars must have duration review.</p>}{shownBar>0&&chart.bars[shownBar-1].rhythmEvents&&<details><summary>Compare previous bar ending</summary><ChartStaffNotation bar={chart.bars[shownBar-1]} nextBar={chart.bars[shownBar]} barNumber={shownBar} activeStep={-1} instruments={CHART_INSTRUMENTS.filter(name=>chart.bars[shownBar-1].rhythmEvents?.some(event=>event.instrument===name))}/></details>}</section>
      <label className="block text-sm">Time signature<select aria-label="Chart time signature" disabled={playing} value={chart.meter ?? '4/4'} onChange={(event) => { try { const next = changeChartMeter(chart, event.target.value as '2/4' | '4/4'); setChart(next); setSelectedBar(0); setMessage('Meter converted without losing strokes. Bar count and section reset; verify the source.') } catch (error) { setMessage(error instanceof Error ? error.message : 'Meter conversion failed; chart unchanged.') } }} className="ml-2 rounded bg-zinc-900 p-2"><option>4/4</option><option>2/4</option>{!['4/4','2/4'].includes(chart.meter??'4/4')&&<option disabled>{chart.meter}</option>}</select></label><p className="text-xs text-amber-100">4/4 to 2/4 splits each bar into two; returning joins pairs. Reviewed durations crossing the split become tied fragments; joining retains those ties. PDF drafts must match the chart meter before appending. Select the source meter explicitly in PDF review.</p>
      <label>Bar meter<select aria-label="Selected bar meter" disabled={playing} value={barMeter(chart.bars[shownBar])} onChange={event=>{try{setChart(setBarMeter(chart,shownBar,event.target.value as import('./meterModel').ScoreMeter));setMessage('Bar meter updated; review the source and neighbouring ties.')}catch(error){setMessage(error instanceof Error?error.message:'Meter edit failed.')}}} className="rounded bg-zinc-900 p-2">{SCORE_METERS.map(meter=><option key={meter}>{meter}</option>)}</select></label>
      <ChartStaffNotation nextBar={chart.bars[shownBar+1]} countMode={countMode} onCountModeChange={setCountMode} instruments={visible} bar={chart.bars[shownBar]} barNumber={shownBar + 1} activeStep={playing && countBeat === null ? active : -1} />
      <div role="region" aria-label="Drum chart grid, scroll horizontally for later slots" tabIndex={0} className="overflow-x-auto rounded-lg border border-white/15 bg-black/25 p-2"><div className="min-w-[580px] space-y-3 p-1">
        <div style={{ gridTemplateColumns: `80px repeat(${barSlots(chart.bars[shownBar])}, minmax(0, 1fr))` }} className="grid gap-1 text-center text-xs text-zinc-300"><span>Count</span>{Array.from({ length: barSlots(chart.bars[shownBar]) }, (_, index) => <span key={index} data-testid={`grid-count-${index}`}>{staffCountLabel(index,countMode,barSlots(chart.bars[shownBar]))}</span>)}</div>
        {visible.map((instrument) => <div key={instrument} style={{ gridTemplateColumns: `80px repeat(${chartSlots(chart)}, minmax(0, 1fr))` }} className="grid gap-1"><span className="self-center text-sm text-cyan-100">{instrument}</span>{notesFor(chart.bars[shownBar], instrument).slice(0, barSlots(chart.bars[shownBar])).map((note, index) => <button key={index} aria-label={`${instrument} step ${index + 1}: ${chart.bars[shownBar].rhythmEvents?.some(event=>event.instrument===instrument&&event.step===index&&event.tieFromPrevious)?'tied continuation':['rest', 'ghost', 'note', 'accent'][note]}`} disabled={!!chart.bars[shownBar].rhythmEvents} onClick={() => setChart((current) => cycleChartNote(current, shownBar, instrument, index))} className={`flex h-12 items-center justify-center rounded border text-sm ${playing && sounding.includes(instrument) && (Math.floor(active)===index&&note>0||chart.bars[shownBar].rhythmEvents?.some(event=>event.instrument===instrument&&event.roll&&event.step===index&&active>=event.step&&active<event.step+event.duration)) ? 'ring-2 ring-amber-300' : ''} ${note === 3 ? 'border-amber-300 bg-amber-300/20 text-amber-100' : note ? 'border-cyan-300/40 bg-cyan-500/20 text-cyan-100' : 'border-white/15 bg-zinc-900 text-zinc-500'}`}>{note === 3 ? '>x' : note === 2 ? 'x' : note === 1 ? '(x)' : chart.bars[shownBar].rhythmEvents?.some(event=>event.instrument===instrument&&event.step===index&&event.tieFromPrevious)?'↝':'-'}</button>)}</div>)}
      </div></div>
      <div role="status" className="rounded-lg border border-cyan-300/30 bg-cyan-950/30 p-3 text-sm text-cyan-100">{countBeat !== null ? `Count-in: ${countBeat} / 4 - prepare to play` : playing && active >= 0 ? `Bar ${activeBar + 1}, count ${staffCountLabel(active,countMode,barSlots(chart.bars[activeBar])) ? `${active % 4 ? Math.floor(active / 4) + 1 : ''}${staffCountLabel(active, countMode)}` : '—'}: ${sounding.length ? 'Scheduled strokes: '+sounding.join(', ') : 'Rest - keep counting, no stroke'}` : 'Rest means no stroke on that instrument. Other instruments may still play.'}</div>
      <p className="text-xs text-zinc-400">- rest / x normal / (x) ghost / accented x / ↝ tied continuation. Each grid slot lasts one sixteenth note. Staff symbols and playback count labels follow the current Count labels selection. Empty slots are silent but still take time. The cursor follows selected count labels and actual note onsets; only sounding instrument cells are highlighted. Hidden instruments are listed in the playback status.</p>
      <div className="flex flex-wrap gap-2"><button disabled={playing || chart.bars.length >= 256} onClick={() => { setChart((current) => ({ ...current, bars: [...current.bars, blankMeterBar(barMeter(current.bars.at(-1)!))], barLabels: [...current.bars.map((_, index) => current.barLabels?.[index] ?? ''), ''], section: undefined, review: restructureReview(current,[...current.bars.map((_,index)=>[index]),[]]) })); setSelectedBar(chart.bars.length) }} className="rounded border border-white/20 px-3 py-2 disabled:opacity-40">Add blank bar</button><button disabled={playing || chart.bars.length >= 256} onClick={() => { const copy = structuredClone(chart.bars[selectedBar]); setChart((current) => ({ ...current, bars: [...current.bars, copy], barLabels: [...current.bars.map((_, index) => current.barLabels?.[index] ?? ''), current.barLabels?.[selectedBar] ?? ''], section: undefined, review: restructureReview(current,[...current.bars.map((_,index)=>[index]),[selectedBar]]) })); setSelectedBar(chart.bars.length) }} className="rounded border border-white/20 px-3 py-2 disabled:opacity-40">Duplicate bar</button><button disabled={playing || chart.bars.length === 1} onClick={() => { setChart((current) => ({ ...current, pickupOffset: undefined, bars: current.bars.filter((_, index) => index !== selectedBar), barLabels: current.bars.map((_, index) => current.barLabels?.[index] ?? '').filter((_, index) => index !== selectedBar), section: undefined, review: restructureReview(current,current.bars.flatMap((_,index)=>index===selectedBar?[]:[[index]])) })); setSelectedBar(0) }} className="rounded border border-white/20 px-3 py-2 disabled:opacity-40">Remove bar</button></div>
      <p role="status" className="text-sm text-cyan-200">{message}</p>
    </GlassCard>
    <GlassCard layout={false} className="min-w-0 space-y-3">
      <h3 className="font-semibold">Chart Controls</h3>
      <label className="block text-sm">Source-verified first-bar pickup<select aria-label="First-bar pickup timing" disabled={playing} value={chart.pickupOffset ?? 0} onChange={event=>{const next={...chart,pickupOffset:Number(event.target.value)||undefined};if(validPickup(next)){setChart(next);setMessage('Pickup timing updated from your source review. Loop uses the same offset.')}}} className="ml-2 rounded bg-zinc-900 p-2"><option value={0}>Full bar</option>{Array.from({length:chartSlots(chart)-1},(_,i)=>i+1).filter(offset=>validPickup({...chart,pickupOffset:offset})).map(offset=><option key={offset} value={offset}>I checked the source: skip {offset} silent sixteenth slots</option>)}</select></label>
      <p className="text-xs">Compare the first bar with the source before selecting pickup timing. Later sections retain full bars. Count-in stays separate. Turn pickup timing off before changing meter. A strike added in skipped silence restores full-bar playback until corrected.</p>{!validPickup(chart)&&<p role="alert">Pickup timing conflicts with an edited note. Full-bar timing applies on the next start or loop; turn pickup timing off before saving.</p>}
      <label className="block text-sm">Count-in<select aria-label="Chart count-in" disabled={playing} value={chart.countIn ?? 0} onChange={(event) => setChart((current) => ({ ...current, countIn: Number(event.target.value) }))} className="mt-1 w-full rounded border border-white/25 bg-zinc-900 p-2"><option value={0}>Off</option><option value={4}>{chart.meter === '2/4' ? '4 beats (two 2/4 bars)' : '1 bar (4 beats)'}</option><option value={8}>Legacy 2-bar selection (4-beat count-in)</option></select></label>
      <p className="text-xs text-zinc-300">Both enabled selections count 1 to 4 once. Older two-bar settings also use four preparation beats. It does not repeat on each loop. Stop cancels it. Count-in time is excluded from practice history.</p>
      <div className="grid grid-cols-2 gap-2">{(['start', 'end'] as const).map((edge) => <label key={edge} className="text-sm">{edge === 'start' ? 'Start bar' : 'End bar'}<select aria-label={edge === 'start' ? 'Start bar' : 'End bar'} disabled={playing} value={chartSection(chart)[edge]} onChange={(event) => { const value = Number(event.target.value); setChart((current) => { const section = chartSection(current); return { ...current, section: edge === 'start' ? { start: value, end: Math.max(value, section.end) } : { start: Math.min(value, section.start), end: value } } }) }} className="mt-1 w-full rounded border border-white/25 bg-zinc-900 p-2">{chart.bars.map((_, index) => <option key={index} value={index}>Bar {index + 1}</option>)}</select></label>)}</div>
      <button disabled={playing} onClick={() => setChart((current) => ({ ...current, section: undefined }))} className="rounded border border-white/25 px-3 py-2 disabled:opacity-40">Use full chart</button>
      <p className="text-xs text-zinc-300">Play bars {chartSection(chart).start + 1} to {chartSection(chart).end + 1}. Loop repeats this section. Adding, duplicating, or removing bars resets the range to the full chart.</p>
      <details aria-label="Scheduled stroke audit"><summary>Review scheduled strokes before playback</summary><p className="text-xs">Only these attacks are scheduled in the selected section. Count labels do not add drum sounds. Grace strokes sound shortly before the main note. Mute applies to both. Hidden rows still sound unless muted.</p><ul className="max-h-64 overflow-auto text-sm">{chartPlaybackAudit(chart).map((hit,index)=><li key={index}>Bar {hit.bar+1}, slot {hit.step+1}: {hit.instrument}{hit.grace?' + '+hit.grace+' grace stroke(s)':''}{hit.muted?' — muted':''}{!visible.includes(hit.instrument)?' — hidden row':''}</li>)}</ul></details>
      <ChartReviewChecklist chart={chart} disabled={playing} onSelectBar={setSelectedBar}/>
      <p aria-label="Selected section timing">Selected section: {chartTimingSummary(chart).beats} beats, {chartTimingSummary(chart).seconds.toFixed(2)} seconds at {chart.bpm} BPM per cycle; count-in {chartTimingSummary(chart).countInSeconds.toFixed(2)} seconds once. Starts at bar {chartTimingSummary(chart).startBar+1}, slot {chartTimingSummary(chart).startStep+1}. Tempo edits affect upcoming timing.</p>
      <details aria-label="Chart correction summary"><summary>Review chart corrections and source references</summary>{chartCorrectionSummary(chart).map(item=><p key={item.index}>Bar {item.index+1}: {item.review}; {item.durationMode} durations; source page {item.sourcePage??'not set'}, {item.sourceCrops} retained crop(s).</p>)}<p>Reviewed status applies only to the current bar signature. Check pending source interpretations before saving.</p></details>
      <label className="block text-sm">Tempo {chart.bpm} BPM<input aria-label="Chart BPM" disabled={playing&&backing?.id===chart.id&&backing.settings.enabled} type="range" min={40} max={240} value={chart.bpm} onChange={event=>{const value=Number(event.target.value),range=chartTempoRange(chart);if(value>=range.min&&value<=range.max)setChart(current=>({...current,bpm:value}));else setMessage('Base tempo exceeds the safe range for this tempo map.')}} className="mt-2 w-full accent-cyan-400" /></label>
      <label className="block text-sm">Volume {Math.round(volume * 100)}%<input aria-label="Chart volume" type="range" min={0} max={1} step={0.01} value={volume} onChange={(event) => setVolume(Number(event.target.value))} className="mt-2 w-full accent-cyan-400" /></label>
      <div className="flex flex-wrap gap-2"><button disabled={playing} onClick={() => void start()} className="rounded bg-cyan-700 px-3 py-2 disabled:opacity-40">{playing ? countBeat !== null ? 'Counting in' : 'Playing' : 'Play chart'}</button><button disabled={!playing} onClick={() => { stop(); setMessage('Chart stopped. Session saved.') }} className="rounded border border-white/30 px-3 py-2 disabled:opacity-40">Stop chart</button><button aria-pressed={loop} onClick={() => setLoop((current) => !current)} className="rounded border border-white/30 px-3 py-2">Loop {loop ? 'On' : 'Off'}</button></div>
      <ChartPracticeControls chart={chart} setChart={setChart} playing={playing} cycles={cycles} instruments={visible} />
      <label className="block text-sm">Search saved charts<input aria-label="Search saved charts" value={search} onChange={(event) => setSearch(event.target.value)} className="mt-1 w-full rounded border border-white/25 bg-zinc-900 p-2" placeholder="Title, style or difficulty" /></label>
      <label className="block text-sm">Saved charts<select aria-label="Saved charts" disabled={playing} value={selectedSave} onChange={(event) => setSelectedSave(event.target.value)} className="mt-1 w-full rounded-lg border border-white/20 bg-zinc-900 p-2"><option value="">Select chart</option>{saved.filter((item) => `${item.title} ${item.style ?? ''} ${item.difficulty ?? ''}`.toLowerCase().includes(search.toLowerCase()) || item.id === selectedSave).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      <div className="flex flex-wrap gap-2"><button disabled={playing} onClick={() => persist(false)} className="rounded border border-white/20 px-3 py-2 disabled:opacity-40">Save as new</button><button disabled={playing || !selectedSave} onClick={() => persist(true)} className="rounded border border-white/20 px-3 py-2 disabled:opacity-40">Update selected chart</button><button disabled={playing || !selectedSave} onClick={() => { const loaded = saved.find((item) => item.id === selectedSave); if (loaded) { resetChart(structuredClone(loaded)); setSelectedBar(0); setMessage('Saved chart loaded.') } }} className="rounded border border-white/20 px-3 py-2 disabled:opacity-40">Load chart</button><button disabled={playing || !selectedSave} onClick={() => { try { const next = saved.filter((item) => item.id !== selectedSave); saveSongCharts(next); setSaved(next); setSelectedSave(''); setMessage('Selected save deleted. Editor and practice history are unchanged.') } catch { setMessage('Could not delete saved chart.') } }} className="rounded border border-white/20 px-3 py-2 disabled:opacity-40">Delete saved chart</button></div>
      <button disabled={playing||chart.bars.some(bar=>!bar.rhythmEvents)} onClick={()=>{try{downloadText(exportReviewedMusicXml(chart.bars,chart.title,chart.bpm),'drummaster-reviewed.musicxml','application/xml')}catch(error){setMessage(error instanceof Error?error.message:'MusicXML export failed.')}}} className="rounded border p-2 disabled:opacity-40">Export reviewed chart MusicXML</button>
      <button onClick={() => { if (!isSongChart(chart)) { setMessage('Enter a valid chart title and settings before exporting.'); return } const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'DrumMaster AI Chart', schema: 1, chart: normalizeReview(chart) }, null, 2)], { type: 'application/json' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'drummaster-chart.json'; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000) }} className="rounded border border-white/20 px-3 py-2">Export chart JSON</button>
      <label className="block text-sm">Import chart JSON<input aria-label="Import chart JSON" disabled={playing} type="file" accept=".json,application/json" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void importFile(file) }} className="mt-2 block w-full text-xs file:mr-2 file:rounded file:border-0 file:bg-cyan-300 file:p-2 file:text-slate-950" /></label>
      <p className="text-xs text-zinc-400">Up to 256 bars. Structural edits stop while playing; note edits stay live. Chart saves are local and are not included in practice-history backups. Export chart JSON to back them up. Playback records practice time, not measured accuracy.</p>
    </GlassCard>
    </div>
  </div>
}
