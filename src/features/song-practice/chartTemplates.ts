import {get,set} from 'idb-keyval'
import type {SongChart} from './songChartLogic'
import {isSongChart} from './songChartLogic'
const key='drummaster-chart-templates'
export async function loadChartTemplates():Promise<SongChart[]>{const values=await get(key);return Array.isArray(values)?values.filter(isSongChart).slice(-20):[]}
export async function saveChartTemplate(chart:SongChart){const template:SongChart={...chart,id:crypto.randomUUID(),importedSource:undefined,review:undefined,importProblems:undefined,bars:chart.bars.map(b=>({...b,rhythmEvents:b.rhythmEvents?.map(e=>({...e,sourceAnchor:undefined}))}))};if(!isSongChart(template))throw Error('Template is not musically valid.');let values=[...await loadChartTemplates(),template];while(values.length>20||JSON.stringify(values).length>10*1024*1024)values.shift();await set(key,values)}
