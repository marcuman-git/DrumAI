import {describe,it,expect} from 'vitest'
import {zipSync,strToU8} from 'fflate'
import {extractCompressedMusicXml} from './compressedMusicXml'
const score='<score-partwise version="4.0"><part-list/></score-partwise>'
const container=(path:string)=>strToU8(`<container><rootfiles><rootfile full-path="${path}" media-type="application/vnd.recordare.musicxml+xml"/></rootfiles></container>`)
describe('bounded compressed MusicXML',()=>{
 it('opens the root declared in the container, rather than an unrelated XML file',()=>{const zip=zipSync({'META-INF/container.xml':container('scores/drums.musicxml'),'scores/drums.musicxml':strToU8(score),'other.xml':strToU8('<wrong/>')});expect(extractCompressedMusicXml(zip)).toBe(score)})
 it('rejects missing roots and invalid archives',()=>{expect(()=>extractCompressedMusicXml(zipSync({'META-INF/container.xml':container('missing.xml')}))).toThrow(/root score/);expect(()=>extractCompressedMusicXml(strToU8('bad'))).toThrow(/directory/)})
 it('rejects paths escaping the archive',()=>{expect(()=>extractCompressedMusicXml(zipSync({'../score.xml':strToU8(score)}))).toThrow(/Unsafe/)})
 it('rejects excessive expanded data before extraction',()=>{const zip=zipSync({'score.xml':new Uint8Array(8*1024*1024+1)});expect(()=>extractCompressedMusicXml(zip)).toThrow(/Expanded/)})
})
