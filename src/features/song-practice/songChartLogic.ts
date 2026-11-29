import {validSongStructure} from './songStructure'
import {SCORE_METERS,barMeter,barSlots,chartTempo} from './meterModel'
import { validPickup } from './chartPickup'
import { chartSlots } from './chartMeter'
import { validReviewedBar } from './reviewedRhythm'
import { validChartReview } from './chartReviewLogic'
import type { ChartReview } from './chartReviewLogic'
import { validMix, validTraining } from './chartPracticeSettings'
import type { ChartMix, ChartTraining } from './chartPracticeSettings'
import { CHART_INSTRUMENTS, completeBar, notesFor, isCoreInstrument, withoutReviewedDurations } from './chartKit'
import type { ChartBar, ChartInstrument } from './chartKit'
export { CHART_INSTRUMENTS, notesFor } from './chartKit'
export type { ChartBar, ChartInstrument } from './chartKit'
export interface SongChart { structure?:import('./songStructure').StructurePart[]; pickupOffset?: number; meter?: import('./meterModel').ScoreMeter | 'mixed'; id: string; title: string; bpm: number; bars: ChartBar[]; review?: ChartReview; mix?: ChartMix; training?: ChartTraining; style?: string; difficulty?: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'; countIn?: number; barLabels?: string[]; section?: { start: number; end: number } }
export function chartSection(chart: SongChart) { return chart.section ?? { start: 0, end: chart.bars.length - 1 } }
const KEY = 'drummaster-song-charts-v1'
export function blankBar() { return completeBar() }
export function newSongChart(): SongChart {
  const bar = blankBar()
  for (const step of [0, 2, 4, 6, 8, 10, 12, 14]) bar['Hi-hat'][step] = 2
  for (const step of [4, 12]) bar.Snare[step] = 2
  for (const step of [0, 8]) bar.Kick[step] = 2
  return { id: crypto.randomUUID(), title: 'My drum chart', bpm: 60, bars: [bar] }
}
export function isSongChart(value: unknown): value is SongChart {
  if (!value || typeof value !== 'object') return false
  const chart = value as SongChart
  return typeof chart.id === 'string' && chart.id.length > 0 && chart.id.length <= 120 && typeof chart.title === 'string' && chart.title.trim().length > 0 && chart.title.length <= 80
    && (chart.structure===undefined||validSongStructure(chart.structure,chart.bars?.length??0)) && Number.isInteger(chart.bpm) && chart.bpm >= 40 && chart.bpm <= 240 && Array.isArray(chart.bars) && chart.bars.length >= 1 && chart.bars.length <= 256
    && chart.bars.every((bar, index) => bar && (bar.beats === undefined || [2,3,4,5].includes(bar.beats)) && SCORE_METERS.includes(barMeter(bar)) && (bar.meter===undefined||SCORE_METERS.includes(bar.meter)) && (chart.meter==='mixed'||barMeter(bar)===(chart.meter??'4/4')) && (bar.tempo===undefined||Number.isFinite(bar.tempo)&&bar.tempo>=40&&bar.tempo<=240) && chartTempo(chart,index)>=40&&chartTempo(chart,index)<=240 && validReviewedBar(bar, chart.bars[index - 1]) && CHART_INSTRUMENTS.every((instrument) => (!isCoreInstrument(instrument) && bar[instrument] === undefined) || (Array.isArray(bar[instrument]) && bar[instrument]!.length === Math.max(16,barSlots(bar)) && bar[instrument]!.every((note, step) => Number.isInteger(note) && note >= 0 && note <= 3 && (step < barSlots(bar) || note === 0)))))
    && validPickup(chart)
    && (chart.meter === undefined || [...SCORE_METERS,'mixed'].includes(chart.meter))
    && (chart.review === undefined || validChartReview(chart.review, chart.bars.length))
    && (chart.mix === undefined || validMix(chart.mix))
    && (chart.training === undefined || validTraining(chart.training))
    && (chart.style === undefined || (typeof chart.style === 'string' && chart.style.length <= 40))
    && (chart.difficulty === undefined || ['Beginner', 'Intermediate', 'Advanced', 'Expert'].includes(chart.difficulty))
    && (chart.countIn === undefined || [0, 4, 8].includes(chart.countIn))
    && (chart.barLabels === undefined || (Array.isArray(chart.barLabels) && chart.barLabels.length === chart.bars.length && chart.barLabels.every((label) => typeof label === 'string' && label.length <= 40)))
    && (chart.section === undefined || (chart.section !== null && Number.isInteger(chart.section.start) && Number.isInteger(chart.section.end) && chart.section.start >= 0 && chart.section.end >= chart.section.start && chart.section.end < chart.bars.length))
}
export function cycleChartNote(chart: SongChart, bar: number, instrument: ChartInstrument, step: number): SongChart {
  if (!Number.isInteger(step) || step < 0 || step >= chartSlots(chart,bar)||chart.bars[bar]?.rhythmEvents?.some(e=>e.kind==='note'&&!Number.isInteger(e.step))) return chart
  const cycle = [0, 2, 1, 3]
  return { ...chart, bars: chart.bars.map((row, index) => index === bar ? { ...withoutReviewedDurations(row), [instrument]: notesFor(withoutReviewedDurations(row), instrument).map((note, position) => position === step ? cycle[(cycle.indexOf(note) + 1) % cycle.length] : note) } : row) }
}
export function loadSongCharts(): SongChart[] {
  try { const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(parsed) ? parsed.filter(isSongChart) : [] } catch { return [] }
}
export function saveSongCharts(charts: SongChart[]): void {
  if (!charts.every(isSongChart)) throw new Error('Invalid chart settings.')
  localStorage.setItem(KEY, JSON.stringify(charts))
}
export function parseSongChart(raw: string): SongChart {
  if (new Blob([raw]).size > 20 * 1024 * 1024) throw new Error('Chart file exceeds 20 MB.')
  const value = JSON.parse(raw) as { app?: unknown; schema?: unknown; chart?: unknown }
  if (!value || value.app !== 'DrumMaster AI Chart' || value.schema !== 1 || !isSongChart(value.chart)) throw new Error('Invalid drum chart file.')
  return { ...value.chart, id: crypto.randomUUID() }
}
