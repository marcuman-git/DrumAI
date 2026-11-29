import {get,set} from 'idb-keyval'
import {isSongChart} from './songChartLogic'
import type {SongChart} from './songChartLogic'
export interface ScoreRevision {savedAt:number;chart:SongChart}
const key=(id:string)=>'drummaster-score-revisions:'+id
let queue:Promise<unknown>=Promise.resolve()
export async function loadScoreRevisions(id:string):Promise<ScoreRevision[]>{const raw=await get(key(id));if(!Array.isArray(raw))return [];return raw.filter(r=>r&&Number.isFinite(r.savedAt)).flatMap(r=>{try{return [{savedAt:r.savedAt,chart:isSongChart(r.chart)?r.chart:(()=>{throw Error('Invalid revision')})()}]}catch{return []}})}
export function retainScoreRevision(chart:SongChart):Promise<void>{const snapshot=structuredClone(chart);const operation=queue.catch(()=>{}).then(async()=>{const entries=await loadScoreRevisions(snapshot.id);if(entries[entries.length-1]&&JSON.stringify(entries[entries.length-1].chart)===JSON.stringify(snapshot))return;entries.push({savedAt:Date.now(),chart:snapshot});while(entries.length>20||JSON.stringify(entries).length>10*1024*1024){entries.shift();if(!entries.length)break}await set(key(snapshot.id),entries)});queue=operation;return operation}
export function compareScoreRevision(previous:SongChart,current:SongChart){const changed:number[]=[];for(let i=0;i<Math.max(previous.bars.length,current.bars.length);i++)if(JSON.stringify(previous.bars[i])!==JSON.stringify(current.bars[i])||previous.barLabels?.[i]!==current.barLabels?.[i])changed.push(i+1);return {changedBars:changed,metadataChanged:JSON.stringify({...previous,bars:[],barLabels:[]})!==JSON.stringify({...current,bars:[],barLabels:[]})}}
