import {unzipSync,strFromU8} from 'fflate'
/** Inspect central directory before allocating decompressed entries. */
export function extractCompressedMusicXml(bytes:Uint8Array):string{
 if(bytes.length>8*1024*1024)throw Error('Compressed MusicXML exceeds 8 MB.')
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 let end=-1
 for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(view.getUint32(p,true)===0x06054b50){end=p;break}
 if(end<0)throw Error('Invalid MusicXML ZIP directory.')
 const count=view.getUint16(end+10,true),size=view.getUint32(end+12,true),offset=view.getUint32(end+16,true)
 if(view.getUint16(end+4,true)||view.getUint16(end+6,true)||count>128||count===0||offset+size>end)throw Error('Unsupported or oversized MusicXML archive.')
 let p=offset,total=0
 const names=new Set<string>(),checksums=new Map<string,number>()
 for(let i=0;i<count;i++){
  if(p+46>offset+size||view.getUint32(p,true)!==0x02014b50)throw Error('Invalid MusicXML archive entry.')
  const flags=view.getUint16(p+8,true),method=view.getUint16(p+10,true),raw=view.getUint32(p+24,true),length=view.getUint16(p+28,true),extra=view.getUint16(p+30,true),comment=view.getUint16(p+32,true)
  const next=p+46+length+extra+comment
  if(next>offset+size||flags&1||![0,8].includes(method))throw Error('Encrypted or unsupported MusicXML entry.')
  const name=strFromU8(bytes.subarray(p+46,p+46+length))
  if(name.startsWith('/')||name.includes('\\')||name.split('/').some(part=>part==='..')||names.has(name))throw Error('Unsafe or duplicate MusicXML archive path.')
  names.add(name);checksums.set(name,view.getUint32(p+16,true));total+=raw
  if(raw>8*1024*1024||total>24*1024*1024)throw Error('Expanded MusicXML exceeds safe size limits.')
  p=next
 }
 if(p!==offset+size)throw Error('Invalid MusicXML directory size.')
 const files=unzipSync(bytes,{filter:entry=>entry.name==='META-INF/container.xml'||/\.(xml|musicxml)$/i.test(entry.name)})
 for(const [name,data] of Object.entries(files))if(crc32(data)!==checksums.get(name))throw Error('MusicXML archive checksum failed. Download or export it again.');
 const container=files['META-INF/container.xml']
 if(!container)throw Error('MusicXML archive is missing META-INF/container.xml.')
 const doc=new DOMParser().parseFromString(strFromU8(container),'application/xml')
 if(doc.querySelector('parsererror'))throw Error('Invalid MusicXML container.')
 const roots=Array.from(doc.getElementsByTagName('rootfile'))
 const root=roots.find(r=>r.getAttribute('media-type')==='application/vnd.recordare.musicxml+xml')??roots[0]
 const path=root?.getAttribute('full-path')
 if(!path||!files[path])throw Error('MusicXML root score is missing or unsupported.')
 return strFromU8(files[path])
}

const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0})
function crc32(bytes:Uint8Array){let crc=0xffffffff;for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8);return (crc^0xffffffff)>>>0}
