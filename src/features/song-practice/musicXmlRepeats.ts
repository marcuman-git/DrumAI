/** Expand bounded single-level repeats and numbered endings into explicit measures. */
function repeatMeasures(part:Element):Element[]{const source=Array.from(part.querySelectorAll(':scope > measure')),result:Element[]=[],stack:{start:number;pass:number}[]=[];let index=0,implicitStart=0,ending:number[]|null=null,finishedPass:number|null=null,iterations=0;while(index<source.length){if(++iterations>2048||result.length>=256)throw Error('Repeat expansion exceeds256 bars.');const measure=source[index],forward=measure.querySelector('repeat[direction="forward"]'),backward=measure.querySelector('repeat[direction="backward"]'),begin=measure.querySelector('ending[type="start"]');if(forward&&stack.at(-1)?.start!==index){if(stack.length>=4)throw Error('Nested repeats exceed four levels.');stack.push({start:index,pass:1});finishedPass=null}if(begin){ending=(begin.getAttribute('number')??'').split(',').map(Number);if(!ending.length||ending.some(n=>!Number.isInteger(n)||n<1||n>8))throw Error('Use numbered repeat endings1–8.')}else if(!ending&&!measure.querySelector('ending'))finishedPass=null;const pass=finishedPass??stack.at(-1)?.pass??1;if(!ending||ending.includes(pass))result.push(measure.cloneNode(true) as Element);if(measure.querySelector('ending[type="stop"],ending[type="discontinue"]'))ending=null;if(backward){const times=Number(backward.getAttribute('times')??2);if(!Number.isInteger(times)||times<2||times>8)throw Error('Repeat count must be2–8.');let frame=stack.at(-1);if(!frame){frame={start:implicitStart,pass:1};stack.push(frame)}if(frame.pass<times){frame.pass++;index=frame.start;ending=null;finishedPass=null;continue}finishedPass=frame.pass;stack.pop();implicitStart=index+1}index++}if(stack.length)throw Error('Repeat start has no closing backward repeat.');if(!result.length||result.length>256)throw Error('Import1–256 bars.');return result}

/** One D.C./D.S. return, then optional To Coda/Fine. Repeats are not taken after the return. */
export function expandedMusicXmlMeasures(part:Element):Element[]{
 const source=Array.from(part.querySelectorAll(':scope > measure'))
 for(const measure of source){const words=Array.from(measure.querySelectorAll('direction-type > words')).map(e=>e.textContent?.trim()??'').join(' ');const add=(key:string,value:string)=>{if(measure.querySelector('sound['+key+']'))return;const sound=measure.ownerDocument.createElement('sound');sound.setAttribute(key,value);const direction=measure.ownerDocument.createElement('direction');direction.append(sound);measure.append(direction)};if(/(?:d\.\s*c\.|da capo)/i.test(words))add('dacapo','yes');if(/(?:d\.\s*s\.|dal segno)/i.test(words))add('dalsegno','1');if(/to coda/i.test(words))add('tocoda','1');if(/^fine\.?$/i.test(words))add('fine','yes');if(/^coda$/i.test(words)&&!measure.querySelector('coda'))add('coda','1');if(/^segno$/i.test(words)&&!measure.querySelector('segno'))add('segno','1')}
 if(source.filter(m=>m.querySelector('sound[dacapo],sound[dalsegno]')).length>1)throw Error('Use one explicit D.C. or D.S. return per score.')
 let divisions:Element|null=null,time:Element|null=null,tempo:string|null=null
 source.forEach((measure,index)=>{measure.setAttribute('data-source-index',String(index));let attrs=measure.querySelector(':scope > attributes');const ownDiv=attrs?.querySelector('divisions'),ownTime=attrs?.querySelector('time');if(ownDiv)divisions=ownDiv.cloneNode(true) as Element;if(ownTime)time=ownTime.cloneNode(true) as Element;if((divisions||time)&&!attrs){attrs=measure.ownerDocument.createElement('attributes');measure.insertBefore(attrs,measure.firstChild)}if(divisions&&!ownDiv)attrs!.append(divisions.cloneNode(true));if(time&&!ownTime)attrs!.append(time.cloneNode(true));const previous=tempo??'60',ownTempos=Array.from(measure.querySelectorAll('sound[tempo]')).map(e=>e.getAttribute('tempo')!);const direction=measure.ownerDocument.createElement('direction'),sound=measure.ownerDocument.createElement('sound');sound.setAttribute('tempo',previous);direction.append(sound);measure.insertBefore(direction,measure.firstChild);if(ownTempos.length)tempo=ownTempos.at(-1)!;})
 const initial=repeatMeasures(part)
 const command=(m:Element)=>m.querySelector('sound[dacapo],sound[dalsegno]')
 const at=initial.findIndex(m=>command(m));if(at<0)return initial
 const jump=command(initial[at])!,dc=jump.getAttribute('dacapo'),ds=jump.getAttribute('dalsegno')
 if(dc&&ds)throw Error('Ambiguous simultaneous D.C. and D.S. navigation.')
 function target(kind:'segno'|'coda',name:string){const matches=source.flatMap((m,i)=>{const labels=Array.from(m.querySelectorAll('sound['+kind+']')).map(s=>s.getAttribute(kind));return labels.includes(name)||name==='1'&&m.querySelector(kind)?[i]:[]});if(matches.length!==1)throw Error('Navigation requires one labelled '+kind+' target.');return matches[0]}
 let index=dc?0:target('segno',ds??'1'),codaTaken=false;const result=initial.slice(0,at+1)
 for(let visits=0;index<source.length;visits++){
  if(visits>512||result.length>=256)throw Error('Navigation expansion exceeds256 bars.')
  const measure=source[index];result.push(measure.cloneNode(true) as Element)
  if(measure.querySelector('sound[fine]'))break
  const coda=measure.querySelector('sound[tocoda]')?.getAttribute('tocoda')
  if(coda&&!codaTaken){index=target('coda',coda);codaTaken=true;continue}
  index++
 }
 return result
}
