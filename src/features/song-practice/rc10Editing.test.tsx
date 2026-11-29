import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {ScoreWorkspace} from './ScoreWorkspace'
import {printableScoreHtml} from './printableScore'
import {compareScoreRevision} from './scoreRevisions'
import {blankMeterBar} from './barMeterEditing'
import type {SongChart} from './songChartLogic'
const chart:SongChart={id:'rc10-test',title:'Print <study>',bpm:60,meter:'4/4',bars:[blankMeterBar('4/4'),blankMeterBar('4/4')]}
it('prints selected page layout and can omit counts and sticking',()=>{const text=printableScoreHtml(chart,{barsPerLine:3,pageSize:'letter',counts:'none',sticking:false});expect(text).toContain('size:letter');expect(text).toContain('repeat(3,minmax(0,1fr))');expect(text).not.toContain('staff-count-');expect(text).toContain('Print &lt;study&gt;')})
it('compares changed bars and metadata separately',()=>{const next={...chart,bpm:80,barLabels:['Verse']};expect(compareScoreRevision(chart,next)).toEqual({changedBars:[1],metadataChanged:true})})
it('keeps the palette visible and advances note entry after a duration shortcut',()=>{const onChart=vi.fn();render(<ScoreWorkspace chart={chart} playing={false} index={0} onIndex={vi.fn()} onChart={onChart} onImport={vi.fn()} onPractice={vi.fn()} onSave={vi.fn()} onUndo={vi.fn()} onRedo={vi.fn()} canUndo={false} canRedo={false}/>);const workspace=screen.getByRole('region',{name:'Score editing workspace'});fireEvent.keyDown(workspace,{key:'4'});fireEvent.keyDown(workspace,{key:'Enter'});expect(onChart).toHaveBeenCalledTimes(1);expect(onChart.mock.calls[0][0].bars[0].rhythmEvents.some((e:{kind:string;duration:number})=>e.kind==='note'&&e.duration===2)).toBe(true);expect(screen.getByLabelText('New score note slot')).toHaveValue(3)})
