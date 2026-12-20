/* Original procedural rhythm composition, score generation and Standard MIDI export. */
(function(root){
'use strict';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
function rng(seed){let a=hash(seed)||1;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const MODES={
 gabber:{name:'GABBER',bpm:180,kick:'solid',scale:[0,2,3,5,7,8,10],drive:1.5},
 speedcore:{name:'SPEEDCORE',bpm:340,kick:'rapid',scale:[0,1,3,5,7,8,10],drive:2.2},
 breakcore:{name:'BREAKCORE',bpm:220,kick:'break',scale:[0,2,3,5,7,8,10],drive:1.35},
 hybrid:{name:'CHAOS FUSION',bpm:260,kick:'hybrid',scale:[0,1,3,5,7,8,10],drive:1.85}
};
const DIFF={normal:{rate:5.2,laneGap:.21,window:.145,chord:.08},hard:{rate:9.2,laneGap:.135,window:.125,chord:.22},overload:{rate:14,laneGap:.095,window:.105,chord:.44}};
function config(raw={}){
 let n=(v,def,a,b)=>clamp(Number.isFinite(+v)&&v!==''?Math.round(+v):def,a,b);
 return {seed:String(raw.seed||'AOI-001').slice(0,48),genre:MODES[raw.genre]?raw.genre:'hybrid',bpm:n(raw.bpm,260,80,500),meter:n(raw.meter,7,1,64),density:n(raw.density,3,1,5),duration:n(raw.duration,30,15,90),difficulty:DIFF[raw.difficulty]?raw.difficulty:'hard'};
}
function pitch(scale,degree,root){const oct=Math.floor(degree/7),i=(degree%7+7)%7;return root+scale[i]+oct*12}
function groupsFor(n){if(n<=4)return[n];let rem=n,out=[];if(n%4===0)return Array(n/4).fill(4);while(rem>0){const g=rem===4?2:rem%3===0?3:rem===1?1:rem===2?2:3;out.push(g);rem-=g}return out}
function compose(raw){
 const c=config(raw),r=rng(c.seed+'|'+c.genre+'|'+c.bpm+'|'+c.meter+'|'+c.density),mode=MODES[c.genre],beat=60/c.bpm,
 bars=Math.max(1,Math.round(c.duration/(c.meter*beat))),beats=bars*c.meter,duration=beats*beat,sub=4,step=beat/sub,steps=beats*sub;
 const key=45+Math.floor(r()*8),groups=groupsFor(c.meter),accents=new Set([0]);let acc=0;for(let g of groups){acc+=g;if(acc<c.meter)accents.add(acc)}
 const progression=[[0,5,3,6],[0,3,5,4],[0,6,5,1]][Math.floor(r()*3)],motif=Array.from({length:8},(_,i)=>i===0?0:[0,2,3,4,5,6,7,9][Math.floor(r()*8)]);
 const music=[],pulses=[],sections=[],add=(t,type,p,d,v)=>music.push({t,type,p:clamp(Math.round(p),0,127),d:Math.max(.012,Math.min(d,duration-t)),v:clamp(v,.01,1)});
 const breakK=[0,3,8,10,14],breakS=[4,7,12,15],fillK=[0,2,3,6,8,11,14,15];
 let lastSection=-1;let patternFlip=false;
 for(let i=0;i<steps;i++){
  const t=i*step,b=Math.floor(i/sub),phase=i%sub,bar=Math.floor(b/c.meter),beatIn=b%c.meter,accent=phase===0&&accents.has(beatIn),phrase=Math.floor(b/8),local=i%16;
  const frac=b/beats,section=frac<.16?0:frac<.43?1:frac<.59?2:frac<.79?3:4;
  if(section!==lastSection){sections.push({t,name:['BUILD','DROP I','BREAK','DROP II','FINALE'][section]});lastSection=section;}
  if(i%32===0)patternFlip=r()>.62;
  const energy=[.65,1,.38,1.05,1.17][section],root=key+mode.scale[progression[Math.floor(b/4)%4]],breakBeat=mode.kick==='break'||mode.kick==='hybrid'&&(section===2||phrase%3===2);
  let kick=breakBeat?(patternFlip?fillK:breakK).includes(local):phase===0;
  if(!breakBeat&&mode.kick==='rapid'&&section!==2&&phase===2&&(b%4!==3||r()<.55))kick=true;
  if(!breakBeat&&section===4&&phase===3&&b%4===3)kick=true;
  if(section===2&&!breakBeat&&b%2===1)kick=false;
  const snare=breakBeat?breakS.includes(local):phase===0&&b%4===2;
  const hat=(phase===2||section!==2&&phase===0||breakBeat&&local%3===1);
  if(kick)add(t,'kick',36,Math.min(beat*.82,.26),accent?.95:.82);
  if(snare)add(t,'snare',38,Math.min(beat*.8,.115),.56+(.12*r()));
  if(hat)add(t,'hat',42,Math.min(step*1.2,.065),.25+.13*r());
  if(phase===0||phase===2&&section!==2){
   const bassPitch=root-12+((b%8===7&&phase===2)?12:0);
   add(t,'bass',bassPitch,Math.min(step*1.8,.18),.40*energy);
  }
  const degree=motif[(Math.floor(i/2)+phrase*2)%8] + (patternFlip&&b%8===7?2:0);
  const lead=pitch(mode.scale,degree,root+12);
  const playLead=phase%2===0||section>0&&section!==2&&r()<.48;
  if(playLead)add(t,'lead',lead,Math.min(step*1.55,.15),.38*energy);
  // Dense but harmonically constrained: mirrored arpeggios, octaves and chord-tone clouds.
  // Every generated note is real MIDI/audio data, not visual decoration.
  let layers=Math.round((c.density*2.4+((section===1||section===3||section===4)?c.density*1.75:0))*energy);
  if(section===2)layers=Math.max(1,Math.round(layers*.43));
  const subdivisionBurst=(section>=3&&c.density>=4&&i%8===7)?2:1;
  for(let burst=0;burst<subdivisionBurst;burst++){
   const when=t+burst*step*.5,used=new Set();
   for(let j=0;j<layers;j++){
    const octave=(j%5)-1,mirror=j%2===0?degree:-degree;
    const deg=mirror+[0,2,4,6,7,9,11][(j+Math.floor(i/2))%7]+(j%4===3&&r()<.22?1:0);
    const note=clamp(pitch(mode.scale,deg,root+octave*12),28,108);
    if(used.has(note)||when>=duration)continue;used.add(note);
    add(when,'black',note,Math.min(step*(burst?.40:.78),.085),(.055+.027*r())*energy);
   }
  }
  if(kick||snare||playLead||accent)pulses.push({t,beat:b,phase,kick,snare,lead,accent,energy});
 }
 music.sort((a,b)=>a.t-b.t||a.p-b.p); 
 const chart=makeChart(c,pulses,duration);
 return {config:c,bars,beats,duration,beat,groups,sections,music,chart,key};
}
function makeChart(c,pulses,duration){
 const r=rng(c.seed+'#chart#'+c.difficulty+'#'+c.bpm+'#'+c.meter+'#'+c.genre),d=DIFF[c.difficulty],last=[-99,-99,-99,-99],chart=[];let prev=-99,prevLane=-1,beatLane=0;
 const minGap=1/d.rate;
 for(let a of pulses){
  if(a.t<.001||a.t>duration-.03||a.t-prev<minGap-.0001)continue;
  const chance=a.accent?1:a.kick?.94:a.snare?.92:a.phase===0?.78:.46;
  if(r()>chance*(c.difficulty==='normal'?.78:1))continue;
  const first=a.kick?(a.beat%2?1:0):a.snare?3:2;
  let lane=(first+beatLane+(r()<.23?1:0))%4;let tries=0;
  while((a.t-last[lane]<d.laneGap||lane===prevLane&&r()<.68)&&tries++<4)lane=(lane+1)%4;
  if(a.t-last[lane]<d.laneGap)continue;
  chart.push({t:a.t,lane,kind:a.kick?'kick':a.snare?'snare':'lead'});last[lane]=a.t;prev=a.t;prevLane=lane;
  if(a.accent)beatLane=(beatLane+1)%4;
  if(a.accent&&c.difficulty!=='normal'&&r()<d.chord&&chart.length/duration<d.rate*.92){
   let l=(lane+2)%4;if(a.t-last[l]>=d.laneGap){chart.push({t:a.t,lane:l,kind:'chord'});last[l]=a.t;}
  }
 }
 return chart.sort((a,b)=>a.t-b.t||a.lane-b.lane);
}
const RATE=22050;
function makeBank(song){
 const random=rng(song.config.seed+'#synthesis'),mode=MODES[song.config.genre],beat=song.beat,kickDur=Math.min(.29,beat*.94),bank=new Map();
 function instrument(type,pitch){
  const key=type+':'+pitch;if(bank.has(key))return bank.get(key);
  let len=type==='kick'?kickDur:type==='snare'?.145:type==='hat'?.078:type==='bass'?.23:type==='lead'?.22:.105;
  let n=Math.ceil(len*RATE),a=new Float32Array(n),f=440*Math.pow(2,(pitch-69)/12),phase=0,old=0;
  for(let i=0;i<n;i++){const t=i/RATE,q=i/n;let v=0;
   if(type==='kick'){
    const hz=47+112*Math.exp(-t*48);phase+=2*Math.PI*hz/RATE;
    const body=Math.sin(phase)+.46*Math.sin(phase*2)+.18*Math.sin(phase*4);
    v=Math.tanh(mode.drive*body)*(Math.exp(-t/Math.max(.042,kickDur*.48))*(1-q)**.65)+.18*(random()*2-1)*Math.exp(-t*150);
   }else if(type==='snare'){
    const noise=random()*2-1;v=(noise*.72+Math.sin(2*Math.PI*170*t)*.28)*Math.exp(-t*31);
   }else if(type==='hat'){
    const noise=random()*2-1;v=(noise-old)*.55*Math.exp(-t*57);old=noise;
   }else{
    phase=2*Math.PI*f*t;let wave=Math.sin(phase);
    if(type==='bass')wave=Math.tanh(1.9*(Math.sin(phase)+.48*Math.sin(phase*2)+.22*Math.sin(phase*3)));
    if(type==='lead')wave=(Math.sin(phase)+.36*Math.sin(2*phase)+.23*Math.sin(3*phase)+.12*Math.sin(4*phase))*.58;
    if(type==='black')wave=(Math.sin(phase)+.21*Math.sin(phase*2)+.12*Math.sin(phase*3))*.72;
    v=wave*Math.min(1,t/.004)*Math.exp(-t/(type==='bass'?.15:.075));
   }
   a[i]=v;
  }bank.set(key,a);return a;
 }return instrument;
}
async function renderPCM(song,onProgress=()=>{},cancel=()=>false){
 const samples=new Float32Array(Math.ceil((song.duration+.24)*RATE)),get=makeBank(song),events=song.music,levels={kick:.56,snare:.28,hat:.15,bass:.25,lead:.19,black:.11};
 for(let e=0;e<events.length;e++){
  const n=events[e],src=get(n.type,n.p),start=Math.round(n.t*RATE),isDrum=['kick','snare','hat'].includes(n.type),end=Math.min(src.length,Math.round((isDrum?Math.max(n.d,src.length/RATE):n.d+.025)*RATE),samples.length-start),amp=n.v*levels[n.type],release=Math.min(end,Math.round(.018*RATE));
  for(let j=0;j<end;j++){const env=isDrum?1:Math.min(1,(end-j)/release);samples[start+j]+=src[j]*amp*env}
  if(e%400===399){onProgress(e/events.length*.9);await new Promise(resolve=>setTimeout(resolve,0));if(cancel())throw Error('cancelled')}
 }
 let peak=.01;for(let i=0;i<samples.length;i++){samples[i]=Math.tanh(samples[i]*1.45)*.81;peak=Math.max(peak,Math.abs(samples[i]))}
 onProgress(1);return {samples,rate:RATE,peak};
}
function vlq(n){n=Math.max(0,Math.round(n));const a=[n&127];for(n>>=7;n;n>>=7)a.unshift((n&127)|128);return a}
const u16=n=>[(n>>8)&255,n&255],u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255],str=s=>Array.from(s,c=>c.charCodeAt(0));
function toMIDI(song){
 const ppq=960,tempo=Math.round(60000000/song.config.bpm),events=[],channels={kick:9,snare:9,hat:9,bass:1,lead:0,black:2};
 for(const e of song.music){const ch=channels[e.type],on=Math.round(e.t/song.beat*ppq),off=Math.max(on+1,Math.round((e.t+e.d)/song.beat*ppq));events.push({tick:on,data:[0x90+ch,e.p,clamp(Math.round(e.v*127),1,127)],order:1},{tick:off,data:[0x80+ch,e.p,0],order:0})}
 events.sort((a,b)=>a.tick-b.tick||a.order-b.order);
 const track=[0,255,81,3,(tempo>>16)&255,(tempo>>8)&255,tempo&255,0,255,88,4,song.config.meter,2,24,8,0,192,0,0,193,38,0,194,81];let tick=0;
 for(const e of events){track.push(...vlq(e.tick-tick),...e.data);tick=e.tick;}
 track.push(...vlq(Math.max(0,song.beats*ppq-tick)),255,47,0);
 return Uint8Array.from([...str('MThd'),...u32(6),...u16(0),...u16(1),...u16(ppq),...str('MTrk'),...u32(track.length),...track]);
}
const api={config,compose,toMIDI,renderPCM,MODES,DIFF,groupsFor};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Overclock=api;
})(typeof window!=='undefined'?window:globalThis);
