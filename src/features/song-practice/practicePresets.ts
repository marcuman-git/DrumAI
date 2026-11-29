import type {SongChart} from './songChartLogic'
import type {BackingSettings} from './songBackingTrack'
export interface PracticePreset {studio?:SongChart['studio'];name:string;chartId:string;bpm:number;section:SongChart['section'];countIn:SongChart['countIn'];mix:SongChart['mix'];training:SongChart['training'];loop:boolean;volume:number;backing?:BackingSettings}
const key='drummaster-practice-presets'
export function loadPracticePresets():PracticePreset[]{try{const values=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(values)?values.filter(v=>typeof v.name==='string'&&typeof v.chartId==='string'&&Number.isInteger(v.bpm)&&v.bpm>=40&&v.bpm<=240&&typeof v.loop==='boolean'&&Number.isFinite(v.volume)&&v.volume>=0&&v.volume<=1).slice(-40):[]}catch{return []}}
export function savePracticePreset(preset:PracticePreset){localStorage.setItem(key,JSON.stringify([...loadPracticePresets().filter(p=>p.name!==preset.name||p.chartId!==preset.chartId),preset].slice(-40)))}
