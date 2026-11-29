export interface ExpectedInputStroke {timeMs:number;accent:boolean;grace:boolean;hand?:'R'|'L';group:string}
export interface CapturedInputHit {timeMs:number;velocity:number}
export interface InputReference {study?:string;bpm?:number;id:number;expected:ExpectedInputStroke[];endMs:number}
export function compareInputTiming(expected:ExpectedInputStroke[],hits:CapturedInputHit[],offsetMs=0,toleranceMs=80){
 if(expected.length>512||hits.length>1024||!Number.isFinite(offsetMs)||Math.abs(offsetMs)>250||!Number.isFinite(toleranceMs)||toleranceMs<5||toleranceMs>250)throw Error('Use a bounded short phrase and a valid calibration offset.')
 const a=[...expected].sort((x,y)=>x.timeMs-y.timeMs),b=[...hits].sort((x,y)=>x.timeMs-y.timeMs);if([...a,...b].some(x=>!Number.isFinite(x.timeMs)))throw Error('Invalid input timestamps.')
 const n=a.length,m=b.length,width=m+1,cost=new Float64Array((n+1)*width),path=new Uint8Array(cost.length),gap=toleranceMs*1.05
 for(let i=1;i<=n;i++){cost[i*width]=i*gap;path[i*width]=2}for(let j=1;j<=m;j++){cost[j]=j*gap;path[j]=3}
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const index=i*width+j,error=Math.abs(b[j-1].timeMs-offsetMs-a[i-1].timeMs),match=error<=toleranceMs?cost[(i-1)*width+j-1]+error:Infinity,missing=cost[(i-1)*width+j]+gap,extra=cost[i*width+j-1]+gap;cost[index]=Math.min(match,missing,extra);path[index]=cost[index]===match?1:cost[index]===missing?2:3}
 const matches:Array<{expected:ExpectedInputStroke;hit:CapturedInputHit;errorMs:number}>=[],missing:ExpectedInputStroke[]=[],extra:CapturedInputHit[]=[];let i=n,j=m
 while(i||j){const code=path[i*width+j];if(code===1){matches.push({expected:a[--i],hit:b[--j],errorMs:b[j].timeMs-offsetMs-a[i].timeMs})}else if(code===2)missing.push(a[--i]);else extra.push(b[--j])}matches.reverse();missing.reverse();extra.reverse()
 const errors=matches.map(x=>x.errorMs),sorted=[...errors].sort((x,y)=>x-y),bias=sorted.length?sorted.length%2?sorted[Math.floor(sorted.length/2)]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2:null
 const intervals=matches.flatMap((match,index)=>{const next=matches[index+1];return next&&(match.expected.group===next.expected.group||match.expected.hand&&match.expected.hand===next.expected.hand)?[{expectedMs:next.expected.timeMs-match.expected.timeMs,observedMs:next.hit.timeMs-match.hit.timeMs,grace:match.expected.grace||next.expected.grace}]:[]})
 const accents=matches.filter(x=>x.expected.accent),normal=matches.filter(x=>!x.expected.accent&&!x.expected.grace),mean=(values:number[])=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null
 return {matches,missing,extra,biasMs:bias,meanAbsoluteErrorMs:mean(errors.map(Math.abs)),intervals,accentVelocity:mean(accents.map(x=>x.hit.velocity)),normalVelocity:mean(normal.map(x=>x.hit.velocity))}
}
