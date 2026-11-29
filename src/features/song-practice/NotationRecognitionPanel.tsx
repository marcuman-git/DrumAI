import {enhanceScannedPage,evidenceConfidence} from './scannedPageEnhancement'
import {DrumProfileEditor} from './DrumProfileEditor'
import type {DrumNotationProfile} from './drumNotationProfiles'
import {SingleLineSnareReview} from './SingleLineSnareReview'
import {distinctCandidateSelection,competingHeadIssues} from './distinctCandidateSelection'
import {ChartStaffNotation} from './ChartStaffNotation'
import {regularOnsetMapping} from './regularOnsetMapping'
import {attachSourceAnchors,type SourceCrop} from './sourceTrace'
import { SourceCropComparison } from './SourceCropComparison'
import { inspectRhythmContext,unevenOnsetSpacing } from './rhythmContext'
import { withoutReviewedDurations } from './chartKit'
import { downloadText, sourceFingerprint, restoreSourceReview, sourceSessionSettings, describeSessionSettings } from './sourceReviewSession'
import type { RhythmEvent } from './rhythmTypes'
import { identityDraftIssues, identityStatus, setIdentityReview } from './cymbalIdentityReview'
import type { StaffCountMode } from './staffCountLabels'
import { reviewBarRegion } from './barRegionReview'
import { percussionClefHint } from './notationSymbols'
import { CandidateNavigator } from './CandidateNavigator'
import { alignedCandidates, selectedCandidates } from './candidateSelection'
import { ReviewedNotationPanel } from './ReviewedNotationPanel'
import { RhythmReview } from './RhythmReview'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { analyzeStaffs, candidatesToBar, findBarlineHints, findNoteCandidates } from './notationRecognition'
import type { NoteCandidate, RecognitionDraft, RecognitionImage, RecognitionProfile, RecognitionOptions, StaffCandidate } from './notationRecognition'
import { CHART_INSTRUMENTS, notesFor } from './songChartLogic'
import type { ChartBar } from './songChartLogic'
import type { NoteValueHint } from './noteValueHints'
import { DRUM_KEY_REFERENCE } from './drumKeyReference'
export function NotationRecognitionPanel({ pixels, width, height, source, page, onDraft, onInvalidateDraft, draftDestination, sourceCrop, recoverySession, onSessionChange }: { pixels: Uint8ClampedArray; width: number; height: number; source: string; page: number; onDraft?: (draft: RecognitionDraft) => void; onInvalidateDraft?:()=>void;draftDestination?:'editor'|'passage';sourceCrop?:SourceCrop;recoverySession?:string|null;onSessionChange?:(text:string|null)=>void }) {
  const [enhancements,setEnhancements]=useState(false)
  const [publisher,setPublisher]=useState<DrumNotationProfile|undefined>(undefined)
  const [sessionRevision,setSessionRevision]=useState(0)
  const notifyInvalidation=useEffectEvent(()=>onInvalidateDraft?.())
  const [stagedSession,setStagedSession]=useState<string|null>(null)
  const [pendingRestore,setPendingRestore]=useState<{text:string;phase:'scan'|'restore'}|null>(null)
  const [corrections,setCorrections]=useState<string[]>([])
  function recordCorrection(value:string){setCorrections(values=>[...values,value].slice(-50))}
  const [legend,setLegend]=useState('')
  const [restoredEvents,setRestoredEvents]=useState<RhythmEvent[]>([])
  const [comparisonEvents,setComparisonEvents]=useState<RhythmEvent[]>([])
  const reviewEvents=useRef<RhythmEvent[]>([])
  const [restoreCount,setRestoreCount]=useState(0)
  const sourceKey=useMemo(()=>sourceFingerprint(pixels,width,height,source,page),[pixels,width,height,source,page])
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const analysisCache = useRef<{ pixels: Uint8ClampedArray; width: number; height: number; enhancements?:boolean;threshold: number; angle: string; result: RecognitionImage } | null>(null)
  const [denseHeads,setDenseHeads]=useState(false)
  const [cleanHeads, setCleanHeads] = useState(true)
  const [sourceCalibration, setSourceCalibration] = useState(false)
  const [kickOffset, setKickOffset] = useState(4.5)
  const [snareOffset, setSnareOffset] = useState(1.5)
  const [floorCalibration, setFloorCalibration] = useState(false)
  const [floorOne, setFloorOne] = useState(2.5)
  const [floorTwo, setFloorTwo] = useState(3)
  const [headScale, setHeadScale] = useState(1)
  const [headTolerance, setHeadTolerance] = useState(2)
  const [excludeClef, setExcludeClef] = useState(true)
  const [focusedId, setFocusedId] = useState<number | null>(null)
  const [showNumbers, setShowNumbers] = useState(true)
  const [elapsed, setElapsed] = useState<number | null>(null)
  const [reused, setReused] = useState(false)
  const [image, setImage] = useState<RecognitionImage | null>(null)
  const [staff, setStaff] = useState<StaffCandidate | null>(null)
  const [staffIndex, setStaffIndex] = useState(0)
  const [notes, setNotes] = useState<NoteCandidate[]>([])
  const [valueHints, setValueHints] = useState<Record<number, NoteValueHint>>({})
  const [manualStaff, setManualStaff] = useState(false)
  const [scanCount, setScanCount] = useState(0)
  const [profile, setProfile] = useState<RecognitionProfile>('generic')
  const [accepted, setAccepted] = useState<number[]>([])
  const [threshold, setThreshold] = useState(160)
  const [angle, setAngle] = useState('')
  const [first, setFirst] = useState(10)
  const [last, setLast] = useState(95)
  const [singleBarVerified, setSingleBarVerified] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [meter, setMeter] = useState<'2/4' | '4/4'>('4/4')
  const [guideMode, setGuideMode] = useState<StaffCountMode>('eighth')
  const slots = meter === '2/4' ? 8 : 16
  const lastGuideStep = slots - (guideMode === 'quarter' ? 4 : guideMode === 'eighth' ? 2 : 1)
  const [draftOnsets,setDraftOnsets]=useState<Record<number,number>>({})
  const [draft, setDraft] = useState<ChartBar | null>(null)
  const [message, setMessage] = useState('Experimental: select exactly one bar. Instrument suggestions need checking; select the source meter and verify its evenly spaced slot guides.')
  const scanKey=JSON.stringify([threshold,angle,staff,profile,excludeClef,cleanHeads,sourceCalibration,kickOffset,snareOffset,floorCalibration,floorOne,floorTwo,headScale,headTolerance,first,last,meter,guideMode,...(enhancements?[denseHeads,publisher??null,true]:publisher?[denseHeads,publisher]:denseHeads?[true]:[])])
  const notifySession=useEffectEvent(()=>onSessionChange?.(image&&staff&&notes.length?JSON.stringify({version:1,sourceKey,scanKey,legend,corrections,notes,accepted,hints:valueHints,events:reviewEvents.current}):null))
  useEffect(()=>{notifyInvalidation()},[draft,confirmed,scanKey,notes,accepted,valueHints,legend])
  useEffect(()=>{notifySession()},[scanKey,notes,accepted,valueHints,legend,corrections,sessionRevision])
  useEffect(()=>{if(recoverySession)setStagedSession(recoverySession)},[recoverySession])
  const checkedNotes = selectedCandidates(notes, accepted)
  const identityIssues = [...identityDraftIssues(checkedNotes),...competingHeadIssues(checkedNotes)]
  const alignedNotes = alignedCandidates(checkedNotes, width * first / 100, width * last / 100, slots, lastGuideStep)
  const clefHint = useMemo(() => image && staff ? percussionClefHint(image, staff) : null, [image, staff])
  const region = useMemo(() => image && staff ? reviewBarRegion(image, staff, notes, width * first / 100, width * last / 100) : null, [image, staff, notes, width, first, last])
  const internalLines = region?.probableBoundaries ?? []
  const multipleStaffs = (image?.staffs.length ?? 0) > 1
  const multiBar = internalLines.length >= 1 || multipleStaffs
  const regionBlocked = multiBar && !singleBarVerified
  const regularMapping=regularOnsetMapping(checkedNotes,staff?.gap??0,slots,guideMode)
  const buildReasons = [...identityIssues, regionBlocked ? 'Resolve the region warning or confirm it is a false hint.' : '', !accepted.length ? 'Check at least one candidate.' : '', last <= first ? `Slot ${slots} center must be after Slot 1 center.` : '', checkedNotes.length !== alignedNotes.length ? `${checkedNotes.length-alignedNotes.length} checked heads cannot align. Fit onset guides or use regular/manual onset mapping; no checked head will be silently dropped.` : ''].filter(Boolean)
  const barlineCount = useMemo(() => image && staff ? findBarlineHints(image, staff).length : 0, [image, staff])
  useEffect(() => {
    setSingleBarVerified(false)
    setStagedSession(null);setPendingRestore(null);setCorrections([]);setRestoredEvents([]);reviewEvents.current=[];setComparisonEvents([]);setLegend('')
    setFocusedId(null)
    analysisCache.current = null
    setCorrections([]);setImage(null); setStaff(null); setStaffIndex(0); setNotes([]); setAccepted([]); setDraft(null); setConfirmed(false); setElapsed(null); setReused(false)
    setMessage('New crop ready. Detect candidates and check them before building a draft.')
    setValueHints({}); setManualStaff(false); setScanCount(0)
    if (canvas.current) { canvas.current.width = width; canvas.current.height = height }
  }, [pixels, width, height, source, page])
  function draw(result: RecognitionImage, selected: StaffCandidate | null, candidates: NoteCandidate[], hints: Record<number, NoteValueHint> = {}) {
    const target = canvas.current; if (!target) return
    target.width = width; target.height = height
    const ctx = target.getContext('2d'); if (!ctx) return
    const raster = ctx.createImageData(width, height); raster.data.set(pixels); ctx.putImageData(raster, 0, 0)
    const slope = Math.tan(result.angle * Math.PI / 180)
    if (selected) { ctx.strokeStyle = '#0891b2'; ctx.lineWidth = 1; for (let line = 0; line < 5; line++) { ctx.beginPath(); const y = selected.top + line * selected.gap; ctx.moveTo(0, y - slope * width / 2); ctx.lineTo(width, y + slope * width / 2); ctx.stroke() } }
    for (const note of candidates) {
      const hint = hints[note.id]
      if (hint) { ctx.strokeStyle = '#0891b2'; ctx.setLineDash?.([3, 3]); ctx.strokeRect(hint.left, hint.top + slope * (note.x - width / 2), hint.width, hint.height); ctx.setLineDash?.([]) }
      ctx.strokeStyle = '#d97706'; const y = note.y + slope * (note.x - width / 2); ctx.strokeRect(note.x - 6, y - 5, 12, 10)
    }
  }
  function chooseStaff(result: RecognitionImage, selected: StaffCandidate, omitClef = excludeClef, calibration: RecognitionOptions = { publisher,cleanHeads, denseHeads, headScale, tolerance: profile === 'generic' && !floorCalibration && !sourceCalibration && !denseHeads ? 0 : headTolerance, ...(sourceCalibration ? { kick: kickOffset, snare: snareOffset } : {}), ...(floorCalibration ? { floorTom1: floorOne, floorTom2: floorTwo } : {}) }) {
    setSingleBarVerified(false)
    setRestoredEvents([]);reviewEvents.current=[];setComparisonEvents([])
    const clef = omitClef ? percussionClefHint(result, selected) : null
    const candidates = findNoteCandidates(result, selected, profile, calibration).filter((note) => !clef || note.x < clef.left || note.x > clef.right)
    const hints = inspectRhythmContext(result,selected,candidates)
    setFocusedId(null); setValueHints(hints); setStaff(selected); setNotes(candidates); setAccepted([]); setDraft(null); setConfirmed(false); draw(result, selected, candidates, hints)
  }
  function scan(force = false) {
    const started = performance.now()
    try {
      const cached = analysisCache.current
      const useCache = !force && !!cached && cached.pixels === pixels && cached.width === width && cached.height === height && cached.threshold === threshold && cached.angle === angle&&!!cached.enhancements===enhancements
      const result = useCache ? cached.result : analyzeStaffs(enhancements?enhanceScannedPage(pixels,width,height):pixels, width, height, threshold, angle === '' ? null : Number(angle))
      analysisCache.current = { pixels, width, height, threshold, angle, enhancements, result }
      const selectedIndex = Math.max(0, Math.min(staffIndex, result.staffs.length - 1))
      setReused(useCache); setImage(result); setStaffIndex(selectedIndex)
      const selected = manualStaff && staff ? staff : result.staffs[selectedIndex]
      if (selected) { chooseStaff(result, selected); setMessage(`Candidates refreshed${force ? ' with fresh pixel analysis' : ''}${manualStaff ? ' using your manual staff' : ''}. ${result.staffs.length} possible staff(s), skew ${result.angle.toFixed(1)} degrees. Check overlays; false detections are possible.`) }
      else { setStaff(null); setNotes([]); setAccepted([]); setDraft(null); draw(result, null, []); setMessage('No reliable five-line staff found. Enter manual staff top and spacing, then rescan candidates, or use a clearer crop.') }
      setElapsed(performance.now() - started)
      setScanCount((count) => count + 1)
    } catch { setElapsed(null); setMessage('This crop could not be analyzed. Select a smaller, clearer notation region.') }
  }
  function rescanManual() {
    if (!image) return
    const started = performance.now()
    setManualStaff(true); chooseStaff(image, staff ?? { top: Math.round(height / 3), gap: 10 })
    setScanCount((count) => count + 1); setReused(true); setElapsed(performance.now() - started)
    setMessage('Candidates refreshed using manual staff geometry. Check every candidate.')
  }
  function sessionDescription(text:string){try{return describeSessionSettings(sourceSessionSettings(text,sourceKey))}catch(error){return error instanceof Error?error.message:'Session unavailable.'}}
  function applyReviewSession(text:string){
   const saved=restoreSourceReview(text,sourceKey,scanKey,notes,slots)
   setCorrections(saved.corrections??[]);setLegend(saved.legend);setNotes(saved.notes);setAccepted(saved.accepted);setValueHints(current=>({...current,...Object.fromEntries(Object.entries(saved.hints).map(([id,hint])=>[id,{...current[Number(id)],value:hint.value,manualReviewed:hint.manualReviewed}]))}));setRestoredEvents(saved.events);setRestoreCount(value=>value+1);setDraft(null);setConfirmed(false);setSingleBarVerified(false);setStagedSession(null);setMessage('Review restored. Recheck cymbal identities and source confirmation before creating a draft.')
  }
  function applySavedScan(text:string){try{
   const saved=sourceSessionSettings(text,sourceKey)
   if(saved.staff.top>=height)throw new Error('Saved staff top is outside this crop.')
   setEnhancements(saved.enhancements??false);setPublisher(saved.publisher);setThreshold(saved.threshold);setAngle(saved.angle);setStaff(saved.staff);setManualStaff(true);setProfile(saved.profile);setExcludeClef(saved.excludeClef);setCleanHeads(saved.cleanHeads);setDenseHeads(saved.denseHeads??false);setSourceCalibration(saved.sourceCalibration);setKickOffset(saved.kickOffset);setSnareOffset(saved.snareOffset);setFloorCalibration(saved.floorCalibration);setFloorOne(saved.floorOne);setFloorTwo(saved.floorTwo);setHeadScale(saved.headScale);setHeadTolerance(saved.headTolerance);setFirst(saved.first);setLast(saved.last);setMeter(saved.meter);setGuideMode(saved.guideMode);setDraft(null);setConfirmed(false);setSingleBarVerified(false);setPendingRestore({text,phase:'scan'})
  }catch(error){setMessage(error instanceof Error?error.message:'Saved settings could not be applied.')}}
  const processSessionRestore=useEffectEvent(()=>{
   if(!pendingRestore)return
   if(pendingRestore.phase==='scan'){scan(true);setPendingRestore({...pendingRestore,phase:'restore'})}
   else{try{applyReviewSession(pendingRestore.text)}catch(error){setMessage(error instanceof Error?error.message:'Review restore failed.')}setPendingRestore(null)}
  })
  useEffect(()=>{if(pendingRestore)processSessionRestore()},[pendingRestore])
  return <section className="space-y-3 rounded-lg border border-amber-200/40 bg-amber-950/15 p-3" aria-label="Experimental notation recognition"><SingleLineSnareReview pixels={pixels} width={width} height={height} source={source} page={page} sourceCrop={sourceCrop} onDraft={onDraft}/>
    <h4 className="font-semibold">Experimental Region-to-Chart Prototype</h4>
    <label className="block">Source legend reference notes<textarea aria-label="Source legend reference notes" maxLength={4000} value={legend} onChange={event=>{setLegend(event.target.value);setNotes(values=>values.map(note=>({...note,identityReview:undefined})));setConfirmed(false);setDraft(null)}} className="block w-full rounded bg-zinc-900 p-2" placeholder="Record the publisher, legend page and cymbal meanings you verified." /></label>
    <p>Checked review summary: {checkedNotes.length} candidates; {checkedNotes.filter(note=>identityStatus(note)==='verified').length} verified identities; {identityIssues.length} identity issues; {checkedNotes.filter(note=>valueHints[note.id]?.manualReviewed).length} manually reviewed durations. Legend notes are a reference, not automatic verification.</p>
    <button disabled={!image||!notes.length} onClick={()=>downloadText(JSON.stringify({version:1,sourceKey,scanKey,legend,corrections,notes,accepted,hints:valueHints,events:reviewEvents.current}), 'source-review.json')} className="rounded border p-2">Save source review session</button>
    <label>Restore source review session<input aria-label="Restore source review session" type="file" accept=".json" onChange={async event=>{const input=event.currentTarget;const file=input.files?.[0];if(!file)return;try{if(file.size>1000000)throw new Error('Review session is too large.');setStagedSession(await file.text());setMessage('Session loaded for inspection. Restore with current settings or apply its saved scan settings first.')}catch(error){setMessage(error instanceof Error?error.message:'Review file could not be read.')}input.value=''}} /></label>
    {stagedSession&&<section aria-label="Saved review session requirements" className="space-y-2 rounded border border-cyan-300/40 p-3"><p>{sessionDescription(stagedSession)}</p><button disabled={!!pendingRestore||!image||!notes.length} onClick={()=>{try{applyReviewSession(stagedSession)}catch(error){setMessage(error instanceof Error?error.message:'Review restore failed.')}}} className="rounded border p-2">Restore with current scan</button><button disabled={!!pendingRestore} onClick={()=>applySavedScan(stagedSession)} className="rounded border p-2">Apply saved settings, rescan and restore</button><button onClick={()=>{setStagedSession(null);setPendingRestore(null)}} className="rounded border p-2">Dismiss saved session</button><p className="text-xs">The original crop must match. Saved settings change this source review only. Rescanning must reproduce candidate geometry before edits restore; identity and source confirmations remain cleared.</p></section>}

    <label><input type="checkbox" aria-label="Enhance scanned notation" checked={enhancements} onChange={e=>{setEnhancements(e.target.checked);setNotes([]);setDraft(null);setConfirmed(false)}}/>Enhance faint scans and uneven page backgrounds</label><details><summary>Symbol evidence and focused review order</summary><p>Evidence tiers prioritize review; they are not calibrated probabilities. Confirmed identities and durations still require source review.</p>{evidenceConfidence(notes).map(e=><button key={e.id} onClick={()=>setFocusedId(e.id)}>Candidate {e.id+1}: {e.tier}</button>)}</details><DrumProfileEditor onProfile={p=>{setPublisher(p);setNotes([]);setDraft(null);setConfirmed(false)}}/>
    <label className="block text-sm">Instrument-position profile<select aria-label="Recognition instrument profile" value={profile} onChange={(event) => { setProfile(event.target.value as RecognitionProfile); setNotes([]); setValueHints({}); setAccepted([]); setDraft(null); setConfirmed(false); setMessage('Profile changed. Detect again; existing chart notes are unchanged.') }} className="mt-1 block w-full rounded border border-white/25 bg-zinc-900 p-2"><option value="generic">Generic positions (verify mapping)</option><option value="master-key">Supplied Master Drum Key</option><option value="guide-kit">Supplied beginner notation guides</option></select></label>
    <p className="text-xs text-amber-100">Use Master Drum Key only when the source follows that legend. It suggests tom, bass and pedal-hi-hat rows, not guaranteed identities. China, Splash and Ride bell can be mapped manually; symbol identities still require source-legend verification.</p>
    <p className="text-sm text-amber-100">Include space above and below the staff in your crop. Generic-profile crosses start with a Hi-hat suggestion; the Master Drum Key profile suggests cymbal and pedal voices by position. Verify every instrument against your chart legend. Clefs are structural symbols, not strokes; exclude them from accepted candidates.</p>
    <label className="block text-sm">Onset guide spacing<select aria-label="PDF onset guide spacing" value={guideMode} onChange={(event) => { setGuideMode(event.target.value as StaffCountMode); setDraft(null); setConfirmed(false); setSingleBarVerified(false) }} className="ml-2 rounded bg-zinc-900 p-2"><option value="eighth">Eighth: 1 & 2 &</option><option value="sixteenth">Sixteenth: 1 e & a</option><option value="quarter">Quarter: 1 2 3 4</option></select></label><p className="text-xs text-amber-100">Place the first/last guides on the first/last onset centers for this spacing. Eighth guides end at slot {slots - 1}, sixteenth guides at slot {slots}. All strokes still use the full sixteenth grid; verify uneven engraved spacing manually.</p>
    <label className="block text-sm"><input aria-label="Dense passage head scan" type="checkbox" checked={denseHeads} onChange={event=>{setDenseHeads(event.target.checked);setNotes([]);setAccepted([]);setDraft(null);setConfirmed(false)}}/>Dense passage head scan</label><p className="text-xs">Use for closely spaced filled heads. Neighbouring heads are retained while weak accents and close shoulders are reduced. Extra candidates remain possible; compare every head before checking it. Detect again after changes. This scan choice is retained in source-review recovery.</p>
    <label className="block text-sm">PDF source meter<select aria-label="PDF source meter" value={meter} onChange={(event) => { setMeter(event.target.value as '2/4' | '4/4'); setDraft(null); setConfirmed(false); setSingleBarVerified(false); setMessage('Source meter changed. Review onset guides and durations again; chart notes are unchanged.') }} className="ml-2 rounded border border-white/25 bg-zinc-900 p-2"><option>4/4</option><option>2/4</option></select></label><p className="text-xs text-amber-100">Source meter is manual, not detected. Guides span {slots} sixteenth slots. Preview defaults to eighth counting without dropping strokes.</p>
    <p className="text-sm text-amber-100">Candidates can be wrong. Each review panel handles one 2/4 or 4/4 bar. Grid previews assume evenly spaced timing slots and silent empty cells. Use duration-aware review for uneven engraving, dotted values and adjacent ties. Tuplets, flams, drags, repeats and expressive markings are not automatically interpreted.</p>
    <div className="grid gap-2 sm:grid-cols-2"><label className="text-sm">Ink threshold {threshold}<input aria-label="Recognition threshold" type="range" min={40} max={230} value={threshold} onChange={(event) => { setThreshold(Number(event.target.value)); setImage(null); setNotes([]); setAccepted([]); setConfirmed(false); setDraft(null) }} className="block w-full" /></label><label className="text-sm">Skew angle (blank = auto)<input aria-label="Recognition skew" type="number" min={-5} max={5} step={0.5} value={angle} onChange={(event) => { if (event.target.value === '' || (Number(event.target.value) >= -5 && Number(event.target.value) <= 5)) { setAngle(event.target.value); setImage(null); setNotes([]); setAccepted([]); setConfirmed(false); setDraft(null) } }} className="block w-full rounded border border-white/25 bg-zinc-900 p-2" /></label></div>
    <fieldset className="space-y-2 rounded border border-cyan-300/30 p-3"><legend className="text-sm font-semibold">Floor-tom calibration</legend>
      <label className="block text-sm"><input type="checkbox" checked={floorCalibration} onChange={(event) => { setFloorCalibration(event.target.checked); setNotes([]); setAccepted([]); setDraft(null); setConfirmed(false); setMessage('Calibration changed. Detect again with the source staff positions.') }} /> Use calibrated floor-tom positions</label>
      <div className="grid gap-2 sm:grid-cols-2">{([1, 2] as const).map((number) => <label key={number} className="text-sm">Floor tom {number} staff offset<input aria-label={`Floor tom ${number} staff offset`} type="number" min={-1} max={6} step={0.5} value={number === 1 ? floorOne : floorTwo} onChange={(event) => { const value = Number(event.target.value); if (value >= -1 && value <= 6) { if (number === 1) setFloorOne(value); else setFloorTwo(value); setNotes([]); setAccepted([]); setDraft(null); setConfirmed(false) } }} className="ml-2 w-20 rounded bg-zinc-900 p-2" /></label>)}</div>
      <label className="block text-sm">Head-position tolerance {headTolerance} px<input aria-label="Head-position tolerance" type="range" min={0} max={4} value={headTolerance} onChange={(event) => { setHeadTolerance(Number(event.target.value)); setNotes([]); setAccepted([]); setDraft(null); setConfirmed(false) }} className="block w-full" /></label>
      <label className="block text-sm"><input type="checkbox" checked={cleanHeads} onChange={(event) => { setCleanHeads(event.target.checked); setNotes([]); setAccepted([]); setDraft(null); setConfirmed(false) }} /> Reduce beam/stem candidates</label>
      <p className="text-xs text-amber-100">Uses head compactness and suppresses wide beam rows. It can remove a real crowded head; disable to compare and rescan.</p>
      <button onClick={()=>{recordCorrection('Dense-head template selected (70%); recheck source');setHeadScale(0.7);setNotes([]);setAccepted([]);setDraft(null);setConfirmed(false)}} className="rounded border p-2">Use dense-head template (70%)</button><p className="text-xs">Smaller templates also reduce horizontal suppression to retain close heads. Compare single-head shoulders and source beams; shape strength is not recognition confidence.</p>
      <label className="block text-sm">Notehead size {Math.round(headScale * 100)}%<input aria-label="Notehead size" type="range" min={60} max={140} step={5} value={Math.round(headScale * 100)} onChange={(event) => { setHeadScale(Number(event.target.value) / 100); setNotes([]); setAccepted([]); setDraft(null); setConfirmed(false) }} className="block w-full" /></label>
      <p className="text-xs text-amber-100">Use 100% first. If filled heads are smaller than the detector boxes, try 60-80%; larger values fit wider heads. Smaller templates may mistake stems or text for notes. Rescan and verify.</p>
      <p className="text-xs text-amber-100">Offsets count line spacings down from the top: 2.5 is between lines 3 and 4; 3 is line 4. Match the chart legend. Calibration replaces other suggestions at those positions. Tolerance can help displaced heads but add false detections. Generic mode stays strict unless calibration is enabled. Detect again after changes.</p>
    </fieldset>
    <fieldset className="space-y-2 rounded border border-cyan-300/30 p-3"><legend className="text-sm font-semibold">Source snare/kick calibration</legend>
      <label className="block text-sm"><input type="checkbox" checked={sourceCalibration} onChange={(event) => { setSourceCalibration(event.target.checked); setNotes([]); setAccepted([]); setDraft(null); setConfirmed(false) }} /> Use source snare/kick positions</label>
      <div className="grid gap-2 sm:grid-cols-2">{(['Kick', 'Snare'] as const).map((name) => <label key={name} className="text-sm">{name} staff offset<input aria-label={`${name} staff offset`} type="number" min={-1} max={6} step={0.5} value={name === 'Kick' ? kickOffset : snareOffset} onChange={(event) => { const value = Number(event.target.value); if (value >= -1 && value <= 6) { if (name === 'Kick') setKickOffset(value); else setSnareOffset(value); setNotes([]); setAccepted([]); setDraft(null); setConfirmed(false) } }} className="ml-2 w-20 rounded bg-zinc-900 p-2" /></label>)}</div>
      <p className="text-xs text-amber-100">For the supplied feedback bar, Kick is 4.5 (below the bottom staff line) and Snare is 1.5. Use these only if your chart matches. Cross-shaped pedal notes remain separate. Detect again after changing calibration.</p>
    </fieldset>

    <div className="flex flex-wrap gap-2"><button onClick={() => scan()} className="rounded border border-cyan-200/40 px-3 py-2">Detect staffs and note candidates</button><button onClick={() => scan(true)} className="rounded border border-white/25 px-3 py-2">Run fresh detection</button></div>
    <p className="text-xs text-zinc-300">Completed scans: {scanCount}. Repeated detection retains edited staff geometry; fresh detection bypasses the pixel cache. Identical input may correctly produce identical boxes.</p>
    <p className="text-xs text-amber-100">Dashed blue boxes inspect wider stem/beam context. Quarter/eighth/sixteenth labels are possible values, not confirmed rhythm transcription. Flags, ties, dots and overlapping voices can mislead these hints; draft timing still uses your slot-center guides.</p>
    {elapsed !== null && <p className="text-xs text-zinc-300">Last scan: {Math.round(elapsed)} ms{reused ? ' (staff analysis reused)' : ''}. This is processing time, not recognition accuracy. Changing the crop, threshold or skew triggers fresh staff analysis.</p>}
    <SourceCropComparison pixels={pixels} width={width} height={height} draft={draft} slots={slots} notes={checkedNotes} events={comparisonEvents} planned={draft?draftOnsets:undefined} onInspect={id=>setFocusedId(id)}/>
    <p className="text-xs text-zinc-300">Crop: {width} x {height} pixels. Candidate x positions use this crop. Green guides mark your first/last slot centers, not automatically detected bar boundaries.</p>
    <label className="block text-sm"><input type="checkbox" checked={showNumbers} onChange={(event) => setShowNumbers(event.target.checked)} /> Show candidate numbers</label>
    <p className="text-xs text-zinc-300">Overlay numbers: amber unchecked, green checked, cyan focused. Click a number to locate its row without checking it.</p>
    <div className="relative"><canvas ref={canvas} aria-label="Recognition candidate overlay" className="block h-auto w-full rounded bg-white" />
      {image && showNumbers && notes.map((note) => {
        const y = note.y + Math.tan(image.angle * Math.PI / 180) * (note.x - width / 2)
        return <button key={note.id} aria-label={`Locate candidate ${note.id + 1}`} aria-pressed={focusedId === note.id} onClick={() => setFocusedId(note.id)} style={{ left: `${Math.max(0, Math.min(97, note.x / width * 100))}%`, top: `${Math.max(0, Math.min(92, (y - 8) / height * 100))}%` }} className={`absolute z-10 rounded border px-1 text-xs font-bold shadow ${focusedId === note.id ? 'border-cyan-100 bg-cyan-800 text-white' : accepted.includes(note.id) ? 'border-emerald-200 bg-emerald-900 text-white' : 'border-amber-200 bg-amber-950 text-amber-100'}`}>#{note.id + 1}</button>
      })}
      <div className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-emerald-500" style={{ left: first + '%' }} /><div className="pointer-events-none absolute inset-y-0 border-l-2 border-dashed border-emerald-500" style={{ left: last + '%' }} />
    </div>
    {image && <>
      {image.staffs.length > 0 && <label className="block text-sm">Detected staff<select aria-label="Detected staff" value={staffIndex} onChange={(event) => { const index = Number(event.target.value); setStaffIndex(index); setManualStaff(false); chooseStaff(image, image.staffs[index]) }} className="block w-full rounded border border-white/25 bg-zinc-900 p-2">{image.staffs.map((_, index) => <option key={index} value={index}>Staff {index + 1}</option>)}</select></label>}
      <div className="grid gap-2 sm:grid-cols-2"><label className="text-sm">Staff top (crop pixels)<input aria-label="Manual staff top" type="number" min={0} max={height - 1} value={staff?.top ?? Math.round(height / 3)} onChange={(event) => { const top = Number(event.target.value); if (top >= 0 && top < height) { setNotes([]); setValueHints({}); setManualStaff(true); setStaff({ top, gap: staff?.gap ?? 10 }); setAccepted([]); setConfirmed(false); setDraft(null) } }} className="block w-full rounded border border-white/25 bg-zinc-900 p-2" /></label><label className="text-sm">Line spacing (pixels)<input aria-label="Manual staff spacing" type="number" min={4} max={80} value={staff?.gap ?? 10} onChange={(event) => { const gap = Number(event.target.value); if (gap >= 4 && gap <= 80) { setNotes([]); setValueHints({}); setManualStaff(true); setStaff({ top: staff?.top ?? Math.round(height / 3), gap }); setAccepted([]); setConfirmed(false); setDraft(null) } }} className="block w-full rounded border border-white/25 bg-zinc-900 p-2" /></label></div>
      <button onClick={rescanManual} className="rounded border border-white/25 px-3 py-2">Rescan with manual staff</button>
      {staff && <p className="text-xs text-zinc-300">Barline hints: {barlineCount}. Stem/beam hints are diagnostic only; durations are not automatically assigned and rest symbols are not recognized. Candidate strength is not a probability of correctness.</p>}
      <label className="block text-sm"><input type="checkbox" checked={excludeClef} onChange={(event) => { setExcludeClef(event.target.checked); if (image && staff) chooseStaff(image, staff, event.target.checked) }} /> Exclude suspected percussion clef</label>
      <p className="text-xs text-amber-100">{clefHint ? `Possible two-bar percussion clef near crop x=${clefHint.left}-${clefHint.right}. Verify before excluding; disable if it hides a real note.` : 'No reliable two-bar percussion clef hint. Other clefs still require manual rejection.'}</p>
      <p className="text-xs text-zinc-300">Floor tom mapping is available with Supplied Master Drum Key or Supplied beginner notation guides; generic positions are ambiguous. Use candidate instrument mapping to correct the source legend. Open-circle detection is tentative and font-dependent.</p>
      <div className="flex flex-wrap items-center gap-2"><button disabled={!notes.length||!staff} onClick={()=>{const result=distinctCandidateSelection(notes,staff!.gap);recordCorrection('Selected distinct source heads');setAccepted(result.ids);setDraft(null);setConfirmed(false);setMessage(result.excluded.length?'Possible duplicate suggestions excluded: '+result.excluded.map(pair=>'#'+(pair.id+1)+' (kept #'+(pair.kept+1)+')').join(', ')+'. Review against the source; every candidate remains available.':'Selected distinct supported heads. Verify every head against the source.')}} className="rounded border px-3 py-2">Select distinct heads</button><button disabled={!notes.length} onClick={() => { recordCorrection('Selected all supported candidates');setAccepted(notes.filter(note=>identityStatus(note)!=='unsupported').map((note) => note.id)); setDraft(null); setConfirmed(false) }} className="rounded border border-cyan-300/40 bg-cyan-900/30 px-3 py-2 disabled:opacity-40">Select all candidates</button><button disabled={!accepted.length} onClick={() => { recordCorrection('Cleared candidate selection');setAccepted([]); setDraft(null); setConfirmed(false) }} className="rounded border border-white/25 px-3 py-2 disabled:opacity-40">Clear candidate selection</button><span className="text-xs text-zinc-300">Selected {checkedNotes.length} / {notes.length}. {checkedNotes.length - alignedNotes.length} cannot align to the current slot guides.</span></div>
      <p className="text-xs text-amber-100">Uncheck false detections, then build a provisional preview from checked candidates aligned to the slot guides. Verify against the source before sending to the chart editor.</p>
      <CandidateNavigator sourceLegendReference={legend} key={JSON.stringify([source,page,scanCount,staff,profile,excludeClef])} onReviewIdentity={(id,status)=>{recordCorrection(`Candidate #${id+1}: identity ${status}`);setNotes(values=>setIdentityReview(values,id,status,legend)); if(status==='unsupported')setAccepted(values=>values.filter(value=>value!==id));setDraft(null);setConfirmed(false)}} staff={staff} onReviewDuration={(id, value) => { recordCorrection(`Candidate #${id+1}: manual duration ${value}`);setValueHints((hints) => ({ ...hints, [id]: { ...hints[id], value, manualReviewed: true } })); setDraft(null); setConfirmed(false) }} previewSource={{ pixels, width, height, angle: image.angle,threshold }} notes={notes} accepted={accepted} hints={valueHints} focusedId={focusedId} onFocus={setFocusedId} onAccept={(id, checked) => { recordCorrection(`Candidate #${id+1}: ${checked?'checked':'unchecked'}`);setAccepted((values) => checked && identityStatus(notes.find(note=>note.id===id)!)!== 'unsupported' ? [...new Set([...values, id])] : values.filter((value) => value !== id)); setDraft(null); setConfirmed(false) }} onMap={(id, instrument) => { recordCorrection(`Candidate #${id+1}: ${notes.find(note=>note.id===id)?.instrument} → ${instrument}`);setNotes((values) => values.map((note) => note.id === id ? { ...note, instrument, identityReview: undefined, sourceLabel: `${instrument} manually mapped; verify against source legend` } : note)); setDraft(null); setConfirmed(false) }} />
      {unevenOnsetSpacing(checkedNotes,width*first/100,width*last/100)&&<p role="alert" className="text-sm text-amber-100">Uneven engraved spacing or mixed durations detected. Use manual onset slots in duration-aware review; equal slot spacing may misplace notes.</p>}
      <button disabled={!regularMapping.bar||!!identityIssues.length||regionBlocked||!!draft?.rhythmEvents} onClick={()=>{if(!regularMapping.bar)return;setDraftOnsets(regularMapping.onsets??{});setDraft(regularMapping.bar);setConfirmed(false);setMessage(regularMapping.reason)}} className="rounded border border-cyan-300/40 p-2 disabled:opacity-40">Build regular {guideMode} onset preview</button><p className="text-xs text-amber-100">{regularMapping.reason} Regular mapping uses checked head columns rather than the crop edges. It assumes every {guideMode} onset is present, starting on beat 1; use duration-aware manual onset review for rests, pickups or mixed rhythms.</p>
      <button disabled={new Set(checkedNotes.map(n=>n.x)).size<2} onClick={()=>{const xs=checkedNotes.map(n=>n.x);setFirst(Math.min(...xs)/width*100);setLast(Math.max(...xs)/width*100);setDraft(null);setConfirmed(false);setSingleBarVerified(false)}} className="rounded border p-2">Fit guides to checked head range</button><p className="text-xs">Guide fitting uses the first and last checked head. It does not infer timing; recheck rests, uneven spacing and the final onset slot.</p>
      <details><summary>Candidate correction history ({corrections.length} / 50)</summary><ol className="text-xs">{corrections.map((value,i)=><li key={i}>{value}</li>)}</ol></details>
      <div className="grid gap-2 sm:grid-cols-2">{(['first', 'last'] as const).map((key) => <label key={key} className="text-sm">{key === 'first' ? 'Slot 1 center' : `Slot ${lastGuideStep + 1} center`} (% of crop width)<input aria-label={key === 'first' ? 'First slot center' : 'Last slot center'} type="number" min={0} max={100} value={key === 'first' ? first : last} onChange={(event) => { const value = Number(event.target.value); if (value >= 0 && value <= 100) { setSingleBarVerified(false); if (key === 'first') setFirst(value); else setLast(value); setConfirmed(false); setDraft(null) } }} className="block w-full rounded border border-white/25 bg-zinc-900 p-2" /></label>)}</div>
      {multiBar && <div className="space-y-2 rounded border border-amber-300/40 p-3"><p role="alert">Region needs checking: {internalLines.length} possible interior boundaries; {image.staffs.length} detected staff(s). {region?.discountedStems ?? 0} hints discounted as possible note stems. Inspect the source.</p><label className="block text-sm"><input aria-label="Confirm false region hint" type="checkbox" checked={singleBarVerified} onChange={(event) => { setSingleBarVerified(event.target.checked); setDraft(null); setConfirmed(false) }} /> I verified this selection contains exactly one bar on one staff; the extra hints are false.</label><p className="text-xs text-amber-100">Do not override for actual multiple bars or staffs. Recrop those selections. Confirmation resets after rescanning or changing slot guides.</p></div>}
      {regionBlocked ? <p role="alert" className="rounded border border-amber-300/50 p-3 text-sm text-amber-100">Multiple barline hints or multiple staffs detected. Only the selected staff is inspected; other staffs are not transcribed. Crop exactly one bar on one staff. With a single staff, move the guides within one bar, then verify. This panel reviews one bar. For a passage, use explicit separate-bar review; never compress several bars into these {slots} slots.</p> : <ReviewedNotationPanel sourcePixels={pixels} sourceCrop={sourceCrop} initialEvents={restoredEvents} onEventsChange={(events)=>{reviewEvents.current=events;setComparisonEvents(events);setSessionRevision(value=>value+1);if(restoredEvents.length&&events.length)setRestoredEvents([])}} identityReviewKey={JSON.stringify([legend,notes.map(note=>[note.id,note.identityReview])])} identityIssues={identityIssues} onInspectCandidate={(id) => { setFocusedId(id); window.requestAnimationFrame(() => document.querySelector('[aria-label="Candidate navigation"]')?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })) }} key={JSON.stringify([restoreCount,source, page, staff, profile, notes.map(({identityReview:_identityReview,...note})=>note), accepted, valueHints, meter])} lastGuideStep={lastGuideStep} slots={slots} notes={checkedNotes} hints={valueHints} first={width * first / 100} last={width * last / 100} image={image} staff={staff} onInvalidate={() => { setDraft(null); setConfirmed(false) }} onConfirm={(bar) => { if(identityIssues.length)return; setDraftOnsets({});setDraft(bar); setConfirmed(true); setMessage('Duration-reviewed draft ready. Send explicitly to the chart editor.') }} />}
      <RhythmReview events={comparisonEvents} lastGuideStep={lastGuideStep} slots={slots} notes={checkedNotes} hints={valueHints} first={width * first / 100} last={width * last / 100} />
      <label className="block text-sm"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> {draft?.rhythmEvents?'I verified the reviewed onsets, durations, rests and instruments against this source bar.':`I checked the candidates, instrument positions, slot centers and the single evenly spaced ${meter} bar assumption.`}</label>
      <p role="status" className="text-sm text-amber-100">{buildReasons.length ? `Before Build draft preview: ${buildReasons.join(' ')}` : 'Ready to preview checked onsets. Source verification is required before sending, and this grid draft does not apply durations; use Initialize accepted notes and Confirm reviewed bar for durations.'}</p>
      <button disabled={buildReasons.length > 0||!!draft?.rhythmEvents} onClick={() => { const bar = candidatesToBar(alignedNotes, width * first / 100, width * last / 100, slots, lastGuideStep); if (!CHART_INSTRUMENTS.some((instrument) => notesFor(bar, instrument).some(Boolean))) { setMessage('No accepted candidates align with the slot centers. Correct the boundaries; no draft was created.'); return } setDraftOnsets(Object.fromEntries(alignedNotes.map(note=>[note.id,Math.round((note.x-width*first/100)/(width*(last-first)/100)*lastGuideStep)])));setDraft(bar); setMessage(`Draft preview from ${alignedNotes.length} checked, aligned candidates. ${checkedNotes.length - alignedNotes.length} checked candidates excluded by slot alignment. Unchecked candidates are excluded. Existing bars are unchanged.`) }} className="rounded border border-amber-200/40 px-3 py-2 disabled:opacity-40">Build draft preview</button>
    </>}
    {draft && <>{draft.rhythmEvents&&<><p className="text-sm text-emerald-100">Reviewed timing preview. Edit durations and onsets in the review above; grid cells are read-only to preserve timing and ties.</p><ChartStaffNotation bar={draft} barNumber={1} activeStep={-1} instruments={CHART_INSTRUMENTS.filter(name=>draft.rhythmEvents!.some(e=>e.instrument===name))}/></>}<div className="overflow-x-auto"><div className="min-w-[500px] space-y-2">{CHART_INSTRUMENTS.filter((instrument) => notesFor(draft, instrument).some(Boolean) || draft.rhythmEvents?.some((event) => event.instrument === instrument)).map((instrument) => <div key={instrument} className="grid gap-1" style={{ gridTemplateColumns: `70px repeat(${slots},minmax(0,1fr))` }}><span className="text-xs">{instrument}</span>{notesFor(draft, instrument).slice(0, slots).map((note, step) => <button key={step} aria-label={`Draft ${instrument} slot ${step + 1}`} disabled={!!draft.rhythmEvents} onClick={() => {setConfirmed(false);setDraft((current) => current ? { ...withoutReviewedDurations(current), [instrument]: notesFor(withoutReviewedDurations(current), instrument).map((value, index) => index === step ? [0, 2, 1, 3][([0, 2, 1, 3].indexOf(value) + 1) % 4] : value) } : null)}} className={`rounded border py-2 text-xs ${note ? 'border-cyan-200/40 bg-cyan-700/40' : 'border-white/25'}`}>{['-', '(x)', 'x', '>x'][note]}</button>)}</div>)}</div></div><button disabled={!onDraft || !confirmed || identityIssues.length > 0 || regionBlocked} onClick={() => { const bar=sourceCrop&&image?attachSourceAnchors(structuredClone(draft),reviewEvents.current,notes,image,sourceCrop):structuredClone(draft);onDraft?.({bar,source,page,...(sourceCrop?{references:[[sourceCrop]],reviewSession:JSON.stringify({version:1,sourceKey,scanKey,legend,corrections,notes,accepted,hints:valueHints,events:reviewEvents.current})}:{})}); setMessage(draftDestination==='passage'?'Bar staged. Review the remaining passage bars before sending the ordered set.':'Draft sent to editor. Use Add detected bar there to append it; existing bars are preserved.') }} className="rounded bg-cyan-800 px-3 py-2 disabled:opacity-40">{draftDestination==='passage'?'Stage this bar for passage':'Send draft to chart editor'}</button></>}
    <p role="status" className="text-sm text-cyan-100">{message}</p>
    <details className="rounded border border-white/20 p-2"><summary className="cursor-pointer text-sm">Drum key reference and support</summary><p className="mt-2 text-xs text-zinc-300">Based on your Master Drum Key. Positions vary between publishers; a glyph is not a guaranteed instrument identity.</p>{DRUM_KEY_REFERENCE.map((group) => <div key={group.group} className="mt-2 text-xs"><strong>{group.group}: </strong>{group.items}<p className="text-amber-100">{group.status}</p></div>)}</details>
  </section>
}
