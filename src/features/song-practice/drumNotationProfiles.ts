import {CHART_INSTRUMENTS} from './chartKit'
import type {ChartInstrument} from './chartKit'
export interface DrumNotationProfile {name:string;positions:Partial<Record<ChartInstrument,number>>;heads:Partial<Record<ChartInstrument,'oval'|'cross'|'diamond'|'circle'>>}
const key='drummaster-publisher-profiles'
export function validDrumProfile(v:unknown):v is DrumNotationProfile{const p=v as DrumNotationProfile;return !!p&&typeof p.name==='string'&&p.name.length>0&&p.name.length<=60&&!!p.positions&&!!p.heads&&Object.entries(p.positions).every(([voice,offset])=>CHART_INSTRUMENTS.includes(voice as ChartInstrument)&&Number.isFinite(offset)&&offset>=-3&&offset<=7)&&Object.entries(p.heads).every(([voice,head])=>CHART_INSTRUMENTS.includes(voice as ChartInstrument)&&['oval','cross','diamond','circle'].includes(head))}
export function loadDrumProfiles():DrumNotationProfile[]{try{const values=JSON.parse(localStorage.getItem(key)??'[]');return Array.isArray(values)?values.filter(validDrumProfile).slice(-20):[]}catch{return []}}
export function saveDrumProfile(p:DrumNotationProfile){if(!validDrumProfile(p))throw Error('Invalid publisher positions or heads.');localStorage.setItem(key,JSON.stringify([...loadDrumProfiles().filter(v=>v.name!==p.name),p].slice(-20)))}
