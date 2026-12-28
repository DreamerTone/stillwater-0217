// Local Web Audio instruments. No microphone, samples or network service required.
let mix,grain,lastPage='',lastPulse=0,cutCounter=0,track=[],quietUntil=0
const sounding=new Set()
let impactVariant=0,pendingListen=null
function cancelListen(){
 if(pendingListen)unschedule(pendingListen.timer)
 pendingListen=null
}
function mixBus(){
 if(mix&&mix.context===audio)return mix
 mix=audio.createDynamicsCompressor()
 mix.threshold.value=-20;mix.knee.value=10;mix.ratio.value=7
 mix.attack.value=.003;mix.release.value=.18
 mix.connect(comfortOutput())
 grain=audio.createBuffer(1,Math.floor(audio.sampleRate*4),audio.sampleRate)
 const d=grain.getChannelData(0)
 for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 return mix
}
// One envelope per complete gesture, including all its delayed notes.
function gesture(id,replay=false){
 const bus=mixBus(),out=audio.createGain(),now=audio.currentTime
 out.connect(bus)
 const group={id,out,now,replay,sources:new Set()}
 if(replay){
  out.gain.setValueAtTime(0,now)
  out.gain.linearRampToValueAtTime(1,now+.03)
 }
 return group
}
function stopGesture(group,fade){
 if(group.id==='listen')cancelListen()
 sounding.delete(group)
 const {out,now,replay,sources}=group,t=out.context.currentTime
 const level=replay?Math.min(1,(t-now)/.03):1
 out.gain.cancelScheduledValues(t)
 out.gain.setValueAtTime(level,t)
 out.gain.linearRampToValueAtTime(0,t+fade)
 for(const source of sources)source.stop(t+fade+.002)
 if(!fade)out.disconnect()
}
function silenceFoley(){
 cancelListen()
 for(const group of sounding)stopGesture(group,0)
}
function layer(kind,start,len,hz,end,volume,pan=0,attack=.01,q=1,group){
 if(!enabled||!audio||document.hidden)return
 group??=gesture('room')
 const t=group.now+start+(group.replay ? .03 : 0)
 const gain=audio.createGain(),spatial=audio.createStereoPanner?.()
 const hiss=kind==='air',src=hiss?audio.createBufferSource():audio.createOscillator()
 const filter=audio.createBiquadFilter()
 filter.type=hiss?'bandpass':'lowpass';filter.Q.value=q
 if(hiss){src.buffer=grain;src.loop=true}
 else{src.type=kind;filter.frequency.value=1800}
 const freq=hiss?filter.frequency:src.frequency
 freq.setValueAtTime(hz,t);freq.exponentialRampToValueAtTime(end,t+len)
 gain.gain.setValueAtTime(.00001,t)
 // Keep a little body under each transient before rolling off to silence.
 gain.gain.linearRampToValueAtTime(volume,t+attack)
 gain.gain.exponentialRampToValueAtTime(volume*.19,t+attack+(len-attack)*.46)
 gain.gain.exponentialRampToValueAtTime(.00001,t+len)
 src.connect(filter).connect(gain)
 if(spatial){spatial.pan.value=pan;gain.connect(spatial).connect(group.out)}else gain.connect(group.out)
 sounding.add(group)
 group.sources.add(src)
 src.onended=()=>{
  group.sources.delete(src)
  if(!group.sources.size){sounding.delete(group);group.out.disconnect()}
 }
 if(hiss)src.start(t,Math.random()*grain.duration)
 else src.start(t)
 src.stop(t+len+.02)
}
function foley(id){
 if(typeof id!=='string')return
 const replay=id.startsWith('tape:')
 if(replay)id=id.slice(5)
 const still=id==='blackout'||id==='silence'||id==='listen'||id==='still'
 const strike=['hit','seize','bite','breach','mirrorBreak','undertow'].includes(id)
 if(strike&&comfort.calm){silenceFoley();comfortStill();return}
 const interrupts=old=>replay||old.replay||still||strike||old.id===id
 // Muted players get the same pause and interruption rules as the audio.
 if(pendingListen&&interrupts(pendingListen))cancelListen()
 const pause=id==='listen'?3:0
 const material=id==='hit'?impactVariant++%3:id==='breach'?1:id==='bite'?2:0
 if(!pause)captionCue(['','metalImpact','dryImpact'][material]||id)
 const audible=enabled&&audio&&!document.hidden
 // Clear delayed steps as well as audible tails. A replay owns the foreground.
 if(audible)for(const old of sounding)if(interrupts(old))stopGesture(old,.03)
 if(pause&&!document.hidden){
  pendingListen={id,replay,timer:schedule(()=>{
   pendingListen=null
   if(!document.hidden)captionCue(id)
  },pause*1000)}
 }
 if(!audible)return
 const group=gesture(id,replay)
 const rest=ms=>{quietUntil=Math.max(quietUntil,gameNow()+ms)}
 if(replay)rest(5400)
 if(strike)rest(3200)
 function voice(type){
  return (t,d,f,g,v,p=0,a=.01,q=1)=>layer(type,t,d,f,g,v,p,a,q,group)
 }
 const air=voice('air'),hum=voice('sine'),wire=voice('triangle')
 function thud(t,p,v=1){
  hum(t,.34,137,47,.115*v,p);air(t,.16,950,170,.15*v,p,.003)
  air(t+.03,.55,440,95,.073*v,-p,.012)
  hum(t+.006,.16,268,157,.026*v,p,.003)
 }
 function call(t,p,scale=1,v=1){
  for(const n of [414,521,885,1070])hum(t,1.8,n*scale,n*scale*.998,.026*v,p,.004)
  air(t,.16,1600,900,.046*v,p)
 }
 function scrape(t,p,pitch=1){
  for(let i=0;i<7;i++)air(t+i*.075,.26,(1560-i*102)*pitch,485*pitch,.08,p,.03,6)
  wire(t,.71,188*pitch,350*pitch,.014,p,.19)
 }
 function breath(t,p,v=1,d=1){
  air(t,.63*d,370,2060,.094*v,p,.36*d,1.2)
  air(t+.37*d,.79*d,1770,338,.11*v,p,.14*d,1.7)
  hum(t+.39*d,.59*d,143,101,.015*v,p,.11*d)
 }
 function step(t,p,v){
  thud(t,p,v)
  air(t+.052,.31,1750,430,.12*v,p,.035,2)
  hum(t+.076,.19,169,103,.039*v,p)
 }
 function ring(t,p,f,v,d=1){
  hum(t,d,f,f*.994,v,p,.005)
  hum(t+.013,d*.76,f*1.59,f*1.57,v*.42,p,.003)
 }
 function clack(t,p,v=1){
  air(t,.1,3360,831,.08*v,p,.002)
  hum(t,.095,612,230,.038*v,p,.002)
  ring(t+.021,p,893,.017*v,.12)
 }
 function receiver(t,p){
  clack(t,p)
  hum(t+.06,1.2,350,350,.021,p)
  hum(t+.06,1.2,440,440,.016,p)
  air(t+.06,1.7,2250,1230,.034,p,.04)
 }
 function chair(t){
  thud(t,-.55,.37)
  scrape(t+.08,-.35,.78)
  wire(t+.16,.48,344,486,.019,.1,.085)
  air(t+.48,.43,1100,460,.096,.39,.09,3)
  thud(t+.89,.45,.54)
 }
 switch(id){
 case 'diner':
  // Sleeve, chair feet across tile, then the two strikes of the doorbell.
  air(0,.42,2380,325,.096,-.56,.10)
  chair(.38)
  for(const [t,v] of [[2.1,1],[2.32,.59]]){
   clack(t,.58,.4*v)
   ring(t,.58,831,.039*v,1.94)
   ring(t+.004,.52,1097,.019*v,1.22)
  }
  break
 case 'chair':breath(0,-.65,.75,.84);chair(1.24);break
 case 'ceramic':
  receiver(0,-.3)
  air(.25,1.69,3040,1430,.04,.5,.27)
  thud(1.58,.45,.55)
  for(const [i,t] of [1.58,1.604,1.66,1.81,1.93,2.16].entries()){
   clack(t,.4-i*.14,1-i*.1)
   ring(t,.31-i*.13,1230+i*135,.023-i*.002,.47)
  }
  break
 case 'crossed':
  clack(0,-.68);clack(.16,.71)
  breath(.27,-.69,.81,1.45);breath(2,.63,.96,.69);break
 case 'pilothouse':
  air(0,3.2,1810,590,.036,-.53,.26)
  for(const t of [.2,1.71]){
   air(t,.46,871,3040,.086,.35,.18)
   air(t+.21,.31,2650,526,.072,.42,.035)
   clack(t+.47,.43,.52)
  }
  break
 case 'sleeve':
  clack(.02,.34);thud(.13,.3,.41);breath(.32,-.3,.79,.7)
  air(1.19,.65,515,2340,.08,.3,.17)
  air(1.96,.64,2340,501,.08,-.39,.15);break
 case 'winch':
  hum(0,2.2,83,54,.043,.06,.19)
  for(const t of [.05,1.08]){
   wire(t,.65,313,663,.022,.41,.22)
   air(t,.57,621,2220,.077,.48,.23,5)
   ring(t+.32,-.31,741,.022,.78)
  }
  breath(2.86,-.21,.78,.51);break
 case 'hull':
  air(0,2.84,601,166,.11,.16,.19)
  for(const t of [.43,.89]){
   thud(t,-.44,.62);ring(t,-.37,187,.035,1.21)
   ring(t+.14,.71,188,.011,.91)
  }
  break
 case 'radio':case 'crackle':
  air(0,2.65,2530,1630,.055,.33,.05)
  for(const t of [0,.095,.48,.95,1.34,1.48])air(t,.135,3720,981,.066,-.39,.003)
  if(id==='radio'){hum(.14,1.81,868,867,.011,-.18);clack(1.97,.21)}
  else breath(.67,-.52,.86,1.39)
  break
 case 'nail':
  scrape(0,-.38,1.3)
  for(const [i,t] of [.99,1.69,1.95].entries()){
   const p=i?.67:-.6
   clack(t,p,.83);ring(t,p,i?478:1310,.021,.32)
  }
  break
 case 'towel':
  ring(0,-.42,1187,.026,.63);clack(.13,-.24,.64)
  wire(.19,.41,142,561,.016,-.23,.09)
  for(let i=0;i<7;i++)air(.68+i*.42,.49,i%2?2110:640,i%2?640:2110,.084,i%2?-.41:.46,.18)
  break
 case 'bench':
  wire(0,.84,184,103,.019,.34,.18)
  air(.13,.64,1650,327,.065,.39,.11,3)
  breath(1.27,-.35,.66,.58);break
 case 'echoBreath':
  for(const [i,t] of [0,1.49,2.29].entries())breath(t,i%2?.51:-.52,.57+i*.15,.62)
  break
 case 'typewriter':
  for(const [i,t] of [0,.39,.9,1.52].entries()){
   clack(t,-.56+i*.21,.96);thud(t+.044,-.44+i*.21,.26)
  }
  ring(2.03,.46,1064,.026,.96);break
 case 'handset':clack(0,-.48);thud(.1,-.31,.39);breath(.51,.18,.76,1.14);break
 case 'dockMic':case 'bellDock':{
  const offset=id==='bellDock'?.86:0
  if(offset)call(.02,.46)
  else air(0,3.47,1490,260,.098,.52,.24)
  for(const t of [0,.37,1.11])thud(t+offset,-.46,.72)
  breath(1.61+offset,.41,.8,.81);break
 }
 case 'palm':
  for(const t of [0,.27,.8,1.11])hum(t,.16,251,89,.062,-.07,.004)
  break
 case 'voicemail':
  hum(0,.43,987,987,.031,.02);breath(.62,-.23,.79,.87)
  for(const t of [1.92,2.19])hum(t,.17,659,659,.024,.18)
  break
 case 'wiper':case 'rain':
  air(0,8,5100,2800,.023,-.58,1);air(.1,9,2200,1200,.029,.7,1.7)
  if(id==='wiper'){scrape(.7,-.35);scrape(2,.35,.78)}break
 case 'bell':case 'chime':case 'dawn':
  call(.06,.25,id==='chime'?1.25:1);if(id==='dawn')call(1.3,-.4,1.5,.66);break
 case 'phone':for(let i=0;i<6;i++)call(i*.095,-.41,1,.64);break
 case 'dial':hum(0,1.9,350,351,.033,-.14);hum(0,1.9,439,440,.026,.16);thud(1.65,.33,.55);break
 case 'mimic':case 'hush':case 'closet':case 'listen':{
  if(pause)rest(8800)
  breath(pause,-.64,.72)
  breath(pause+1.13,.78,1.05,id==='closet'?.66:1)
  if(id==='mimic'){
   breath(2.12,-.18,1.16,.7);scrape(2.78,.18,.67)
  }else if(id==='closet')step(2.82,.07,.61)
  break
 }
 case 'engine':case 'horn':case 'ferry':case 'fog':
  hum(0,7,48,44,.042,-.5,.84);hum(0,6,49,45,.039,.42,1)
  hum(.08,5,147,136,.013,.19,.57)
  if(id!=='engine')for(const f of [97,145.5,194,245])wire(.24,4,f,f*.972,.021,.34,.46)
  if(id==='horn')for(const t of [2.4,3.37])wire(t,1.46,126,122,.049,-.66,.2)
  break
 case 'knock':thud(0,-.4,.81);thud(.33,-.28,.84);thud(1.4,.41,.92);break
 case 'stamp':{
  air(0,.23,3850,990,.056,-.34,.023)
  air(.086,.18,2310,1860,.034,.14,.043)
  thud(.255,.11,.96)
  hum(.264,.09,310,119,.056,-.06,.003)
  air(.324,.09,1360,440,.051,.16,.003)
  break
 }
 case 'tick':{
  for(const t of [0,.47,.94,1.41]){
   const side=t===0||t===.94?-.45:.34
   hum(t,.06,1740+side*510,1130,.027,side,.002)
   air(t,.081,3880,1880,.045,side,.003)
  }
  break
 }
 case 'pipe':case 'belt':case 'fuse':{
  const f={pipe:730,belt:1790,fuse:930}[id]
  for(const [i,t] of [0,.27,1.67].entries()){
   const p=[-.6,-.25,.75][i],v=[.67,.48,.95][i]
   thud(t,p,v*.61)
   ring(t,p,f,.032*v,id==='pipe'?1.36:.17)
  }
  if(id==='pipe')breath(.78,-.38,.67,.65)
  if(id==='belt')air(.43,1.43,2280,390,.076,-.2,.38)
  if(id==='fuse')air(.24,.49,4800,1700,.084,.41,.047)
  break
 }
 case 'glass':case 'behind':case 'scratch':case 'cupboard':
  scrape(0,-.7,id==='glass'?1.45:.92);scrape(1.7,.78,id==='cupboard'?.63:1.12);break
 case 'drip':case 'below':case 'water':case 'ripple':case 'splash':case 'deep':{
  const depth=id==='deep'||id==='below'
  air(0,4.4,depth?580:1710,198,.12,.4,.43)
  air(.16,3.8,610,2180,.054,-.54,.53)
  for(let i=0;i<(id==='drip'?3:9);i++){
   const n=(depth?120:360)+Math.random()*(depth?140:480)
   hum(i*(id==='drip'?.7:.21)+Math.random()*.1,.12,n,n*1.27,.013,Math.sin(i)*.83,.006)
  }
  if(id==='splash'){thud(.04,-.34,1.15);air(.07,1.67,3800,610,.14,-.4,.06)}
  break
 }
 case 'run':
  for(let i=0;i<6;i++)step(i*.26-i*i*.013,(i%2?-.61:.6),.3+i*.13)
  break
 case 'approach':
  for(const [i,t] of [0,.46,.82,1.09,1.31].entries())step(t,-.87+i*.39,.22+i*.19)
  breath(.63,.27,.87,.81);break
 case 'still':
  rest(5400)
  wire(0,.89,122,113,.027,-.25,.12);hum(0,.77,244,227,.009,.27,.15)
  for(const [i,t] of [1.1,1.71,2.45,3.28,3.64,3.92].entries()){
   const distance=Math.abs(2.5-i)
   step(t,i%2?.28:-.29,.16+distance*.17)
  }break
 case 'seat':case 'bedside':
  air(0,.88,2170,430,.082,-.43,.08)
  wire(.22,.63,171,112,.017,.48,.15)
  if(id==='bedside')breath(.61,.78,.65,.74)
  else thud(.54,.12,.44)
  break
 case 'reflection':case 'mirror':
  if(id==='reflection')air(0,.074,3510,317,.17,.08,.002)
  ring(.05,-.67,1770,.015,2.6);ring(.43,.79,1752,.019,2.4)
  air(.36,1.6,2230,930,.041,.63,.28,4);break
 case 'lostline':
  air(0,3,411,129,.13,-.21,.43)
  for(const t of [.08,.35,1.58,1.86]){
   const p=t<1?-.51:.51
   hum(t,.78,421,352,.039,p,.062)
   hum(t,.77,515,428,.033,p,.056)
   air(t,.47,1300,310,.069,-p,.073,3)
   hum(t+.23,.18,161,289,.025,-p,.041)
  }break
 case 'bar':
  thud(0,-.67,.68)
  for(let i=0;i<7;i++){
   const t=.09+i*.068,p=-.75+i*.24
   air(t,.17,1160+i*135,550,.15,p,.015,3)
   ring(t,p,581+i*14,.013,.19)
  }
  thud(.61,.62,1);ring(.62,.56,1067,.029,.54);break
 case 'hollow':
  rest(2400)
  thud(0,-.09,1.08);ring(.011,.08,202,.04,.79)
  air(.029,1.06,690,116,.093,.7,.016)
  air(.063,.88,651,159,.073,-.78,.024);break
 case 'count':
  for(const t of [0,.91]){
   for(const [lag,p,v] of [[0,-.56,.77],[.32,.58,1.05]]){
    hum(t+lag,.41,105,55,.086*v,p,.023)
    hum(t+lag+.16,.29,129,69,.056*v,p,.018)
    air(t+lag,.24,510,169,.072*v,p,.032)
   }
  }break
 case 'hinge':
  thud(.01,-.55,.53);air(.12,.71,510,1670,.06,.31,.13,4)
  wire(.13,.61,174,94,.016,-.19,.13)
  for(let i=0;i<4;i++)air(.16+i*.093,.17,963-i*128,350,.063,.3-i*.15,.02,6)
  air(.53,.54,403,1456,.052,.0,.29,1.9)
  break
 case 'intake':
  air(.003,.47,324,1855,.085,-.37,.25,1.6);hum(.001,.48,63,83,.045,.2,.31);break
 case 'mirrorBreak':
  thud(0,.07,.89);air(0,.33,4310,710,.109,.03,.002)
  for(const [i,t] of [0,.016,.044,.1,.17,.28,.43,.57].entries()){
   const p=(i%2?1:-1)*(.13+i*.096)
   ring(t,p,1080+i*161,.028-i*.0027,.56)
   air(t,.11,3610,1380,.06-i*.006,p,.003)
  }
  break
 case 'undertow':
  thud(0,-.04,1.04);air(0,.82,2600,141,.135,.27,.01)
  air(.042,1.8,1170,87,.119,-.44,.056)
  hum(.02,1.27,185,48,.046,.2,.023)
  for(const t of [.14,.26,.33,.55])hum(t,.15,128,295,.019,-.31,.008)
  break
 case 'hit':case 'seize':case 'bite':case 'breach':{
  // Keep the first contact on the same frame for each material.
  const variation=material
  if(variation===1){
   // A sheet of metal buckles. Two close modes beat against each other
   // as the higher, inharmonic partials die away.
   thud(0,-.23,.9)
   air(0,.21,3430,720,.115,-.42,.003)
   air(.018,.56,780,1890,.079,.42,.046,3)
   for(const [f,v,d,p] of [[313,.041,1.66,-.26],[318,.027,1.49,.48],
    [811,.031,1.91,.25],[1243,.021,.87,-.39],[1708,.015,.58,.38]]){
    hum(.009,d,f,f*.99,v,p,.007)
   }
   for(const [t,v] of [[.135,.087],[.213,.056],[.249,.036]]){
    air(t,.092,2260,619,v,.47,.002)
    ring(t,.42,570,v*.29,.22)
   }
   break
  }
  if(variation===2){
   // Dry compression followed by a cluster of uneven, close fractures.
   hum(0,.39,114,39,.132,.06,.007)
   air(0,.29,810,127,.146,.16,.004)
   air(.021,.41,368,174,.088,-.38,.037)
   for(const [t,f,v] of [[0,2310,.101],[.017,848,.103],[.044,1460,.084],
    [.091,510,.123],[.103,2030,.081],[.132,1370,.077],[.207,969,.059],[.251,1760,.041]]){
    const p=Math.random()*.72-.36
    air(t,.079,f,f*.34,v,p,.002,1.4)
    air(t+.006,.051,f*1.93,f*.71,v*.78,-p,.002,1.2)
    hum(t,.066,f*.21,f*.077,v*.16,p,.002)
   }
   break
  }
  // A short voiced onset, two moving bands of breath and an abrupt throat closure.
  const f=({seize:332,bite:246,breach:391})[id]||278
  const d=id==='seize'?.48:id==='breach'?.94:.71
  const p=.34
  thud(0,-.04,id==='seize'?.58:1.28)
  air(0,.29,2690,460,.19,-p,.004)
  wire(.003,d*.43,f*.63,f*1.48,.062,p,.042)
  wire(.047,d*.74,f*.98,f*.65,.042,-p,.09)
  hum(.015,d*.73,f*1.97,f*1.23,.027,-p,.058)
  air(.037,d,530,1230,.18,p,.103,1.7)
  air(.042,d*.81,1340,2820,.14,-p,.097,2.3)
  for(let i=0;i<5;i++){
   const t=.12+d*i*.115
   air(t,.097,1590-i*117,712,.13,p,.012,1.8)
   hum(t,.083,f*.57,f*.44,.029,-p,.016)
  }
  if(id==='seize'){air(.32,.13,1240,260,.18,.02,.018);break}
  if(id==='breach'){thud(.57,-.23,.54);air(.62,.62,2740,536,.059,.15,.066)}
  break
 }
 case 'silence':case 'blackout':thud(0,-.22,.63);rest(4600);break
 }
}
function playCue(id){foley(id);send({cue:id})}
function primeRush(){
 if(!track.length)track=loadTake('rush/r',42)
 primeTake(track)
}
function fracture(kind){
 if(comfort.calm)return comfortStill()
 if(!playing||s.ending||hunt||hall||s.line||draft)return
 const token=++cutCounter,layer=document.createElement('div')
 const page=s.beat
 $('#rupture')?.remove()
 layer.id='rupture'
 layer.setAttribute('aria-hidden','true')
 document.body.append(layer)
 // A faster partner (or someone playing with reduced scares) can already
 // be on the next screen. Never cover their next timed action.
 const active=()=>layer.isConnected&&cutCounter===token&&s.beat===page&&
  !comfort.calm&&!s.ending&&!hunt&&!hall&&!s.line&&!draft
 const watch=new MutationObserver(()=>{if(!active())close()})
 watch.observe(main,{childList:true})
 function close(){watch.disconnect();layer.remove()}
 const later=(ms,fn)=>schedule(()=>active()?fn():close(),ms)
 const end=ms=>schedule(close,ms)
 end(4800)
 const show=(html,style='')=>{layer.className=style;layer.innerHTML=html}
 const blank=()=>show('','full')
 const wide=(n,style='')=>show(photoPlate(n),'full '+style)
 const mark=(line,style='')=>{
  const m=document.createElement('div')
  m.className='swMark '+style
  m.textContent=line
  layer.append(m)
  return m
 }
 // Both players see the same sequence. The tag on each display is addressed
 // to its viewer, so comparing screens reveals a second version of the lie.
 const viewer=names[me],other=names[1-me]
 const r=s.responses||{},f=s.flags||{}
 const box=$('article')?.getBoundingClientRect()
 if(box)for(const [k,v] of Object.entries({x:box.left,y:box.top,w:box.width,h:box.height}))layer.style.setProperty('--'+k,v+'px')
 quietUntil=Math.max(quietUntil,gameNow()+5000)
 if(kind==='parking'){
  // A normal album sync leaves a single bad exposure, then corrects itself.
  const silent=r.radio?.every(i=>i===2)||r.receipt===1
  show(paneShot(0),'swPhoto')
  mark('◈  Shared album    ·    1 of 2')
  if(silent)silenceFoley()
  else foley('rain')
  later(silent?710:1370,()=>{
   show(paneShot(1),'swPhoto')
   mark('◈  Shared album    ·    2 of 2')
   if(!silent)foley('seat')
  })
  later(silent?1200:1700,()=>{
   show(paneShot(0),'swPhoto')
   mark('◈  Shared album    ·    1 of 1')
  })
  end(silent?1940:2430)
 }else if(kind==='window'){
  const invited=f.draft_listed==='sent'
  if(invited){
   show(paneShot(2),'swPhoto');foley('glass')
  }else{
   show(paneShot(0),'swPhoto')
   mark('Call ended    ·    00:06')
   later(890,()=>{show(paneShot(2),'swPhoto');foley('glass')})
   later(1640,()=>{show(paneShot(0),'swPhoto');mark('Call ended    ·    00:07')})
  }
  const t=invited?370:2480
  later(t,()=>{show(paneShot(3),'full swGlass');foley('seize')})
  later(t+440,blank);end(t+710)
 }else if(kind==='overhead'){
  primeRush()
  layer.classList.add('full','darkrun')
  foley('hinge')
  end(2800)
  playTake(layer,track,27,'breach',active,()=>{
   blank();end(400)
  })
 }else if(kind==='under'){
  if(typeof playUnder==='function')playUnder(layer,blank,end,active)
  else{
   wide(32);foley('bedside')
   later(1260,()=>{wide(33,'swClose');foley('seize')})
   end(2020)
  }
 }else if(kind==='lineEcho'){
  // A very short aftershock. Never replay the foyer attack on a line retry.
  const water=page==='depth'
  show(photoPlate(water?29:33),'swEcho')
  mark('●  '+viewer+'    ·    Still listening')
  later(690,()=>{wide(water?31:33,'swClose');foley('hollow')})
  later(1020,blank);end(1200)
 }else if(kind==='drown'){
  const rescued=r.buoy?.every(i=>i===0)
  // Water rises through the open desktop. Keep the dock identifiable
  // until the last icons break loose, then switch to the submerged view.
  const icons=Array.from(dock.querySelectorAll('.icon')).map(el=>{
   const pos=el.getBoundingClientRect()
   const clone=el.cloneNode(true)
   clone.style.cssText+=';position:absolute;left:'+pos.x+'px;top:'+pos.y+'px;width:'+pos.width+'px;height:'+pos.height+'px'
   return clone
  })
  show(photoPlate(29),'full swFlood')
  for(const [i,el] of icons.entries()){
   el.style.setProperty('--order',i)
   el.style.setProperty('--tilt',i%2?'29deg':'-21deg')
   layer.append(el)
  }
  foley('deep')
  later(830,()=>foley('splash'))
  later(1470,()=>{blank();silenceFoley()})
  if(rescued){
   later(2560,()=>{show(photoPlate(30),'swSurface');foley('intake')})
   later(2880,()=>{foley('hollow');blank()})
   end(3280)
  }else{
   later(1650,()=>{wide(31,'impact');foley('undertow')})
   later(2180,blank);end(2610)
  }
 }else if(kind==='mirror'){
  show(photoPlate(27),'swPhoto')
  foley('mirror')
  later(640,()=>show(photoPlate(28),'swPhoto'))
  later(1200,()=>{wide(34,'swDrop');foley('mirrorBreak')})
  later(1860,()=>show(photoPlate(27),'swPhoto'))
  end(2310)
 }else if(kind==='backseat'){
  const separate=r.bind&&r.bind[0]!==r.bind[1]
  show(photoPlate(24),'swPhoto')
  mark('Looking for faces…')
  later(830,()=>{
   show(photoPlate(25),'swPhoto')
   mark(separate?viewer:names[r.bind?.[0]||0],'swTag')
   foley('seat')
  })
  if(separate){
   later(1900,()=>{wide(25,'seatZoom');foley('hollow')})
   end(2610)
  }else{
   later(2050,()=>{show(photoPlate(24),'swPhoto');mark(viewer,'swTag')})
   end(2960)
  }
 }else if(kind==='copy'){
  show('<div class="swChat"><span>Messages</span></div>','swMail')
  const bubble=(from,line,mine=false)=>{
   const msg=document.createElement('div')
   msg.className=mine?'bubble mine':'bubble'
   const speaker=document.createElement('small')
   speaker.textContent=from
   msg.append(speaker,document.createElement('br'),line)
   layer.firstChild.append(msg)
  }
  bubble(other,f.word||'are you there?')
  later(760,()=>bubble(viewer,'it’s me. i’m here.',true))
  later(1590,()=>{bubble(viewer,'then who’s next to me?');foley('intake')})
  later(2620,()=>{wide(33,'swDoor');foley('approach')})
  later(3930,()=>{blank();foley('hollow')});end(4230)
 }else if(kind==='rewind'){
  silenceFoley()
  const text=s.log?.find(l=>l[0]===0&&!l[2])?.[1]||'you awake?'
  show('','swUndo')
  mark(names[0]+'   ·   02:17','swDate')
  mark(text,'swQuote')
  later(950,()=>{layer.firstChild.textContent=names[1]+'   ·   02:16'})
  end(2020)
 }else if(kind==='returnReceipt'){
  silenceFoley()
  show('','swUndo')
  mark('Delivered to '+other,'swDate')
  later(770,()=>mark('Read by '+viewer+' tomorrow','swQuote'))
  end(1980)
 }else{blank();end(750)}
}
function breakIn(kind){send({fracture:kind});fracture(kind)}
function nightEvent(from,next,step){
 const m=moments[next]
 startDraft(next)
 if(from==='turnoff'){breakIn('parking');return true}
 if((from==='listed'&&s.flags.draft_listed==='sent')||(from==='cutline'&&s.flags.draft_listed!=='sent')){breakIn('window');return true}
 if(from==='savedseat'){breakIn('backseat');return true}
 const reflection=s.responses.cleanpane===0
 if(reflection&&(from==='bulb'||from==='switchback')){breakIn('mirror');return true}
 if(!reflection&&from==='glint'){silenceFoley();return true}
 if(from==='pronounce'&&!s.flags.ceiling){breakIn('overhead');return true}
 if((from==='rope'&&s.responses.rope===0)||(from==='bow'&&s.responses.rope!==0)){breakIn('drown');return true}
 if(from==='underbed'){if(s.responses.underbed!==0)breakIn('under');else silenceFoley();return true}
 if((from==='borrowed'&&s.flags.trusted==='no')||(from==='kept'&&s.flags.trusted!=='no')){breakIn('copy');return true}
 if(from==='printer'&&s.flags.copies>0){breakIn('returnReceipt');return true}
 if(next==='double'){playCue('mimic');return true}
 if(next==='warning'&&s.flags.saw){playCue('run');return true}
 if(next==='rewind'){breakIn('rewind');return true}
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
 if(s.beat==='quietlake')quietUntil=gameNow()+10000
 if(s.beat==='future'||s.beat==='turnoff'||s.beat==='silence')foley('rain')
}
setInterval(()=>{
 if(onBreak())return
 if(!s.long||!enabled||!playing||s.ending||hall||hunt||!live&&status!=='Local'||gameNow()<quietUntil||document.hidden)return
 const n=chapterFor(s).n,t=gameNow()
 if(t-lastPulse<9000)return
 lastPulse=t+Math.random()*6400
 if(n<3||n===10){foley(pick(['rain','drip','fog']));return}
 const f=[54,41,46,62,73][n%5]
 layer('sine',0,9,f,f*.965,.043,-.66,2.5)
 layer('sine',.53,9,f*1.015,f,.039,.58,2.1)
 if(Math.random()<.45)foley(pick(['hush','belt','pipe','rain','drip']))
},1000)
