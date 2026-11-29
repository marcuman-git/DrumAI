import {inspectNoteValue} from './noteValueHints'
import type {NoteCandidate,RecognitionImage} from './notationRecognition'
import type {NoteValueHint} from './noteValueHints'
/** Stemmed snare-head proposals only. A staff line is optional; text/whole notes require review. */
export function singleLineSnareScan(pixels:Uint8ClampedArray,width:number,height:number,gap=8,threshold=160){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<10||height<10||width*height>4_000_000||pixels.length!==width*height*4||gap<4||gap>40)throw Error('Choose a bounded snare crop and valid note spacing.')
 const ink=new Uint8Array(width*height),stemInk=new Uint8Array(width*height);for(let i=0;i<ink.length;i++){const grey=pixels[i*4]*.299+pixels[i*4+1]*.587+pixels[i*4+2]*.114;ink[i]=grey<threshold?1:0;stemInk[i]=grey<Math.min(245,threshold+70)?1:0}
 const image:RecognitionImage={width,height,ink,stemInk,angle:0,staffs:[]},rx=Math.max(2,Math.round(gap*.45)),ry=Math.max(1,Math.round(gap*.25)),candidates:Array<NoteCandidate&{hint:NoteValueHint}>=[]
 const at=(x:number,y:number)=>x>=0&&y>=0&&x<width&&y<height?ink[y*width+x]:0
 for(let y=ry+2;y<height-ry-2&&candidates.length<256;y++)for(let x=rx+2;x<width-rx-2;x++){
  if(!at(x,y))continue;let body=0,total=0,corners=0;for(let dy=-ry;dy<=ry;dy++)for(let dx=-rx;dx<=rx;dx++){if((dx/rx)**2+(dy/ry)**2<=1.15){total++;body+=at(x+dx,y+dy)}}
  for(const dx of [-rx-1,rx+1])for(const dy of [-ry-1,ry+1])corners+=at(x+dx,y+dy)
  if(body/total<.78||corners>1)continue
  const note:NoteCandidate={id:candidates.length,x,y,instrument:'Snare',shape:'oval',strength:body/total,stemHint:true,flagHint:false},hint=inspectNoteValue(image,{top:y,gap},note)
  if(hint.stemDirection==='unknown'||hint.stemEnd===undefined||Math.abs(hint.stemEnd-y)<gap*1.6)continue
  if(candidates.some(n=>Math.abs(n.x-x)<gap*.7&&Math.abs(n.y-y)<gap*.65))continue
  candidates.push({...note,hint});if(candidates.length>=256)break
 }
 // Select the dominant head row. Mixed rows are not compressed into one snare part.
 const row=candidates.reduce((best,n)=>{const count=candidates.filter(other=>Math.abs(other.y-n.y)<=gap*.6).length;return count>best.count?{y:n.y,count}:best},{y:0,count:0})
 const selected=candidates.filter(n=>Math.abs(n.y-row.y)<=gap*.6).sort((a,b)=>a.x-b.x).map((n,id)=>({...n,id}));const notes:NoteCandidate[]=selected.map(({hint:_hint,...n})=>n),hints=Object.fromEntries(selected.map(n=>[n.id,n.hint]))
 return {image,notes,hints,row:row.count?row.y:null,scope:'Tentative stemmed heads in one dominant row. Whole notes, text and additional rows need manual review.'}
}
