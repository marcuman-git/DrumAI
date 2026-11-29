import {act,cleanup,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,expect,it,vi} from 'vitest'
import {InputTimingReview} from './InputTimingReview'
const {callbacks,detach,track}=vi.hoisted(()=>({callbacks:[] as Array<(hit:{note:number;timestamp:number;velocity:number;device:string})=>void>,detach:vi.fn(),track:vi.fn(async(..._args:unknown[])=>{})}))
vi.mock('../../core/services/midi/midiService',()=>({connectMidi:vi.fn(async(callback)=>{callbacks.push(callback);return detach})}))
vi.mock('../../core/services/storage/practiceEvents',()=>({trackPracticeEvent:track}))
afterEach(()=>{cleanup();callbacks.length=0;detach.mockClear();track.mockClear()})
it('collects only snare MIDI hits and requires independently verified correction before recording a measured result',async()=>{const expected=[1000,1125,1250,1375].map(timeMs=>({timeMs,accent:false,grace:false,group:'roll'}));render(<InputTimingReview reference={{id:1,expected,endMs:1500}}/>);fireEvent.click(screen.getByText('Calibrated MIDI / microphone timing review'))
 await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Connect timing input'}));await Promise.resolve()})
 act(()=>{callbacks[0]({note:36,timestamp:1030,velocity:70,device:'test'});for(const e of expected)callbacks[0]({note:38,timestamp:e.timeMs+30,velocity:60,device:'test'})})
 expect(screen.getByText(/4 matched/)).toBeInTheDocument();expect(screen.getByRole('button',{name:'Save calibrated timing result'})).toBeDisabled()
 fireEvent.change(screen.getByLabelText('Input timing correction'),{target:{value:'30'}});fireEvent.click(screen.getByLabelText('I independently verified this input/output offset'));fireEvent.click(screen.getByRole('button',{name:'Save calibrated timing result'}))
 expect(track.mock.calls[0][2]).toMatchObject({measuredTiming:true,calibrationVerified:true,matched:4,meanAbsoluteErrorMs:0})
 fireEvent.click(screen.getByRole('button',{name:'Disconnect timing input'}));expect(detach).toHaveBeenCalled()
})
