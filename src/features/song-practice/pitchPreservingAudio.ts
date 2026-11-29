/** Waveform-similarity overlap/add. Shared offsets preserve stereo phase. */
export function stretchAudio(channels:Float32Array[],sampleRate:number,rate:number):Float32Array[]{
 if(!channels.length||!Number.isFinite(rate)||rate<.1||rate>8)throw Error('Audio stretch rate must be between 0.1 and 8.')
 const length=channels[0].length;if(channels.some(c=>c.length!==length)||length>sampleRate*61)throw Error('Stretch segments must be equal-length and at most 61 seconds including context.')
 const target=Math.max(1,Math.round(length/rate));if(target>sampleRate*120)throw Error('Stretched segment exceeds two minutes.');if(rate===1)return channels.map(c=>c.slice())
 const window=Math.max(32,Math.round(sampleRate*.04)),hop=Math.floor(window/2),search=Math.round(sampleRate*.006)
 const output=channels.map(()=>new Float32Array(target)),weights=new Float32Array(target)
 let previous=0
 for(let out=0;out<target;out+=hop){let input=Math.min(Math.max(0,length-window),Math.round(out*rate))
  if(out>0&&input>0){let best=-Infinity,bestAt=input;const expected=previous+hop
   for(let candidate=Math.max(0,input-search);candidate<=Math.min(length-window,input+search);candidate+=4){let dot=0,a=0,b=0;for(let k=0;k<hop;k+=8){const x=channels[0][Math.min(length-1,expected+k)]??0,y=channels[0][candidate+k]??0;dot+=x*y;a+=x*x;b+=y*y}const score=dot/Math.sqrt(a*b+1e-15);if(score>best){best=score;bestAt=candidate}}input=bestAt
  }
  previous=input
  for(let k=0;k<window&&out+k<target;k++){const w=.5-.5*Math.cos(2*Math.PI*(k+.5)/window);weights[out+k]+=w;for(let c=0;c<channels.length;c++)output[c][out+k]+=(channels[c][input+k]??0)*w}
 }
 for(const channel of output)for(let i=0;i<target;i++)channel[i]/=Math.max(weights[i],1e-8)
 return output
}
const cache=new WeakMap<AudioBuffer,Map<string,AudioBuffer>>()
export function stretchedSegment(context:AudioContext,buffer:AudioBuffer,offset:number,duration:number,rate:number){let entries=cache.get(buffer);if(!entries){entries=new Map();cache.set(buffer,entries)}const key=[offset,duration,rate].map(v=>v.toFixed(6)).join(':');const cached=entries.get(key);if(cached)return cached;const padding=Math.round(buffer.sampleRate*.04),requestedFrom=Math.floor(offset*buffer.sampleRate),requestedTo=Math.min(buffer.length,Math.ceil((offset+duration)*buffer.sampleRate)),from=Math.max(0,requestedFrom-padding),to=Math.min(buffer.length,requestedTo+padding);const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i).slice(from,to));const stretched=stretchAudio(channels,buffer.sampleRate,rate),begin=Math.round((requestedFrom-from)/rate),count=Math.round((requestedTo-requestedFrom)/rate),rendered=stretched.map(c=>c.slice(begin,begin+count)),result=context.createBuffer(rendered.length,rendered[0].length,buffer.sampleRate);rendered.forEach((data,i)=>result.copyToChannel(new Float32Array(data),i));if(entries.size>=8)entries.delete(entries.keys().next().value!);entries.set(key,result);return result}
