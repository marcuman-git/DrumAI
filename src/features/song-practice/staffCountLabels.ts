export type StaffCountMode = 'quarter' | 'eighth' | 'sixteenth' | 'takadimi' | 'compound'
/** Display only: chart timing and reviewed note durations are not changed. */
export function staffCountLabel(step: number, mode: StaffCountMode,slots=16): string {
 if (!Number.isInteger(step) || step < 0 || step >= slots) return ''
 if(mode==='takadimi')return ['ta','ka','di','mi'][step%4]
 if(mode==='compound')return step%6===0?String(Math.floor(step/6)+1):step%6===2?'la':step%6===4?'li':''
 if (step % 4 === 0) return String(Math.floor(step / 4) + 1)
 if (mode === 'quarter') return ''
 if (mode === 'eighth') return step % 2 === 0 ? '&' : ''
 return ['e', '&', 'a'][step % 4 - 1]
}
