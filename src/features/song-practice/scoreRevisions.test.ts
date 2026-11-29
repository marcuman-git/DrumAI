import {it,expect,vi} from 'vitest'
const database=vi.hoisted(()=>new Map<string,unknown>())
vi.mock('idb-keyval',()=>({get:vi.fn(async(key:string)=>database.get(key)),set:vi.fn(async(key:string,value:unknown)=>{database.set(key,value)})}))
import {retainScoreRevision,loadScoreRevisions} from './scoreRevisions'
import {blankMeterBar} from './barMeterEditing'
import type {SongChart} from './songChartLogic'
it('retains bounded history with stable project identity and no duplicate snapshots',async()=>{const chart:SongChart={id:'revision-test',title:'Study',bpm:60,meter:'4/4',bars:[blankMeterBar('4/4')]};await retainScoreRevision(chart);await retainScoreRevision(chart);expect(await loadScoreRevisions(chart.id)).toHaveLength(1);for(let i=0;i<25;i++)await retainScoreRevision({...chart,title:`Study ${i}`});const history=await loadScoreRevisions(chart.id);expect(history).toHaveLength(20);expect(history.every(r=>r.chart.id===chart.id)).toBe(true);expect(history.at(-1)?.chart.title).toBe('Study 24')})
