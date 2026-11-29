import {get,set,del} from 'idb-keyval'
import {isSongChart} from './songChartLogic'
import type {SongChart} from './songChartLogic'
import {validBackingSettings} from './songBackingTrack'
import type {BackingSettings} from './songBackingTrack'
export interface SongProject {chart:SongChart;pdf?:File;audio?:File;backing?:BackingSettings;savedAt:number}
const INDEX='drummaster-project-index',key=(id:string)=>'drummaster-project:'+id
export async function listSongProjects():Promise<{id:string;title:string;savedAt:number}[]>{return await get(INDEX)??[]}
export async function saveSongProject(project:SongProject){if(!isSongChart(project.chart)||project.pdf&&project.pdf.size>20*1024*1024||project.audio&&project.audio.size>60*1024*1024||project.backing&&!validBackingSettings(project.backing))throw Error('Project exceeds file limits or contains invalid chart/settings.');if(project.chart.review?.source&&project.pdf&&project.chart.review.source!==project.pdf.name)throw Error('The attached PDF differs from this chart’s source references. Choose the matching source before saving the project.');const index=await listSongProjects();if(index.length>=20&&!index.some(p=>p.id===project.chart.id))throw Error('Twenty local projects are retained. Delete an unused project first.');await set(key(project.chart.id),project);await set(INDEX,[...index.filter(p=>p.id!==project.chart.id),{id:project.chart.id,title:project.chart.title,savedAt:project.savedAt}])}
export async function loadSongProject(id:string):Promise<SongProject|null>{const project=await get(key(id));if(!project)return null;if(!isSongChart(project.chart))throw Error('Stored project chart is invalid.');return project}
export async function deleteSongProject(id:string){await del(key(id));await set(INDEX,(await listSongProjects()).filter(p=>p.id!==id))}
