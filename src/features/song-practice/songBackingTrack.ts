import {barSlots,chartTempo} from './meterModel'
import type {SongChart} from './songChartLogic'
export const BACKING_SETTINGS_KEY='drummaster-song-backing-settings-v1'
export interface BackingSettings{id:string;offset:number;referenceBpm:number;volume:number;enabled:boolean}
export function validBackingSettings(v:unknown):v is BackingSettings{return !!v&&typeof v==='object'&&typeof (v as BackingSettings).id==='string'&&(v as BackingSettings).id.length<=120&&Number.isFinite((v as BackingSettings).offset)&&(v as BackingSettings).offset>=0&&(v as BackingSettings).offset<=3600&&Number.isInteger((v as BackingSettings).referenceBpm)&&(v as BackingSettings).referenceBpm>=40&&(v as BackingSettings).referenceBpm<=240&&Number.isFinite((v as BackingSettings).volume)&&(v as BackingSettings).volume>=0&&(v as BackingSettings).volume<=1&&typeof (v as BackingSettings).enabled==='boolean'}
export function backingSettings(chart:SongChart):BackingSettings{try{const list=JSON.parse(localStorage.getItem(BACKING_SETTINGS_KEY)??'[]');if(Array.isArray(list)){const found=list.find(v=>validBackingSettings(v)&&v.id===chart.id);if(found)return found}}catch{/* defaults */}return {id:chart.id,offset:0,referenceBpm:chart.bpm,volume:.5,enabled:true}}
export function saveBackingSettings(settings:BackingSettings){if(!validBackingSettings(settings))throw Error('Invalid backing alignment.');let old:BackingSettings[]=[];try{const value=JSON.parse(localStorage.getItem(BACKING_SETTINGS_KEY)??'[]');if(Array.isArray(value))old=value.filter(validBackingSettings)}catch{/* recover */}localStorage.setItem(BACKING_SETTINGS_KEY,JSON.stringify([...old.filter(v=>v.id!==settings.id).slice(-19),settings]))}
/** Offset marks score slot zero in the source file. Native tempo map scales from its reference BPM. */
export function backingSegment(chart:SongChart,bar:number,step:number,time:number,settings:BackingSettings,duration:number){
 let offset=settings.offset;for(let i=0;i<bar;i++)offset+=barSlots(chart.bars[i])*60/chartTempo({...chart,bpm:settings.referenceBpm},i)/4
 const native=chartTempo({...chart,bpm:settings.referenceBpm},bar),rate=chartTempo(chart,bar)/native;offset+=step*60/native/4
 const sourceDuration=(barSlots(chart.bars[bar])-step)*60/native/4
 if(offset>=duration)return null
 return {time,offset,rate,duration:Math.min(sourceDuration,duration-offset),scoreDuration:sourceDuration/rate}
}
export function scheduleBackingSegment(context:AudioContext,buffer:AudioBuffer,chart:SongChart,bar:number,step:number,time:number,settings:BackingSettings){const segment=backingSegment(chart,bar,step,time,settings,buffer.duration);if(!segment||!settings.enabled)return null;const source=context.createBufferSource(),gain=context.createGain();source.buffer=buffer;source.playbackRate.value=segment.rate;gain.gain.value=settings.volume;source.connect(gain);gain.connect(context.destination);const late=Math.max(0,context.currentTime-segment.time)*segment.rate;if(late>=segment.duration)return null;source.start(Math.max(context.currentTime,segment.time),segment.offset+late,segment.duration-late);return source}
