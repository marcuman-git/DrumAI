import {useEffect,useState} from 'react'
import type {SongChart} from './songChartLogic'
import {loadScoreRevisions,retainScoreRevision,compareScoreRevision} from './scoreRevisions'
import type {ScoreRevision} from './scoreRevisions'
export function ScoreRevisionPanel({chart,disabled,onRestore}:{chart:SongChart;disabled:boolean;onRestore:(chart:SongChart)=>void}){
 const [entries,setEntries]=useState<ScoreRevision[]>([]),[selected,setSelected]=useState(-1),[message,setMessage]=useState('Chart revisions are retained locally. Original PDF and audio are not included in revisions.')
 useEffect(()=>{let alive=true;const timer=setTimeout(()=>{void retainScoreRevision(chart).then(()=>loadScoreRevisions(chart.id)).then(items=>{if(alive)setEntries(items)}).catch(()=>{if(alive)setMessage('Revision storage is unavailable. Export your chart to keep a copy.')})},700);return ()=>{alive=false;clearTimeout(timer)}},[chart])
 const entry=entries[selected],difference=entry?compareScoreRevision(entry.chart,chart):null
 return <details className="rounded border p-3"><summary>Revision comparison and recovery</summary><label>Saved revision<select aria-label="Score revision" value={selected} onChange={e=>setSelected(Number(e.target.value))}><option value={-1}>Choose a revision</option>{entries.map((r,i)=><option key={`${r.savedAt}-${i}`} value={i}>{new Date(r.savedAt).toLocaleString()} · {r.chart.bars.length} bars</option>)}</select></label>{difference&&<p>Changed bars: {difference.changedBars.join(', ')||'none'}. Chart settings {difference.metadataChanged?'changed':'match'}.</p>}<button disabled={disabled||!entry} className="min-h-11 rounded border px-3" onClick={async()=>{try{await retainScoreRevision(chart);onRestore(structuredClone(entry.chart));setMessage('Revision restored. The chart before restoration was retained.')}catch{setMessage('Could not retain the current chart; restoration cancelled.')}}}>Restore selected revision</button><p role="status">{message}</p></details>
}
