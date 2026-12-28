
// Local Web Audio instruments. No microphone, samples or network service required.
let mix,grain,lastPage='',lastPulse=0,cutCounter=0,track=[],quietUntil=0
function mixBus(){
 if(mix)return mix
 mix=audio.createDynamicsCompressor()
 mix.threshold.value=-19;mix.knee.value=11;mix.ratio.value=8
 mix.attack.value=.003;mix.release.value=.19
 mix.connect(audio.destination)
 grain=audio.createBuffer(1,Math.floor(audio.sampleRate*4),audio.sampleRate)
 const d=grain.getChannelData(0)
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 return mix
}
function layer(kind,start,len,hz,end,volume,pan=0,attack=.01,q=1){
 if(!enabled||!audio||document.hidden)return
 const bus=mixBus(),t=audio.currentTime+start
 const gain=audio.createGain(),spatial=audio.createStereoPanner?.()
 const hiss=kind==='air',src=hiss?audio.createBufferSource():audio.createOscillator()
 const filter=audio.createBiquadFilter()
 filter.type=hiss?'bandpass':'lowpass';filter.Q.value=q
 if(hiss){src.buffer=grain;src.loop=true}
 else{src.type=kind;filter.frequency.value=1800}
 const freq=hiss?filter.frequency:src.frequency
 freq.setValueAtTime(hz,t);freq.exponentialRampToValueAtTime(end,t+len)
 gain.gain.setValueAtTime(.00001,t)
 gain.gain.exponentialRampToValueAtTime(volume,t+attack)
 gain.gain.exponentialRampToValueAtTime(.00001,t+len)
 src.connect(filter).connect(gain)
 if(spatial){spatial.pan.value=pan;gain.connect(spatial).connect(bus)}else gain.connect(bus)
 src.start(t);src.stop(t+len+.02)
}
function foley(id){
 if(!enabled)return
 const air=(...a)=>layer('air',...a),hum=(...a)=>layer('sine',...a),wire=(...a)=>layer('sawtooth',...a)
 function thud(t,p,v=1){
  hum(t,.34,137,42,.16*v,p);air(t,.18,950,170,.17*v,p,.003)
  air(t+.03,.69,440,65,.064*v,-p,.012)
 }
 function call(t,p){
  for(const n of [414,521,885,1070])hum(t,1.8,n,n*.998,.037,p)
  air(t,.16,1600,900,.054,p)
 }
 function scrape(t,p){
  for(let i=0;i<7;i++)air(t+i*.075,.26,1560-i*102,485,.063,p,.03,6)
  wire(t,.71,188,350,.016,p,.19)
 }
 switch(id){
 case 'wiper':case 'rain':
  air(0,8,5100,2800,.032,-.58,1);air(.1,9,2200,1200,.035,.7,1.7)
  if(id==='wiper'){scrape(.7,-.35);scrape(2,.35)}break
 case 'bell':case 'chime':case 'dawn':call(.1,.25);if(id==='dawn')call(1.3,-.4);break
 case 'phone':for(let i=0;i<6;i++)call(i*.095,-.41);break
 case 'dial':hum(0,1.9,350,351,.041,-.14);hum(0,1.9,439,440,.036,.16);thud(1.65,.33,.55);break
 case 'mimic':case 'hush':case 'closet':case 'listen':
  for(let i=0;i<3;i++){
   const x=i*.98+(id==='listen'?3:0),pan=i===1?.77:-.64
   air(x,1.2,521,2010,.083,pan,.34,1.4)
   air(x+.44,1.27,1260,264,.093,pan,.22,1.6)
   hum(x+.4,.7,129,98,.018,pan,.12)
  }break
 case 'engine':case 'horn':case 'ferry':case 'fog':
  hum(0,7,48,44,.06,-.5,.84);hum(0,6,49,45,.05,.42,1)
  if(id!=='engine')for(const f of [97,145.5,194,245])wire(.24,4,f,f*.972,.03,.34,.46)
  break
 case 'pipe':case 'tick':case 'belt':case 'stamp':case 'fuse':
  thud(0,-.6,.7);thud(.27,-.25,.55);thud(1.67,.75,1);break
 case 'glass':case 'behind':case 'scratch':case 'cupboard':scrape(0,-.7);scrape(1.7,.78);break
 case 'drip':case 'below':case 'water':case 'ripple':case 'splash':case 'deep':
  air(0,5,1420,180,.096,.4,.43)
  for(let i=0;i<12;i++)hum(i*.18+Math.random()*.12,.24,200+Math.random()*250,880,.024,Math.sin(i)*.86,.018)
  if(id==='splash')thud(.04,-.34,1.15);break
 case 'run':
  for(let i=0;i<6;i++)thud(i*.26-i*i*.013,(i%2?-.61:.6),.3+i*.13)
  break
 case 'hinge':
  thud(.01,-.55,.53);air(.12,.71,510,1670,.049,.31,.13,4)
  wire(.13,.61,174,94,.016,-.19,.13)
  for(let i=0;i<4;i++)air(.16+i*.093,.17,963-i*128,350,.044,.3-i*.15,.02,6)
  air(.53,.54,403,1456,.052,.0,.29,1.9)
  break
 case 'intake':
  air(.003,.47,324,1855,.085,-.37,.25,1.6);hum(.001,.48,63,83,.045,.2,.31);break
 case 'bite':case 'breach':{
  // Two unstable pitches with a second, delayed voice under the first.
  const high=id==='breach'
  thud(0,.04,1.43)
  air(0,.29,2600,460,.22,.27,.004)
  for(const [pitch,pan,delay] of [[high?438:263,-.41,0],[high?269:386,.47,.039]]){
   wire(delay,.18,pitch*.56,pitch,.066,pan,.009)
   wire(delay+.085,.63,pitch,pitch*.43,.057,pan,.064)
   hum(delay+.02,.51,pitch*1.93,pitch*.91,.027,-pan,.029)
   air(delay+.044,.68,1540,770,.098,pan,.088,3)
  }
  if(high){thud(.57,-.23,.54);air(.62,.62,2740,536,.059,.15,.066)}
  break
 }
 case 'hit':
  thud(.002,.1,1.4);air(0,.95,2700,230,.24,-.16,.003)
  for(const [i,f] of [49,74,121,310,438,596,773].entries()){
   wire(i*.004,.62+i*.05,f*1.65,f*.51,.056,i%2?.48:-.48,.006)
  }
  air(.12,1.8,2110,820,.1,.44,.06,2);break
 case 'silence':case 'blackout':thud(0,-.22,.63);quietUntil=performance.now()+4600;break
 }
}
function playCue(id){foley(id);send({cue:id})}
function primeRush(){
 if(!track.length)track=loadTake('rush/r',42)
}
function fracture(kind){
 const token=++cutCounter,layer=document.createElement('div')
 $('#rupture')?.remove();layer.id='rupture';document.body.append(layer)
 const later=(ms,fn)=>setTimeout(()=>{if(cutCounter===token&&layer.isConnected)fn()},ms)
 const end=ms=>later(ms,()=>layer.remove())
 const fill=n=>{layer.innerHTML=photoPlate(n);layer.classList.add('full')}
 const hit=n=>{fill(n);layer.classList.add('impact');foley('hit')}
 const blank=()=>{layer.innerHTML='';layer.className='full'}
 const box=$('article')?.getBoundingClientRect()
 if(box)for(const [k,v] of Object.entries({x:box.left,y:box.top,w:box.width,h:box.height}))layer.style.setProperty('--'+k,v+'px')
 quietUntil=performance.now()+5000
 if(kind==='window'||kind==='parking'){
  const pane=n=>layer.innerHTML=paneShot(n)
  pane(0)
  if(kind==='parking'){
   foley('wiper');later(1550,()=>{pane(1);foley('belt')});later(2330,blank);end(2580)
  }else{
   later(900,()=>{pane(2);foley('scratch')})
   later(1790,blank)
   later(2130,()=>{pane(3);layer.classList.add('impact');foley('hit')})
   end(2760)
  }
 }else if(kind==='overhead'){
  primeRush()
  layer.classList.add('full','darkrun')
  foley('hinge')
  end(2800)
  playTake(layer,track,27,'breach',()=>layer.isConnected&&cutCounter===token,()=>{
   blank();end(400)
  })
 }else if(kind==='drown'){
  layer.innerHTML=photoPlate(29);foley('water')
  later(1300,()=>fill(30));later(2040,blank);later(2810,()=>hit(31))
  later(3430,blank);end(4040)
 }else if(kind==='mirror'){
  layer.innerHTML=photoPlate(27);later(650,()=>{layer.innerHTML=photoPlate(28);foley('scratch')})
  later(1590,blank);later(1860,()=>hit(34));end(2370)
 }else if(kind==='backseat'){
  layer.innerHTML=photoPlate(24)
  later(1300,()=>{layer.innerHTML=photoPlate(25);foley('belt')})
  later(2530,()=>{layer.classList.add('seatZoom','full');foley('hit')})
  end(3200)
 }else if(kind==='copy'){
  layer.innerHTML=`<div class="otherdesk"><b>${names[1-s.owner]}</b><p>is still typing</p><div>● ● ●</div></div>`
  later(1300,()=>{layer.innerHTML=photoPlate(33);foley('hush')})
  later(2450,()=>hit(34));end(3060)
 }else{blank();end(750)}
}
function breakIn(kind){send({fracture:kind});fracture(kind)}
function nightEvent(from,next,step){
 const m=moments[next]
 startDraft(next)
 if(from==='turnoff'){breakIn('parking');return true}
 if((from==='listed'&&s.flags.draft_listed==='sent')||(from==='cutline'&&s.flags.draft_listed!=='sent')){breakIn('window');return true}
 if(from==='savedseat'){breakIn('backseat');return true}
 if(from==='glint'&&s.responses.tenant===0){breakIn('mirror');return true}
 if(from==='pronounce'){breakIn('overhead');return true}
 if(from==='bow'){breakIn('drown');return true}
 if(from==='kept'){breakIn('copy');return true}
 if(next==='double'){playCue('mimic');return true}
 if(next==='warning'&&s.flags.saw){playCue('run');return true}
 if(next==='rewind'){breakIn('copy');return true}
 if(next==='turn'){playCue('hush');return true}
 if(m?.cue){playCue(m.cue);return true}
 if(m&&m.type==='M'){
  if(!roll(6)&&s.completed.length>1)playCue(pick(['drip','tick','hush']))
  else effect('switch')
  return true
 }
 return false
}
function nightRender(){
 if(!s.long||s.ending||!live&&status!=='Local')return
 const m=moments[s.beat]
 const chapter=chapterFor(s)
 if(chapter.n>=2)primeRush()
 $('#lake').style.filter=`brightness(${Math.max(.23,1.02-chapter.n*.08)}) saturate(${1.04-chapter.n*.055})`
 if(m?.type==='L'&&s.app===m.app)scrub(0)
 if(lastPage===s.beat)return
 lastPage=s.beat
 if(s.beat==='quietlake')quietUntil=performance.now()+10000
 if(s.beat==='future'||s.beat==='turnoff'||s.beat==='silence')foley('rain')
}
setInterval(()=>{
 if(!s.long||!enabled||!playing||s.ending||hall||hunt||!live&&status!=='Local'||performance.now()<quietUntil||document.hidden)return
 const n=chapterFor(s).n,t=performance.now()
 if(t-lastPulse<9000)return
 lastPulse=t+Math.random()*6400
 if(n<3||n===10){foley(pick(['rain','drip','fog']));return}
 const f=[54,41,46,62,73][n%5]
 layer('sine',0,9,f,f*.965,.043,-.66,2.5)
 layer('sine',.53,9,f*1.015,f,.039,.58,2.1)
 if(Math.random()<.45)foley(pick(['hush','belt','pipe','rain','drip']))
},1000)
