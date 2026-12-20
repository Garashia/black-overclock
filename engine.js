/* Original procedural rhythm composition, score generation and Standard MIDI export. */
(function(root){
'use strict';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
function rng(seed){let a=hash(seed)||1;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const MODES={
 heavy:{name:'HEAVY GABBER',bpm:190,kick:'solid',scale:[0,1,3,5,6,7,10],drive:3.8},
 celtic:{name:'CELTIC FOLK',bpm:160,kick:'folk',scale:[0,2,4,5,7,9,10],drive:1.15},
 gabber:{name:'GABBER',bpm:180,kick:'solid',scale:[0,2,3,5,7,8,10],drive:1.5},
 speedcore:{name:'SPEEDCORE',bpm:340,kick:'rapid',scale:[0,1,3,5,7,8,10],drive:2.2},
 breakcore:{name:'BREAKCORE',bpm:220,kick:'break',scale:[0,2,3,5,7,8,10],drive:1.35},
 industrial:{name:'INDUSTRIAL FM',bpm:196,kick:'hybrid',scale:[0,1,3,5,6,8,10],drive:2.5},
 hybrid:{name:'CHAOS FUSION',bpm:260,kick:'hybrid',scale:[0,1,3,5,7,8,10],drive:1.85}
};
const PATCHES={mutate:'MUTANT FM',acid:'ACID RESONANCE',rave:'RAVE ARRAY',metal:'METAL FEEDBACK',folk:'FOLK SESSION',fuzz:'SUB FUZZ'};
const DIFF={normal:{rate:5.2,laneGap:.21,window:.145,chord:.08},hard:{rate:9.2,laneGap:.135,window:.125,chord:.22},overload:{rate:14,laneGap:.095,window:.105,chord:.44}};
function config(raw={}){
 let n=(v,def,a,b)=>clamp(Number.isFinite(+v)&&v!==''?Math.round(+v):def,a,b);
 return {seed:String(raw.seed||'MUTATION-001').slice(0,48),genre:MODES[raw.genre]?raw.genre:'industrial',bpm:n(raw.bpm,196,80,500),meter:n(raw.meter,raw.genre==='celtic'?6:7,1,64),meterUnit:+raw.meterUnit===8||(raw.meterUnit==null&&raw.genre==='celtic')?8:4,density:n(raw.density,3,1,5),duration:n(raw.duration,30,15,90),difficulty:DIFF[raw.difficulty]?raw.difficulty:'hard',patch:PATCHES[raw.patch]?raw.patch:raw.genre==='celtic'?'folk':raw.genre==='heavy'?'fuzz':'mutate',intensity:n(raw.intensity,75,0,100),tuning:n(raw.tuning,-7,-12,0)};
}
function pitch(scale,degree,root){const oct=Math.floor(degree/7),i=(degree%7+7)%7;return root+scale[i]+oct*12}
function groupsFor(n){if(n<=4)return[n];let rem=n,out=[];if(n%4===0)return Array(n/4).fill(4);while(rem>0){const g=rem===4?2:rem%3===0?3:rem===1?1:rem===2?2:3;out.push(g);rem-=g}return out}
function compose(raw){
 const c=config(raw);if(c.genre==='celtic')return composeFolk(c);
 const r=rng(c.seed+'|'+c.genre+'|'+c.bpm+'|'+c.meter+'|'+c.density),mode=MODES[c.genre],beat=60/c.bpm,unit=beat*4/c.meterUnit,
 bars=Math.max(1,Math.round(c.duration/(c.meter*unit))),beats=bars*c.meter,duration=beats*unit,sub=4,step=unit/sub,steps=beats*sub;
 const heavy=c.genre==='heavy',key=heavy?40+c.tuning+Math.floor(r()*3):45+Math.floor(r()*8),groups=groupsFor(c.meter),accents=new Set([0]);let acc=0;for(let g of groups){acc+=g;if(acc<c.meter)accents.add(acc)}
 const progression=[[0,5,3,6],[0,3,5,4],[0,6,5,1]][Math.floor(r()*3)],motif=Array.from({length:8},(_,i)=>i===0?0:[0,2,3,4,5,6,7,9][Math.floor(r()*8)]);
 const music=[],pulses=[],sections=[],add=(t,type,p,d,v,voice=0)=>music.push({t,type,voice,p:clamp(Math.round(p),0,127),d:Math.max(.012,Math.min(d,duration-t)),v:clamp(v,.01,1)});
 const breakK=[0,3,8,10,14],breakS=[4,7,12,15],fillK=[0,2,3,6,8,11,14,15];
 let lastSection=-1;let patternFlip=false,mutation=0;
 // Repeat an eight-step cell; mutate only at phrase boundaries. The industrial
 // voice may substitute a tritone or chromatic answer, rather than white noise.
 const cells=[[0,0,1,0,3,0,5,1],[0,3,0,6,0,1,4,0],[0,0,4,1,0,5,3,6]],cell=cells[Math.floor(r()*cells.length)];
 const bassMask=[0,3,6,8,10,13],leadMask=[0,2,5,7,8,11,14];
 for(let i=0;i<steps;i++){
  const t=i*step,b=Math.floor(i/sub),phase=i%sub,bar=Math.floor(b/c.meter),beatIn=b%c.meter,accent=phase===0&&accents.has(beatIn),phrase=Math.floor(b/8),local=i%16;
  const frac=b/beats,section=frac<.16?0:frac<.43?1:frac<.59?2:frac<.79?3:4;
  if(section!==lastSection){sections.push({t,name:['BUILD','DROP I','BREAK','DROP II','FINALE'][section]});lastSection=section;}
  if(i%32===0){patternFlip=r()>.62;mutation=Math.floor(r()*4);}
  const energy=[.65,1,.38,1.05,1.17][section],root=key+mode.scale[progression[Math.floor(b/4)%4]],breakBeat=mode.kick==='break'||mode.kick==='hybrid'&&(section===2||phrase%3===2);
  let kick=breakBeat?(patternFlip?fillK:breakK).includes(local):phase===0;
  if(!breakBeat&&mode.kick==='rapid'&&section!==2&&phase===2&&(b%4!==3||r()<.55))kick=true;
  if(!breakBeat&&section===4&&phase===3&&b%4===3)kick=true;
  if(section===2&&!breakBeat&&b%2===1)kick=false;
  if(heavy&&section>=3&&phase===2&&b%4===3)kick=true;
  if(c.genre==='industrial'&&section>=1&&section!==2&&b%8===7&&[1,3].includes(phase))kick=true;
  if(section===0&&b%8===7&&phase>=2)kick=false;
  const snare=breakBeat?breakS.includes(local):phase===0&&b%4===2;
  const hat=(phase===2||section!==2&&phase===0||breakBeat&&local%3===1);
  if(kick)add(t,'kick',36,Math.min(beat*.92,.30),accent?1:.87,accent?2:section===2?0:1);
  if(snare)add(t,'snare',38,Math.min(beat*.8,.145),.67+(.14*r()),section===4||patternFlip?1:0);
  if(hat)add(t,'hat',phase===2&&b%4===3?46:42,Math.min(step*1.2,.095),.31+.17*r(),phase===2?1:0);
  const industrial=c.genre==='industrial',driveCell=industrial||c.genre==='hybrid'||heavy;
  const bassOn=section===2?phase===0&&b%2===0:driveCell?bassMask.includes(local):phase===0||phase===2;
  if(bassOn){
   const bassDegree=driveCell?cell[(local>>1)%8]:0;
   const bassPitch=pitch(mode.scale,bassDegree,heavy?Math.max(28,root-5):root-12)+((b%8===7&&phase===2)?12:0);
   add(t,'bass',bassPitch,Math.min(step*(phase===3?2.8:2.15),.26),(.64+(accent?.17:0))*energy,(mutation+(phase===3?1:0))%4);
  }
  const degree=industrial||heavy?cell[(Math.floor(i/2)+((phrase%4===3)?2:0))%8]+(patternFlip&&b%8===7?1:0):motif[(Math.floor(i/2)+phrase*2)%8]+(patternFlip&&b%8===7?2:0);
  const lead=pitch(mode.scale,degree,root+12);
  const playLead=section===2?phase===0&&b%2===0:driveCell?leadMask.includes(local)||section>=3&&local===15:phase%2===0||section>0&&section!==2&&r()<.36;
  if(playLead){
   const vo=(mutation+(section===3?2:section===4?1:0))%4;
   add(t,'lead',lead,Math.min(step*(local%4===0?3.6:1.65),.34),(.69+(accent?.18:0))*energy,vo);
   if(section>=1&&section!==2&&local%8===0)add(t,'lead',clamp(lead+(industrial?6:7),0,127),Math.min(step*2.2,.18),.37*energy,(vo+1)%4);
  }
  if(heavy){
   const riff=[0,0,0,1,0,0,3,0,0,0,6,0,1,0,3,0],hit=section===2?[0,6,12].includes(local):[0,2,3,6,8,10,11,14].includes(local);
   if(hit){const g=clamp(key+riff[local]+(bar%4===3?2:0),27,51),long=local===0||section===2;
    add(t,'guitar',g,Math.min(step*(long?4.6:1.65),.38),long?.92:.78,long?1:0);
    if(long||local===8||local===14)add(t,'guitar',g+7,Math.min(step*(long?4.1:1.5),.34),.58,2);
   }
  }
  // Dense but harmonically constrained: mirrored arpeggios, octaves and chord-tone clouds.
  // Every generated note is real MIDI/audio data, not visual decoration.
  let layers=Math.round((c.density*2.4+((section===1||section===3||section===4)?c.density*1.75:0))*energy);
  if(section===2)layers=Math.max(1,Math.round(layers*.30));
  if(c.density<5&&local%8===3)layers=Math.max(1,Math.round(layers*.4));
  if(local%16===15&&section!==2)layers=Math.round(layers*1.55);
  const subdivisionBurst=(section>=3&&c.density>=4&&i%8===7)?2:1;
  for(let burst=0;burst<subdivisionBurst;burst++){
   const when=t+burst*step*.5,used=new Set();
   for(let j=0;j<layers;j++){
    const octave=(j%5)-1,mirror=j%2===0?degree:-degree;
    const deg=mirror+[0,2,4,6,7,9,11][(j+Math.floor(i/2))%7]+(j%4===3&&r()<.22?1:0);
    const note=clamp(pitch(mode.scale,deg,root+octave*12),28,108);
    if(used.has(note)||when>=duration)continue;used.add(note);
    add(when,'black',note,Math.min(step*(burst?.40:.78),.085),(.065+.04*r())*energy, (j+mutation)%2);
   }
  }
  if(kick||snare||playLead||accent)pulses.push({t,beat:b,phase,kick,snare,lead,accent,energy});
 }
 music.sort((a,b)=>a.t-b.t||a.p-b.p); 
 const chart=makeChart(c,pulses,duration);
 return {config:c,bars,beats,duration,beat,unit,groups,sections,music,chart,key};
}
// Original Irish-inspired session generator: AABB dance-tune form with
// modal motifs, open-fifth drones, unison variation, cuts and octave cascades.
function composeFolk(c){
 const r=rng(c.seed+'|folk|'+c.bpm+'|'+c.meter+'|'+c.meterUnit+'|'+c.density);
 const beat=60/c.bpm,unit=beat*4/c.meterUnit,bars=Math.max(1,Math.round(c.duration/(c.meter*unit))),beats=bars*c.meter,duration=beats*unit;
 const jig=c.meterUnit===8&&c.meter%3===0,groups=jig?Array(c.meter/3).fill(3):groupsFor(c.meter),accents=new Set([0]);let offset=0;for(const g of groups){offset+=g;if(offset<c.meter)accents.add(offset)}
 const key=[50,55,57,62][Math.floor(r()*4)],scale=[[0,2,4,5,7,9,11],[0,2,3,5,7,9,10],[0,2,4,5,7,9,10]][Math.floor(r()*3)];
 const divisions=c.meterUnit===8?1:2,step=unit/divisions,perBar=c.meter*divisions,steps=bars*perBar;
 const tuneLen=Math.max(4,Math.min(perBar*4,128)),melodies=[];
 // Small original Celtic-style cells: rising triads, turning notes, descending
 // answers; repeated phrases are composed once, not regenerated each bar.
 const templates=[[0,2,4],[2,1,0],[4,3,2],[0,1,2],[4,5,4],[3,2,1],[2,4,5],[5,4,2],[4,2,4],[1,2,0]];
 for(let phrase=0;phrase<2;phrase++){
  const m=[];let cell=phrase?6:0;
  for(let i=0;i<tuneLen;i++){
   if(i%3===0){cell=i===0?(phrase?6:0):[0,1,2,3,4,5,7,8,9][Math.floor(r()*9)]}
   let d=templates[cell][i%3]+(phrase&&i<tuneLen/2?2:0);
   if(i===tuneLen-2)d=phrase?1:3;
   if(i===tuneLen-1)d=phrase?0:4;
   m.push(clamp(d,-1,9))
  }melodies.push(m)
 }
 const progression=[0,0,3,4,0,3,4,0],music=[],pulses=[],sections=[];
 const add=(t,type,p,d,v,voice=0)=>{if(t>=duration-1e-7||t<0)return;music.push({t,type,p:clamp(Math.round(p),0,127),d:Math.min(duration-t,Math.max(.008,d)),v:clamp(v,.01,1),voice})};
 let last=-1;
 for(let i=0;i<steps;i++){
  const t=i*step,b=Math.floor(i/divisions),bar=Math.floor(i/perBar),index=i%perBar,inBeat=b%c.meter,down=i%divisions===0&&accents.has(inBeat),frac=i/steps;
  const section=frac<.18?0:frac<.42?1:frac<.60?2:frac<.83?3:4;
  if(section!==last){sections.push({t,name:[jig?'JIG / A':'REEL / A','PUB SESSION','BREAK / AIR','BLACK SESSION','FINAL CEILIDH'][section]});last=section}
  const energy=[.72,1,.44,1.08,1.2][section],part=Math.floor(bar/8)%2,phrasePos=(i%(perBar*4))%tuneLen,root=key+scale[progression[bar%8]];
  let d=melodies[part][phrasePos];if(bar%4===3&&index===perBar-1)d=part?0:4;else if(bar%8===7&&index>perBar*.75&&r()<.18)d=clamp(d+1,-1,9);
  const p=pitch(scale,d,key+12),ornament=section!==2&&i%6===4&&r()<.62,slow=section===2&&i%2!==0;
  // A fiddle and tenor-banjo-like voice double the melody; the whistle answers.
  if(!slow){
   const cadence=(index===perBar-2&&bar%2===1),length=Math.min(step*(ornament?.70:cadence?1.7:.94),.42);
   add(t,'lead',p,length,(down?.94:.73)*energy,down?1:0);
   add(t,'pluck',p-12,Math.min(step*.89,.28),.78*energy,0);
   if(section>=1||part===1)add(t,'whistle',p+(section>=3&&i%4===0?12:0),length,.77*energy);
   if(ornament){add(t+step*.70,'whistle',pitch(scale,d+(i%8===3?1:-1),key+12),step*.15,.46*energy);add(t+step*.85,'lead',p,step*.13,.46*energy,1)}
  }
  const bodhran=down||(!slow&&index%3===2);
  if(bodhran)add(t,'bodhran',down?41:43,Math.min(step,.18),down?.87:.54,down?0:1);
  if(down){
   add(t,'drone',root-12,Math.min(unit*(jig?3:2),.70),.54*energy);
   add(t,'drone',root-5,Math.min(unit*(jig?3:2),.70),.27*energy);
   add(t,'bass',root-12,Math.min(step*2,.24),.45*energy,0);
   if(section>=3&&c.density>=4)add(t,'kick',36,Math.min(step,.15),.47*energy,1);
  }else if(index%2===1&&!slow){
   for(const degree of [0,2,4])add(t+step*.06*degree,'strum',pitch(scale,degree,root-5),Math.min(step*1.6,.32),.31*energy,1)
  }
  // Tuneful Black MIDI: diatonic counter-runs and octave doubling, never white-noise pitches.
  const layers=Math.round(c.density*(section===2?.65:section>=3?5.4:section===0?1.2:2.4)*energy),bursts=c.density>=4&&section>=3?4:c.density>=3?2:1;
  for(let k=0;k<bursts;k++){const when=t+k*step/bursts,used=new Set();
   for(let j=0;j<layers;j++){const deg=d+[0,2,4,7,9,11][(j+k+i)%6]+(j%2?-(i%4):i%4);
    const note=clamp(pitch(scale,deg,key+((j%5)-2)*12),28,110);if(used.has(note))continue;used.add(note);
    add(when,'black',note,Math.min(step/bursts*.81,.11),(.056+.032*r())*energy,j%2);
   }
  }
  if(!slow||bodhran)pulses.push({t,beat:b,phase:0,kick:down,snare:bodhran&&!down,lead:p,accent:down,energy});
 }
 music.sort((a,b)=>a.t-b.t||a.p-b.p);const chart=makeChart(c,pulses,duration);
 return {config:c,bars,beats,duration,beat,unit,groups,sections,music,chart,key};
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
// Original stereo DSP: cached note voices, section-controlled patch mutations,
// phase modulation, resonant subtractive synthesis, multistage kick saturation.
const RATE=44100,TAU=Math.PI*2;
const sat=(v,d=1)=>Math.tanh(v*d);
const tri=x=>2*Math.abs(2*(x-Math.floor(x+.5)))-1;
// PolyBLEP reduces oscillator discontinuities without fragile oversampling.
function blep(p,dt){if(p<dt){p/=dt;return p+p-p*p-1}if(p>1-dt){p=(p-1)/dt;return p*p+p+p+1}return 0}
function saw(p,dt){p-=Math.floor(p);return 2*p-1-blep(p,dt)}
function square(p,dt){p-=Math.floor(p);return (p<.5?1:-1)+blep(p,dt)-blep((p+.5)%1,dt)}
function makeBank(song,samples={}){
 const sampleTypes={lead:'fiddle',pluck:'banjo',whistle:'whistle',strum:'acoustic_guitar_steel',guitar:'distortion_guitar'};
 const sampleFor=(name,p)=>{const map=samples[name];if(!map)return null;const roots=Object.keys(map).map(Number);if(!roots.length)return null;const base=roots.reduce((a,b)=>Math.abs(b-p)<Math.abs(a-p)?b:a),entry=map[base];return {entry,ratio:Math.pow(2,(p-base)/12)*entry.rate/RATE}};

 const mode=MODES[song.config.genre],beat=song.beat,amount=song.config.intensity/100,kickDur=Math.min(.34,beat*.97),bank=new Map();
 function instrument(type,pitch,voice=0){
 const key=type+':'+pitch+':'+voice;if(bank.has(key))return bank.get(key);
 const random=rng(song.config.seed+'#synth#'+key);
 const len=type==='kick'?kickDur:type==='snare'?.19:type==='hat'?(pitch===46?.17:.075):type==='bass'?.32:type==='lead'?.37:type==='drone'?.75:type==='whistle'?.34:type==='pluck'?.26:type==='bodhran'?.16:type==='strum'?.45:type==='guitar'?.55:.12;
 const n=Math.ceil(len*RATE),a=new Float32Array(n),f=440*Math.pow(2,(pitch-69)/12);
 let phase=0,phase2=.23,phase3=.51,noiseOld=0,lp=0,mid=0,lp2=0,fb=0,decim=0,held=0;
 const patch=song.config.patch==='mutate'?['fm','acid','rave','metal'][voice%4]:({acid:'acid',rave:'rave',metal:'metal',folk:'folk',fuzz:'fuzz'})[song.config.patch]||'fm';
 const sampled=(song.config.genre==='celtic'&&(type!=='lead'||patch==='folk')||song.config.genre==='heavy'&&type==='guitar')&&sampleTypes[type]?sampleFor(sampleTypes[type],pitch):null;
 if(sampled){
  const {entry,ratio}=sampled;let lp=0,prev=0,high=0;const x=entry.data;
  for(let i=0;i<n;i++){const j=i*ratio,k=Math.floor(j);if(k>=x.length-1)break;let v=x[k]+(x[k+1]-x[k])*(j-k);
   if(type==='guitar'){high=.989*(high+v-prev);prev=v;const pre=sat(high*(2+amount*5),2.6);lp+=.27*(pre-lp);v=.75*sat(lp,2.45)+.20*v;v*=voice===0?Math.exp(-i/RATE*8):Math.exp(-i/RATE*2.5)}
   a[i]=v;
  }bank.set(key,a);return a;
 }
 for(let i=0;i<n;i++){
  const t=i/RATE,q=i/n;let v=0;
  if(type==='kick'){
   const hz=(song.config.genre==='heavy'?31+Math.max(0,song.config.tuning+7)*.65:voice===2?48:43)+185*Math.exp(-t*76)+55*Math.exp(-t*20);
   phase+=TAU*hz/RATE;
   const sub=Math.sin(phase),attack=Math.exp(-t*88);
   const body=sub+.64*Math.sin(phase*2)+.27*Math.sin(phase*3)+.14*Math.sin(phase*6);
   // Midrange pre-emphasis into nonlinear drive, then a second clip stage.
   lp+=.034*(body-lp);const pre=body-lp*.70;
   const crunch=sat(sat(pre*(1.3+amount*2.4),mode.drive)*2.1+sub*.62,2.4);
   lp2+=.35*(crunch-lp2);
   const tail=Math.exp(-t/(kickDur*.75))*(1-Math.pow(q,4));
   v=(.50*sub+.79*lp2)*tail+.23*(random()*2-1)*attack+.15*Math.sin(TAU*1200*t)*attack;if(song.config.genre==='heavy')v=(.37*sub+.73*sat(lp2,3.5))*tail+.11*attack*(random()*2-1);
  }else if(type==='snare'){
   const white=random()*2-1;lp+=.14*(white-lp);
   const metal=Math.sin(TAU*176*t+2.8*Math.sin(TAU*307*t))+.4*Math.sin(TAU*472*t);
   v=sat((white-lp)*.9+metal*.42*Math.exp(-t*19),1.7+amount)*Math.exp(-t*(voice?18:26));
  }else if(type==='hat'){
   const white=random()*2-1;lp+=.29*(white-lp);const noise=white-lp;
   const metal=(Math.sign(Math.sin(TAU*3973*t))*Math.sign(Math.sin(TAU*2741*t)) + .4*Math.sin(TAU*7237*t));
   v=sat(noise*.78+metal*.33,1.6)*Math.exp(-t*(pitch===46?17:60));
  }else if(type==='bodhran'){
   const noise=random()*2-1;lp+=.13*(noise-lp);const hz=(voice?118:82)+85*Math.exp(-t*46);phase+=TAU*hz/RATE;
   v=(.85*Math.sin(phase)+.22*Math.sin(phase*1.7)+.27*(noise-lp)*Math.exp(-t*60))*Math.exp(-t*(voice?31:18));
  }else if(type==='whistle'){
   const ph=TAU*f*t+.035*Math.sin(TAU*5.7*t);const breath=random()*2-1;lp+=.25*(breath-lp);
   v=(.88*Math.sin(ph)+.13*Math.sin(ph*2)+.07*Math.sin(ph*3)+.055*(breath-lp))*Math.min(1,t/.009)*Math.exp(-t*1.5);
  }else if(type==='pluck'||type==='strum'){
   const ph=TAU*f*t;const twang=Math.sin(ph)+.66*Math.sin(ph*2)*Math.exp(-t*16)+.35*Math.sin(ph*3)*Math.exp(-t*24)+.18*Math.sin(ph*5)*Math.exp(-t*35);
   v=(twang*.59+.13*Math.sin(ph*1.004)+.09*(random()*2-1)*Math.exp(-t*100))*Math.min(1,t/.0015)*Math.exp(-t*(voice?14:9));
  }else if(type==='drone'){
   const ph=TAU*f*t;v=(.68*Math.sin(ph)+.22*Math.sin(ph*2)+.12*Math.sin(ph*3)+.08*Math.sin(ph*4))*Math.min(1,t/.025)*Math.min(1,(len-t)/.05);
  }else if(type==='black'){
   // Fast, quieter phase modulation for dense Black MIDI layers.
   const ph=TAU*f*t,idx=(.6+amount*1.4)*Math.exp(-t*32);
   v=(Math.sin(ph+idx*Math.sin(ph*(voice?2.01:3)))+.17*Math.sin(ph*2))*Math.exp(-t*20)*Math.min(1,t/.0025);if(patch==='folk')v=(.7*Math.sin(ph)+.26*Math.sin(ph*2)+.12*Math.sin(ph*3))*Math.exp(-t*(voice?21:12))*Math.min(1,t/.003);
  }else{
   const bass=type==='bass',dt=Math.min(.23,f/RATE),sweep=voice===3?1+.16*Math.exp(-t*24):1;
   phase+=dt*sweep;phase2+=dt*(1.007+voice*.002);phase3+=dt*(.991-voice*.002);
   const env=Math.exp(-t/(bass?.21:.17)),atk=Math.min(1,t/(bass?.003:.006));let wave;
   if(patch==='fuzz'||type==='guitar'){
    const stack=.50*saw(phase,dt)+.35*saw(phase2,dt)+.28*square(phase*.5,dt*.5);
    const clipped=clamp(stack*(3+amount*7),-1,1);lp+=.22*(clipped-lp);wave=sat(lp+.18*stack,2.9);
   }else if(patch==='folk'){
    const vibrato=.045*Math.sin(TAU*(5.4+voice*.4)*t),ph=TAU*phase+vibrato;
    const bow=.50*saw(phase,dt)+.32*Math.sin(ph)+.19*Math.sin(ph*2)+.12*Math.sin(ph*3);
    lp+=.20*(bow-lp);wave=lp+.19*Math.sin(ph*4)*Math.exp(-t*18)+.032*(random()*2-1);
   }else if(patch==='acid'){
    // Envelope-swept two-pole resonant filter, accented and saturated.
    const cutoff=Math.min(6500,(bass?145:260)+(1200+3400*amount+voice*290)*Math.exp(-t*(9+voice*2)));
    const g=2*Math.sin(Math.PI*cutoff/RATE),damp=.33+(1-amount)*.37;
    const input=voice%2?square(phase,dt):saw(phase,dt);lp+=g*mid;mid+=g*(input-lp-damp*mid);
    wave=sat(lp+.14*mid,2.1+amount*2.5);
   }else if(patch==='rave'){
    const stack=.42*saw(phase,dt)+.28*saw(phase2,dt)+.28*saw(phase3,dt)+.20*square(phase*.5,dt*.5);
    const cut=.14+.30*Math.exp(-t*9);lp+=cut*(stack-lp);wave=sat(lp+stack*.33,2.2+amount*2.4);
   }else{
    const ratio=patch==='metal'?2.71+voice*.37:[1,2,3.01,1.5][voice%4];
    const index=(1.1+amount*(patch==='metal'?10:6)+voice*.45)*Math.exp(-t*(6+voice*3));
    const m2=Math.sin(TAU*phase*ratio+(.7+amount*2.8)*Math.sin(TAU*phase*(patch==='metal'?4.17:2)));
    const car=Math.sin(TAU*phase+index*m2+fb*(patch==='metal'?1.6:.66)*amount);
    fb=.65*fb+.35*car;
    wave=sat(car+.36*Math.sin(TAU*phase*2+index*.4*Math.sin(TAU*phase*3))+.26*tri(phase),1.6+amount*2.4);
    if(patch==='metal'){if(i%(2+Math.round(amount*3))===0)held=Math.round(wave*(24-amount*16))/(24-amount*16);wave=wave*.65+held*.35}
   }
   if(bass)wave=.68*wave+.55*Math.sin(TAU*phase);
   v=wave*env*atk;
  }
  a[i]=Number.isFinite(v)?v:0;
 }
 bank.set(key,a);return a;
 }return instrument;
}
async function renderPCM(song,onProgress=()=>{},cancel=()=>false,samples={}){
 const frames=Math.ceil((song.duration+.30)*RATE),left=new Float32Array(frames),right=new Float32Array(frames),get=makeBank(song,samples),events=song.music;
 const drum=new Float32Array(frames),duck=new Float32Array(frames),amount=song.config.intensity/100;
 const folk=song.config.genre==='celtic',heavy=song.config.genre==='heavy',levels=folk?{kick:.43,snare:.39,hat:.23,bass:.16,lead:.82,black:.075,pluck:.65,whistle:.70,drone:.18,bodhran:.64,strum:.52}:heavy?{kick:.91,snare:.44,hat:.21,bass:.43,lead:.24,black:.11,guitar:.72}:{kick:.86,snare:.39,hat:.23,bass:.51,lead:.52,black:.19},kickTail=Math.min(song.beat*.9,.19),tau=Math.max(.022,kickTail*.36);
 for(const e of events)if(e.type==='kick'){const start=Math.round(e.t*RATE);for(let j=0;j<kickTail*RATE&&start+j<frames;j++){let d=.79*Math.exp(-j/RATE/tau);if(d>duck[start+j])duck[start+j]=d}}
 for(let e=0;e<events.length;e++){
  const n=events[e],src=get(n.type,n.p,n.voice||0),start=Math.round(n.t*RATE),isDrum=['kick','snare','hat','bodhran'].includes(n.type);
  const end=Math.min(src.length,Math.ceil((isDrum?src.length/RATE:n.d+.045)*RATE),frames-start),amp=n.v*levels[n.type],release=Math.min(end,Math.round(.025*RATE));
  const pan=n.type==='black'?((n.p%13)/12*1.65-.825):n.type==='lead'?((n.voice%4)-1.5)*.27:n.type==='hat'?.24:n.type==='pluck'?-.35:n.type==='whistle'?.36:n.type==='drone'?-.12:n.type==='strum'?-.48:n.type==='guitar'?(n.voice===2?.55:-.38):0;
  const gl=Math.sqrt(1-pan),gr=Math.sqrt(1+pan),echo=n.type==='lead'?Math.round(song.beat*.75*RATE):0;
  for(let j=0;j<end;j++){
   const env=isDrum?1:Math.min(1,(end-j)/Math.max(1,release)),s=src[j]*amp*env,k=start+j;
   if(n.type==='kick'||n.type==='snare'||n.type==='bodhran')drum[k]+=s;else{
    left[k]+=s*gl;right[k]+=s*gr;
    if(echo&&k+echo<frames){left[k+echo]+=s*gr*(folk?.09:.21);right[k+echo]+=s*gl*(folk?.09:.21)}
   }
  }
  if(e%500===499){onProgress(e/events.length*.84);await new Promise(resolve=>setTimeout(resolve,0));if(cancel())throw Error('cancelled')}
 }
 let peak=0,rms=0;const mono=new Float32Array(frames);let env=0,gain=1,lastL=0,lastR=0,hpL=0,hpR=0;
 for(let i=0;i<frames;i++){
  const side=1-duck[i]*(.72+amount*.28),l=drum[i]+left[i]*side,r=drum[i]+right[i]*side;
  hpL=.997*(hpL+l-lastL);lastL=l;hpR=.997*(hpR+r-lastR);lastR=r;
  const p=Math.max(Math.abs(hpL),Math.abs(hpR));env+= (p-env)*(p>env?.016:.0008);
  const target=env>.56?Math.pow(.56/env,.65):1;gain+=(target-gain)*(target<gain?.009:.001);
  left[i]=sat(hpL*gain*(1.16+amount*.43),1)*.89;right[i]=sat(hpR*gain*(1.16+amount*.43),1)*.89;
  mono[i]=(left[i]+right[i])*.5;peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));rms+=(left[i]*left[i]+right[i]*right[i])*.5;
 }
 onProgress(1);return {samples:mono,channels:[left,right],rate:RATE,peak,rms:Math.sqrt(rms/frames)};
}
function toWAV(pcm){
 const ch=pcm.channels||[pcm.samples],length=ch[0].length,buf=new ArrayBuffer(44+length*ch.length*2),v=new DataView(buf);
 const tag=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
 tag(0,'RIFF');v.setUint32(4,buf.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch.length,true);v.setUint32(24,pcm.rate,true);v.setUint32(28,pcm.rate*ch.length*2,true);v.setUint16(32,ch.length*2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,length*ch.length*2,true);
 for(let i=0,k=44;i<length;i++)for(let c of ch){v.setInt16(k,Math.round(clamp(c[i],-1,1)*32767),true);k+=2}
 return new Uint8Array(buf);
}
function vlq(n){n=Math.max(0,Math.round(n));const a=[n&127];for(n>>=7;n;n>>=7)a.unshift((n&127)|128);return a}
const u16=n=>[(n>>8)&255,n&255],u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255],str=s=>Array.from(s,c=>c.charCodeAt(0));
function toMIDI(song){
 const ppq=960,tempo=Math.round(60000000/song.config.bpm),events=[],channels={kick:9,snare:9,hat:9,bodhran:9,bass:1,lead:0,black:2,pluck:3,whistle:4,drone:5,strum:6,guitar:7};
 for(const e of song.music){const ch=channels[e.type],on=Math.round(e.t/song.beat*ppq),off=Math.max(on+1,Math.round((e.t+e.d)/song.beat*ppq));events.push({tick:on,data:[0x90+ch,e.p,clamp(Math.round(e.v*127),1,127)],order:1},{tick:off,data:[0x80+ch,e.p,0],order:0})}
 events.sort((a,b)=>a.tick-b.tick||a.order-b.order);
 const track=[0,255,81,3,(tempo>>16)&255,(tempo>>8)&255,tempo&255,0,255,88,4,song.config.meter,song.config.meterUnit===8?3:2,song.config.meterUnit===8?36:24,8,0,192,song.config.genre==='celtic'?40:0,0,193,38,0,194,81,0,195,105,0,196,78,0,197,48,0,198,25,0,199,30];let tick=0;
 for(const e of events){track.push(...vlq(e.tick-tick),...e.data);tick=e.tick;}
 track.push(...vlq(Math.max(0,song.duration/song.beat*ppq-tick)),255,47,0);
 return Uint8Array.from([...str('MThd'),...u32(6),...u16(0),...u16(1),...u16(ppq),...str('MTrk'),...u32(track.length),...track]);
}
const api={config,compose,toMIDI,toWAV,renderPCM,MODES,PATCHES,DIFF,groupsFor};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Overclock=api;
})(typeof window!=='undefined'?window:globalThis);
