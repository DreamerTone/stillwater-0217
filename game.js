const $=s=>document.querySelector(s)
const art={
Messages:['#71fa95,#04b942','M3 3h10v1h2v7h-2v1H7l-3 2v-2H2v-2H1V5h2Z'],
Notes:['#ffde5b 26%,white 27%','M1 6h14v1H1zm0 3h14v1H1zm0 3h10v1H1z','#8894b1'],
Photos:['#70caff 50%,#426adf 50%','M0 13l6-7 3 3 2-2 5 6v2H0zM10 1h4v4h-4z'],
Recorder:['#34304a,#030313','M0 7h2v2H0zM3 5h2v6H3zM6 1h2v14H6zM9 4h2v8H9zM12 6h2v4h-2z','#ff465e'],
Archive:['#70d8ff,#1764fa','M1 3h6v2h8v8H1z']
}
function icon(k){let [color,path,fill='white']=art[k];return `<span class="icon" style="background:linear-gradient(${color})"><svg viewBox="0 0 16 16"><path fill="${fill}" d="${path}"/></svg></span>`}
let audio,enabled=false
function tone(freq,duration=.3,delay=0,vol=.05){
 if(!enabled)return
 const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain()
 o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(g).connect(comfortOutput());o.start(t);o.stop(t+duration)
}
$('#sound').onclick=()=>{
 const Engine=window.AudioContext||window.webkitAudioContext
 try{audio??=new Engine()}catch{$('#sound').textContent='Audio unavailable';return}
 enabled=!enabled
 if(enabled){
  if(window.sessionSync&&onBreak()){
   audio.resume().then(()=>{if(onBreak()||!enabled)return audio.suspend()}).catch(()=>{})
   window.sessionSync.chime()
  }else{audio.resume();tone(440);tone(660,.6,.1)}
 }else {silenceFoley();audio.suspend()}
 $('#sound').textContent=enabled?'Sound on':'Sound off'
}


// Both pre-rendered encounters run on the same 20 fps clock as the Blender scene.
const guestFrames=loadTake('f',22)
let flashRun=0
function noise(sec,vol){
 if(!enabled)return
 let b=audio.createBuffer(1,audio.sampleRate*sec,audio.sampleRate),v=b.getChannelData(0)
 for(let i=0;i<v.length;i++)v[i]=(Math.random()-.5)*vol*(1-i/v.length)
 let a=audio.createBufferSource();a.buffer=b;a.connect(comfortOutput());a.start()
}
function fx(id){
 captionCue(id)
 const box=$('#flash')
 if(/^note[0-2]$/.test(id)){tone([220,330,494][+id.at(-1)]);return}
 if(id==='switch'){tone(132,.13);noise(.06,.08);return}
 if(id==='tape')return playTape()
 if(id==='knock'){for(let i of [0,.33,1.4])tone(83,.22,i,.17);return}
 if(id==='ping'){tone(620);tone(775,.4,.11);return}
 if(comfort.calm)return comfortStill()
 const token=++flashRun,active=()=>token===flashRun&&!box.hidden
 box.replaceChildren()
 box.hidden=false
 if(id==='visitor'){
  box.classList.add('guest')
  foley('intake')
  playTake(box,guestFrames,11,'bite',active,()=>{box.replaceChildren();schedule(clear,105)})
  schedule(clear,1450)
 }else{
  box.classList.remove('guest')
  box.innerHTML=scene(3);foley('hit');schedule(clear,460)
 }
 function clear(){
  if(!active())return
  box.hidden=true;box.replaceChildren();box.classList.remove('guest')
 }
}
function scene(i){return `<div class="scene s${i%4}" style="${i>=4?'background-image:url(trip.jpg?v=9)':''}"></div>`}
function button(label,act,cls=''){return `<button class="${cls}" data-act="${act}">${label}</button>`}
const hash=new URLSearchParams(location.hash.slice(1))
const clean=s=>String(s||'').replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,14)
let names=[clean(hash.get('a'))||'Player 1',clean(hash.get('b'))||'Player 2']
const room=hash.get('join'),me=room?1:0
function changedRoom(){
 const incoming=new URLSearchParams(location.hash.slice(1)).get('join')
 if(incoming&&incoming!==room&&(!playing||!live)){
  location.reload()
  return true
 }
 return false
}
window.addEventListener('hashchange',changedRoom)
let peer,conn,live=false,playing=false,invite='',status='',ink=[],timer,mark,attempt=0
const fresh=()=>({...newTasks(),level:0,app:'Messages',owner:0,photo:0,entry:'',error:'',hint:0,big:false,x:0,y:0,scroll:0,ending:'',heard:false,seen:false,lights:327})
let s=fresh()
const main=$('main'),dock=$('nav'),tools=document.createElement('div')
tools.id='tools';tools.className='glass';document.body.append(tools)
const saveKey='stillwater-v2'
function saved(key=saveKey){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function lobby(message=''){
 if(window.padLaunch?.blocked)return
 tools.style.display='none';dock.hidden=true;dock.style.display='none'
 $('#clock').innerHTML='<div>Friday, October 13</div>2:17'
 main.innerHTML=`<article class="glass"><div class="bar">◈ &nbsp; Stillwater &nbsp; / &nbsp; Guest access</div><section>
 <h1>Stillwater</h1><p>One night. Two desktops. Somebody else has a copy of your conversation.</p>
 ${me?'':`<select id="mode" aria-label="Game mode"><option value="long">The Long Night · 45–60 min</option><option value="story">Original short story</option><option value="classic">Survival · Puzzle mode</option></select><div class="row"><label>You<input id="one" maxlength="14" value="${names[0]}"></label><label>Friend<input id="two" maxlength="14" value="${names[1]}"></label></div>`}
 <div class="actions">${me?button('Join as '+names[1],'join','primary'):button('Host online','host','primary')+button('Share one device','solo')}
 ${me?'':'<label id="resumeBox" hidden></label>'}</div>
 <p id="feedback">${message}</p><small>Psychological horror • Sudden images and sounds<br>Voice call optional. Sound starts off.</small></section></article>`
 window.resumeLabel?.()
 window.mountKeepsakes?.()
 window.mountWelcome?.()
}
// Keep each WebRTC message small enough for tablet data channels.
// PeerJS limits a JSON packet to 16,300 encoded bytes. Allow for
// punctuation, multi-byte characters and the envelope around each part.
const partSize=5000
let chunks=[]
// A connection starts with a regular save. Older guests never acknowledge
// a revision, so they continue to receive complete, compatible snapshots.
const storyLists=['log','files','route']
let storyWire
function resetStoryWire(){
 clearTimeout(storyWire?.timer)
 storyWire={rev:0,ack:0}
}

function packStory(m){
 const w=storyWire, state=m.state
 const fields=Object.keys(state)
 // Keep serialized values because the host mutates arrays and flags in place.
 const values=Object.fromEntries(fields.map(k=>[k,JSON.stringify(state[k])]))
 const lengths=storyLists.map(k=>state[k].length)
 const base=w.rev
 const rev=++w.rev
 let packet={...m,storyRev:rev}
 if(base && w.ack===base && Object.keys(w.values).every(k=>values[k]!==undefined)){
  const changes={}, append={}
  let valid=true
  for(const k of fields){
   if(values[k]===w.values[k])continue
   const i=storyLists.indexOf(k)
   if(i<0){changes[k]=state[k];continue}
   const n=w.lengths[i]
   // Rewinds and any edits to old entries require a new snapshot.
   if(lengths[i]<n || JSON.stringify(state[k].slice(0,n))!==w.values[k]){
    valid=false
    break
   }
   append[k]=state[k].slice(n)
  }
  if(valid)packet={storyRev:rev,storyBase:base,changes,append,names:m.names,ink:m.ink}
 }
 w.values=values
 w.lengths=lengths
 clearTimeout(w.timer)
 // A lost final patch must recover even if neither player can act again.
 // An outstanding update also forces the very next send to be a full save.
 if(w.ack)w.timer=setTimeout(()=>{
  if(w===storyWire && w.rev===rev && w.ack!==rev && conn?.open)send({state:s,names,ink})
 },3000)
 return packet
}

function receiveStory(m){
 const w=storyWire
 if(!me){
  if(m.storyAck===w.rev){
   clearTimeout(w.timer)
   w.ack=w.rev
  }
  return false
 }
 if(!Number.isSafeInteger(m.storyRev)||m.storyRev<=w.rev)return false
 if(m.storyBase!==undefined){
  if(!w.raw||w.rev!==m.storyBase||!m.changes||!m.append)return false
  m.state={...w.raw,...m.changes}
  for(const k of storyLists){
   if(!Object.hasOwn(m.append,k))continue
   if(!Array.isArray(m.append[k])||!Array.isArray(w.raw[k]))return false
   m.state[k]=w.raw[k].concat(m.append[k])
  }
 }
 if(!m.state?.story||!Array.isArray(m.names))return false
 // Keep the wire copy separate from the guest's sanitized, interactive view.
 w.raw=m.state
 w.rev=m.storyRev
 send({storyAck:w.rev})
 return true
}

function send(m){
 if(!conn?.open)return
 if(!m.state){
  if(m.clear||m.pos||m.scroll!=null)m.inkPage=inkPage()
  conn.send(m);return
 }
 if(!me&&m.state.story)m=packStory(m)
 const body=JSON.stringify(m)
 if(body.length<partSize){conn.send(m);return}
 for(let i=0;i<body.length;i+=partSize)conn.send({index:i/partSize,part:body.slice(i,i+partSize),first:i===0,last:i+partSize>=body.length})
}
function start(){
 if(window.padLaunch?.blocked)return
 if(!me){
 names=[clean($('#one').value)||names[0],clean($('#two').value)||names[1]]
 const mode=$('#mode').value,story=mode!=='classic',long=mode==='long'
 const checkpoint=$('#resume')?.checked?saved(long?'stillwater-long':story?'stillwater-story':saveKey):null
 s={...(story?beginStory(long):fresh()),...checkpoint,pair:[...names],owner:0,untimed:long&&comfort.untimed}
 if(checkpoint&&s.story)recoverStory()
 if(long)window.bookmarkNight?.()
 }
 playing=true;tools.style.display='';dock.style.display='';dock.hidden=false;render();if(!me&&status==='Local')resumeOutbox()
}
function network(){
 if(window.padLaunch?.blocked)return
 if(live||conn)return
 const n=++attempt
 peer?.destroy()
 conn=null;chunks=[];invite=''
 status='Connecting…'
 window.connectionUI?.begin()
 const fail=error=>{
 if(n!==attempt||live||status==='Offline')return
 clearTimeout(timer);invite=''
 status='Offline'
 const message=window.connectionUI?.failed(error)
 if(me&&!playing)lobby(message||'Could not connect. Check the host is online and try again.')
 else toolbar()
 }
 try{peer=new Peer()}catch(error){return fail(error)}
 const p=peer
 clearTimeout(timer);timer=setTimeout(fail,18000)
 // A signaling outage does not end an established data channel.
 // Without a signaling connection the old invite cannot accept a guest.
 let restoreTimer,roomId,restores=0
 function restoreRoom(error){
  if(n!==attempt||p.open||restoreTimer)return
  if(me||!roomId||p.destroyed||!p.disconnected||restores>=3)return fail(error)
  // Recover the host's signaling seat without replacing the active data channel.
  restoreTimer=setTimeout(()=>{
   restoreTimer=null
   if(n!==attempt||p.open||p.destroyed)return
   try{p.reconnect()}catch{fail(error);return}
   restoreTimer=setTimeout(()=>{
    restoreTimer=null
    if(n===attempt&&!p.open)restoreRoom()
   },6500)
  },[750,1800,3500][restores++])
 }
 p.on('error',error=>{if(me)fail(error);else if(!p.open)restoreRoom(error)})
 p.on('disconnected',restoreRoom)
 p.on('open',id=>{
 if(n!==attempt||status==='Offline'&&!roomId)return
 clearTimeout(restoreTimer);restoreTimer=null;restores=0
 roomId=id
 if(live)return
 if(me){attach(p.connect(room,{reliable:true,serialization:'json'}));return}
 clearTimeout(timer)
 invite=location.href.split('#')[0]+'#'+new URLSearchParams({join:id,a:names[0],b:names[1]})
 status='Waiting';toolbar()
 })
 p.on('connection',c=>{if(me||live||n!==attempt)c.close();else attach(c)})
 function attach(c){
 let iceTimer,firstStateTimer
 c.on('iceStateChanged',state=>{
  clearTimeout(iceTimer)
  // Give network changes a grace period. PeerJS leaves disconnected
  // channels open until ICE fails, which can keep a sleeping tablet's seat.
  if(state==='disconnected')iceTimer=setTimeout(()=>{
   if(c===conn&&c.peerConnection?.iceConnectionState==='disconnected')c.close()
  },15000)
 })
 c.on('open',()=>{
 if(n!==attempt||live||status==='Offline')return c.close()
 clearTimeout(timer);resetStoryWire();conn=c;live=true;status='Online'
 if(me)firstStateTimer=setTimeout(()=>{if(c===conn)c.close()},15000)
 if(!me){
 if(s.story){if(!s.ending){recoverStory();s.owner=storyPage().who}render()}
 send({state:s,names,ink});publishHunt();toolbar();tone(550);resumeOutbox()
 }
 window.sessionSync?.joined()
 })
 c.on('data',m=>{
 if(c!==conn||!live||!m)return
 if(me&&typeof m.part==='string'){
 if(m.first)chunks=[]
 if(chunks.length>128||m.part.length>8000)return
 if(m.index!==undefined&&m.index!==chunks.length){chunks=[];return}
 chunks.push(m.part)
 if(!m.last)return
 try{m=JSON.parse(chunks.join(''))}catch{return}
 chunks=[]
 }
 if((m.storyRev!==undefined||m.storyAck!==undefined)&&!receiveStory(m))return
 if(window.sessionSync?.receive(m))return
 if(me&&'intrusion' in m){displayDraft(m.intrusion);return}
 if(!me&&m.lineAct){operateLine(1,m.lineAct,m.beat,m.phase);return}
 if(!me&&draft&&m.allowDraft===draft.id&&draft.who===1){settleDraft(false);return}
 if(!me&&draft&&m.blockDraft===draft.id&&draft.who===1){settleDraft(true);return}
 if(!me&&Number.isInteger(m.pick)&&m.beat===s.beat){collectPick(1,m.pick);return}
 if(window.mugPacket?.(m)||window.focusPacket?.(m)||window.cardsPacket?.(m))return
 if(m.beat===s.beat&&Number.isFinite(m.scrubTo)&&s.owner!==me){scrub(m.scrubTo);return}
 if(me&&m.shadow){otherPointer(m.shadow);return}
 if(me&&m.privateTail&&m.privateTail===s.beat){privateLineTail();return}
 if(me&&m.cue){foley(m.cue);return}
 if(me&&m.fracture){fracture(m.fracture);return}
 if(me&&m.state){clearTimeout(firstStateTimer);window.connectionUI?.synced();if(!playing||m.state.beat!==s.beat||m.state.ending!==s.ending)clearVote();names=m.names.map(clean)
 // Keep saved or transmitted story lines as plain text inside the markup.
 s=JSON.parse(JSON.stringify(m.state).replaceAll('<','&lt;').replaceAll('>','&gt;'))
 for(let k of ['app','entry','error'])s[k]=String(s[k]).replace(/[<>&"']/g,'');ink=m.ink||[];if(!playing)start();else render();return}
 if(me&&'cam' in m){hall=m.cam;paintCamera();return}
 if(me&&Number.isInteger(m.strike)){strike(m.strike);return}
 if(!me&&m.bolt)return latch(1,m.bolt,m.step)
 if(me&&'danger' in m)return receiveHunt(m)
 if(me&&'heat' in m){heat=m.heat;showHunt()}
 if(me&&Number.isInteger(m.glitch)&&!hunt)flicker(m.glitch)
 if(me&&m.hands&&hunt?.id===m.id){hunt.hands=m.hands;hunt.held=m.hands.every(Boolean)?gameNow():0}
 if(!me&&m.defense)return defend(1,m.defense,m.id)
 if(Number.isFinite(m.needle)&&s.owner!==me)remoteNeedle=m.needle
 if(!me&&m.act&&!['storyRestart','storyNew','confirmNew'].includes(m.act)&&s.owner===1&&(!s.story||m.beat===s.beat))action(m.act,m.value)
 if(m.inkPage!==undefined&&m.inkPage!==inkPage())return
 if(m.stroke)receiveInk(m)
 if(m.clear){ink=[];paint()}
 if(me&&m.fx)fx(m.fx)
 if(m.edit!==undefined&&s.owner!==me)edit(m.edit)
 if(Array.isArray(m.pos)&&s.owner!==me)position(...m.pos)
 if(m.scroll!=null&&s.owner!==me)followInkScroll(m.scroll)
 })
 c.on('close',()=>{
 clearTimeout(iceTimer);clearTimeout(firstStateTimer)
 if(c!==conn||n!==attempt)return
 resetStoryWire();conn=null;chunks=[];live=false
 status=me||!p.open?'Offline':'Waiting'
 if(!p.open)invite=''
 if(changedRoom())return
 window.connectionUI?.lost()
 if(me&&!playing)return lobby('The connection closed. Check the host is online and try again.')
 dropDraft();clearVote();clearCamera();hunt=null;heat=0;showHunt();s.owner=0;render()
 window.sessionSync?.offline()
 })
 c.on('error',fail)
 }
}
// Resume only audio the player explicitly enabled before switching apps.
document.addEventListener('visibilitychange',()=>{
 if(!onBreak()&&!document.hidden&&enabled&&audio&&audio.state!=='running')audio.resume().catch(()=>{})
})
function toolbar(){
 const guard=hall&&live?names[hall.latched?1-hall.watch:hall.watch]+(hall.latched?' cuts the feed':' acts first'):''
 const both=joint()||(live&&window.cupsActive?.()&&!canLeaveMugs())||(live&&window.atTimecards?.()&&!canLeaveCards())
 const player=names[!live&&s.story&&!s.ending?storyPage().who:s.owner]
 tools.innerHTML=`<span>${live?'● ':''}${status} · ${guard||(both?(s.beat==='fixshift'?'Both open':'Both choose'):player+' controls')}</span>`+
 (live?(!both&&!hall&&s.beat!=='borrowed'&&s.owner===me&&(!s.story||(!s.ending&&storyPage().app!=='Messages'))?button('Pass','pass'):'')+button('Clear ink','clear'):
 status==='Waiting'?button('Invite','invite'):status==='Offline'?button('Retry','retry'):'')
 inkTools()
 window.connectionUI?.update()
 window.sessionSync?.update()
}
function saveSession(key){
 s.savedAt=Date.now()
 delete s.saveFailed
 try{localStorage.setItem(key,JSON.stringify(s))}
 catch{delete s.savedAt;s.saveFailed=true}
}
window.saveLabel=()=>{
 if(s.browsing)return 'Chapter preview · Your first new choice replaces later alternate chapters.'
 if(s.saveFailed)return 'Save failed. Keep this game open. Check browser storage on the host.'
 if(s.bookFailed)return 'The host could not save chapter bookmarks.'
 if(!s.savedAt)return s.route?.length||s.ending?'Loaded from the host’s save':'Progress saves after your first move.'
 return (live?'Saved on host · ':'Saved · ')+new Date(s.savedAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
}
let warned=false
function sync(){s.pair=[...names];saveSession(saveKey);send({state:s,names,ink});render()}
function effect(id){fx(id);send({fx:id})}
lobby()


const titles=['The guest book','Fragmented memory','The answering machine','Motion detected','Under the house','Jam the signal','Eject disk']
const hints=[
 ['Open Photos. Find the earliest shot and use its time.','The dock was first. Type 1842 in Archive.'],
 ['Swap the nine pieces in Archive. The dock should point at the sun.','Check the 18:42 original in Photos. The red boat goes on the right.'],
 ['Watch Recorder when you press Play. High lights mean high notes.','Use the replay and write down each pitch. Enter all five in Archive.'],
 ['Find the new picture in Photos. Click where someone is standing.','Select 02:16 and click the eyes inside the doorway.'],
 ['In Archive, grab the left fuse first. Then cross at the top.','Go down column three. Cross to column five at the bottom. Go up, then right.'],
 ['Press Lock frequency as the white line crosses the green band.','Watch it bounce once. Aim just inside the leading edge of green.'],
 ['Switches only affect the four directions, never diagonals.','Reset. Press top left, top right, center, bottom middle.']
]
const photos=[[1,'19:36','Living room'],[4,'18:42','Dock'],[0,'19:04','From the boat'],[5,'19:18','Tool shed'],[2,'02:16','Motion • Living room'],[6,'02:17','Remote login']]
function content(){
 if(s.story)return storyView()
 const l=s.level,a=names[0],b=names[1],p=photos[s.photo]
 const thread=[
 [a,'found the old memory card :)',b,'please tell me you got the one of the lake',a,'yeah. the backup wants the time of the first picture. try Photos → Archive'],
 [b,'that red canoe was full of spiders',a,'you still got in',b,'the dock picture just split into pieces. put it back together in Archive.'],
 [a,'is that your phone ringing?',b,'mine’s in the car',a,'it’s coming from inside the wall. listen to Recorder.'],
 ['Stillwater Home','Motion detected at 02:16. One new photo.',b,'we left at eight.',a,'zoom in. mark the person so i know you see it too.'],
 [b,'there was no basement.',a,'the blue screen is running a floor plan. open Archive. you move us, i’ll watch the stairs.',b,'why is there a live copy of our desktop down there?'],
 [b,'i can hear my own voice on the wall phone.',a,'it’s a few seconds ahead of you.',b,'then don’t listen to what i say next. jam the signal in Archive.'],
 ['Unknown','I know which of you is holding the mouse.',a,'i didn’t write that',b,'the light on the card reader is still on. check Notes before you eject.']
 ][l]
 const notes=[
 'Friday packing list\n\n✓ Camera\n✓ Two towels\n✓ Spare card\n\nBackup PIN = first photo time, 24-hour clock. No punctuation.',
 'Disk repair\n\nSwap the pieces in Archive. Use the dock photo as a reference.\n\nEvery time we open another app it hears the click. Watch the meter.',
 'Voicemail lock\n\nThe three rows of the tape show pitch. Ignore the gaps. Tap the matching keys in Archive, left to right.',
 'Camera instructions\n\nOpen the most recent image. Tap the intruder to tag the motion. Annotations help you aim. Only the spotlight can tag.',
 'Maintenance tunnel\n\nArrow keys move the dot. Each fuse passes control. Trace a route around the broken floor for your partner.',
 'Emergency radio\n\nLock the needle when it crosses green. Missing makes noise. I can hear the static in the next room.',
 'Unsent · '+b+'\n\nIt copies us one reply at a time. If we keep the pictures, it gets to come home. I can live without the pictures.\n\nCan you?'
 ]
 if(s.app==='Archive'&&[1,4,5].includes(l))return taskView()
 if(s.app==='Messages')return `<small>Recovered thread · ${l+1} / 7</small>`+thread.map((t,i)=>i%2?`<div class="bubble ${thread[i-1]===a?'mine':''}"><small>${thread[i-1]}</small><br>${t}</div>`:'').join('')
 if(s.app==='Notes')return '<div class="sheet">'+notes[l]+'</div>'
 if(s.app==='Photos')return `<div class="photo">${scene(p[0])}</div><p>${p[1]} · ${p[2]}</p><div class="choices">${photos.slice(0,l>=4?6:l>=3?5:4).map((q,i)=>button(q[1],'photo'+i,s.photo===i?'primary':'')).join('')}</div><div id="feedback">${s.error}</div>`
 if(s.app==='Recorder'&&l<2)return '<h2>Recorder</h2><p>Scanning memory card…</p><small>No audio recovered yet.</small>'
 if(s.app==='Recorder')return `<h2>Wall phone</h2><small>Incoming · 02:09 · 00:04</small><div class="track">${s.melody.map((v,i)=>`<i style="bottom:45%;left:${10+i*18}%"></i>`).join('')}</div>${button('▶  Play tape','play','primary')}<p></p><small>${'Watch the height of each pulse. Low, middle or high.'}</small>`
 if(l===6&&s.lights&&s.app==='Archive')return `<small>REMOTE ACCESS · 03 USERS</small><h2>Cut the power</h2><p>Turn off all nine lights. Each switch flips itself and its direct neighbors. In pairs, take turns.</p><div class="grid">${Array.from({length:9},(_,i)=>button(s.lights&(1<<i)?'◆':'·','lamp'+i,s.lights&(1<<i)?'lit':'')).join('')}</div>${button('Reset switches','power')}`
 if(s.app==='Help'&&l===6&&!s.lights)return '<h2>Eject disk</h2><p>Read the last note, then decide whether to keep the photos in Archive.</p>'
 if(s.app==='Help')return `<h2>${titles[l]}</h2><p>Open apps from the dock. Read Messages and Notes, inspect Photos and Recorder, then unlock Archive. Pass gives the other player control. While watching, tap to mark a dot or drag to draw. Use the keypad and arrows on screen. Hold the Pencil tip down for breath attacks. When Hall 03 opens, the watcher taps Lock door. The other player taps Cut feed. Your names show whose turn it is. Solo players do both. During attacks, both players act. Follow the red screen.</p><p>Keyboard · 1–5 open apps, P passes control, arrows move, Space locks a frequency. During attacks, use the numbered keys or hold Space.</p><p>${hints[l].slice(0,s.hint).join('<br>')}</p>${s.hint<2?button('Reveal hint','hint'):''} ${button('Restart…','reset')}`
 if(s.app==='Restart')return '<p>Erase this checkpoint for both players?</p>'+button('Start over','confirm')+' '+button('Cancel','Help')
 if(s.app==='Ending')return scene(s.ending==='keep'?6:7)+`<h2>${s.ending==='keep'?'Three guests':'Morning'}</h2><p>${s.ending==='keep'?a+' and '+b+' saved six photographs. At dawn a seventh appears. It shows the backs of your heads, lit by the same blue screen.':a+' and '+b+' reach the dock at sunrise. Across the water there’s a clearing where the cabin stood. In the silence, one of you laughs. The echo gets it right this time.'}</p><small>Ending ${s.ending==='keep'?1:2} of 2</small><div class="actions">${button('Revisit choice','again')+button('New game','confirm')}</div>`
 const labels=l===2?['Low','Middle','High']:null
 let form=''
 if(l===3)form=button('Inspect motion photo','photo4','primary')
 else if(l===6)form='<div class="actions">'+button('Keep the photographs','keep')+button('Leave them behind','leave')+'</div>'
 else if(labels)form=`<p class="sequence">${s.entry.split('').map(i=>labels[+i]).join(' · ')||'—'}</p><div class="choices">${labels.map((v,i)=>button(v,'key'+i)).join('')}${button('Undo','undo')}</div>`
 else form=`<input id="entry" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="HHMM" value="${s.entry}"><div class="pinpad">${Array.from('1234567890',n=>button(n,'digit'+n)).join('')}${button('⌫','erase')}</div>`
 return `<small>RESTORE &nbsp; 0${l+1} / 07</small><h2>${titles[l]}</h2><p>${['Enter the time of the first photo.','','Repeat the tape melody.','Tag the intruder in Photos.','','','One copy remains on this device.'][l]}</p>${form}<div id="feedback">${s.error}</div>${l!==3&&l!==6?button('Unlock','unlock','primary'):''}`
}


let previousApp=''
function render(){
 if(!warned&&(s.saveFailed||s.bookFailed)){
  warned=true
  screenNotice.textContent=window.saveLabel()
  screenNotice.hidden=false
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>screenNotice.hidden=true,7800)
 }
 prepareArt(s);paintLine();window.besideYou?.()
 showHunt()
 mark=null
 if(s.story&&!ghost.hidden)ghost.hidden=true
 toolbar()
 document.body.classList.toggle('duo',!!joint())
 document.body.classList.toggle('long',!!s.long)
 let t=s.long?timeFor(s):s.story?['2:17','2:39','3:03','3:44','4:56','6:11'][s.chapter]:['2:17','2:18','2:19','2:20','2:21','2:22','2:17'][s.level]
 $('#time').textContent=t+' AM';$('#clock').innerHTML='<div>Friday, October 13</div>'+t
 $('#lake').style.filter=s.ending?'none':`brightness(${1-s.level*.09}) hue-rotate(${s.level*5}deg)`
 document.body.classList.toggle('watching',s.owner!==me)
 dock.innerHTML=Object.keys(art).map(k=>`<button title="${k}" aria-label="${k}" data-act="${k}" class="${s.app===k?'active':''} ${s.story&&!s.ending&&storyPage().app===k?'guide':''}">${icon(k)}</button>`).join('')
 main.innerHTML=s.app?`<article class="glass ${s.big?'big':''}"><div class="bar"><div class="lights"><button aria-label="Close" data-act="close"></button><button aria-label="Minimize" data-act="close"></button><button aria-label="Zoom" data-act="zoom"></button></div>${s.app}</div><section>${content()}</section><canvas width="1000" height="1000"></canvas></article>`:''
 if(!s.app)return
 if(previousApp===s.app)$('article').style.animation='none';previousApp=s.app;position(s.x,s.y);paint();scrollToPart(s.scroll);mountInk()
 $('section').onscroll=e=>{
 if(s.owner!==me)return
 let el=e.target;s.scroll=el.scrollTop/Math.max(1,el.scrollHeight-el.clientHeight);send({scroll:s.scroll})
 }
 if(s.story){
 const pane=$('section')
 if(s.long)nightRender()
 if(!s.history&&!s.ending&&s.app==='Messages'&&storyPage().app==='Messages')pane.scrollTop=pane.scrollHeight
 if(!live&&status!=='Local'){
 pane.innerHTML='<div class="waitFor">Waiting for your friend. '+(me?'Reconnect to the host.':'Tap Invite when it appears above, then send the link to '+names[1]+'.')+'</div>'
 }
 }
 window.mountFocus?.()
 window.mountCards?.()
 window.mountMugs?.()
 window.mountLayout?.()
 window.mountGallery?.()
 window.mountGuide?.()
 window.mountJournal?.()
 window.mountKeepsakes?.()
 window.mountTarget?.()
 window.focusStoryStep?.()
 if($('#entry'))$('#entry').oninput=e=>{edit(e.target.value);send({edit:s.entry})}
}
function position(x,y){
 s.x=Math.max(-.45,Math.min(.45,+x||0));s.y=Math.max(-.45,Math.min(.45,+y||0))
 let el=$('article');if(!el)return
 el.style.transform='';let r=el.getBoundingClientRect(),area=main.getBoundingClientRect()
 el.style.transform=`translate(${Math.min(innerWidth-r.right,Math.max(-r.left,s.x*innerWidth))}px,${Math.max(area.top-r.top,Math.min(area.bottom-r.bottom,s.y*innerHeight))}px)`
}
window.onresize=()=>position(s.x,s.y)
function scrollToPart(v){s.scroll=v;let el=$('section');if(el)el.scrollTop=v*(el.scrollHeight-el.clientHeight)}
function edit(v){s.entry=String(v).replace(/[^a-z0-9]/gi,'').slice(0,8);if($('#entry'))$('#entry').value=s.entry}
function openApp(k){s.app=k;s.x=s.y=s.scroll=0;s.error='';ink=[]}
function next(){
 s.level++;if(s.level===1)quiet=gameNow()+7000;s.entry='';s.hint=0;openApp('Messages')
 effect(s.level===3?'knock':'ping')
 if(live)s.owner=1-s.owner
 if(s.level===3||s.level===6){
 const target=s.level
 schedule(()=>{if(s.level>=target&&!hunt&&!s.ending&&gameNow()>quiet&&!hall&&!breachAt)startHunt()},3400)
 }
}
function action(a,v){
 if(onBreak())return
 if(s.line||hunt||typeof a!=='string')return
 if(hall&&['keep','leave'].includes(a))return
 if(draft){if(queuedReply===null&&/^reply[0-2]$/.test(a))queuedReply=+a.at(-1);return}
 if(!s.story)observeOpen(a)
 if(s.story){if(live||status==='Local')storyHandle(a);return}
 if(!s.ending&&taskAction(a,v))return
 if(!s.ending&&(Object.hasOwn(art,a)||/^photo[0-5]$/.test(a)))stir(4+roll(9))
 if(hunt)return
 if(s.ending&&!['again','confirm','pass','zoom'].includes(a))return
 if(a==='pass'&&live)s.owner=1-s.owner
 else if(/^lamp[0-8]$/.test(a)&&s.level===6&&s.lights){
  s.lights^=[11,23,38,89,186,308,200,464,416][+a.at(-1)]
  if(live)s.owner=1-s.owner
  effect(s.lights?'switch':'knock');ink=[];s.hint=0
 }
 else if(a==='power')s.lights=327
 else if(a==='zoom'){s.big=!s.big;s.x=s.y=0;ink=[]}
 else if(Object.hasOwn(art,a)||a==='Help')openApp(a)
 else if(a==='close')openApp('')
 else if(a==='hint')s.hint=Math.min(2,s.hint+1)
 else if(a==='reset')openApp('Restart')
 else if(a==='confirm'){clearCamera();s=fresh();ink=[];heat=0;quiet=0;publishHunt()}
 else if(a==='again'){s.ending='';openApp('Archive')}
 else if(/^photo[0-5]$/.test(a)){
  let i=+a.at(-1);if(i>3&&s.level<i-1)return
  s.photo=i;openApp('Photos')
  if(i===5&&!s.seen){s.seen=true;schedule(()=>{if(!hunt&&!hall&&!s.ending)effect('visitor')},1250)}
 }
 else if(a==='tag'&&s.level===3&&s.photo===4){
  if(v){next();if(!hall)effect('face')}else s.error='No movement here. Try the doorway.'
 }
 else if(a==='play'){effect('tape');s.heard=true}
 else if(/^key[0-3]$/.test(a)){
  if(s.entry.length>=([4,3,5,0,5,1][s.level]||5))s.entry=''
  s.entry+=a.at(-1);s.error=''
  if(s.level===2)effectPitch(+a.at(-1))
 }
 else if(a==='undo'){s.entry=s.entry.slice(0,-1);s.error=''}
 else if(a==='unlock'){
  if((s.level===0&&s.entry==='1842')||(s.level===2&&s.entry===s.melody.join('')))next()
  else{stir(13);s.error='No match. Help has a clue.';s.entry='';effect('knock')}
 }
 else if(s.level===6&&!s.lights&&['keep','leave'].includes(a)){if(!s.escapes){if(!live&&status!=='Local'){s.error='Invite your partner to finish.';sync();return}startHunt();return} clearCamera();s.ending=a;openApp('Ending');if(a==='keep')effect('visitor');else effect('ping')}
 sync()
}
function effectPitch(i){effect('note'+i)}
function request(a,v){
 if(onBreak())return
 if(!playing||s.owner!==me||hunt||s.line)return
 if(draft&&/^reply[0-2]$/.test(a)){
 const pane=$('.storyActions')
 if(pane)pane.innerHTML='<small>Waiting for the outbox…</small>'
 }
 if(me)send({act:a,value:v,beat:s.beat});else action(a,v)
}
document.onclick=async e=>{
 if(window.padLaunch?.blocked)return
 const a=e.target.closest('[data-act]')?.dataset.act
 if(a==='host'||a==='solo'){
 const resume=$('#resume')
 if(resume&&!resume.checked&&!confirm('Start over in this mode? Your first move will replace the previous save and its chapter bookmarks.'))return
 status=a==='solo'?'Local':'Connecting…';start();if(a==='host')network();return}
 if(a==='join'){if(status==='Connecting…'||live)return;$('#feedback').textContent='Connecting…';network();return}
 if(a==='retry'){if(status==='Offline'&&!changedRoom())network();return}
 if(window.connectionUI&&(a==='invite'||a==='copyInvite'))return window.connectionUI.inviteFriend(a==='invite')
 if(a==='invite'){try{await navigator.clipboard.writeText(invite);e.target.textContent='Copied!'}catch{prompt('Copy this link',invite)}return}
 if(a==='clear'){ink=[];paint();send({clear:true});return}
 if(a&&(a==='erase'||/^digit[0-9]$/.test(a))&&s.owner===me&&!hunt&&$('#entry')){
 edit(a==='erase'?s.entry.slice(0,-1):(s.entry+a.at(-1)).slice(0,4));send({edit:s.entry});return
 }
 if(a)request(a,a==='tune'?needle:undefined)
 if(e.target.closest('.photo')){
 let r=e.target.closest('.photo').getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
 request('tag',x>.44&&x<.55&&y>.33&&y<.78)
 }
}
$('#help').onclick=()=>request('Help')
window.addEventListener('resize',()=>{
 if(playing&&s.app)requestAnimationFrame(()=>position(s.x,s.y))
})
document.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='entry')request('unlock');if(e.key==='Escape')request('close')}
setInterval(()=>{
 if(onBreak())return
 if(!enabled||!playing||s.long||s.ending||hall||breachAt||$('#strike'))return
 const pitch=[98,110,82,55,49,46,41][s.level]
 tone(pitch,5,0,.018);tone(pitch*1.505,4,.35,.012)
 if(s.level>=3){tone(pitch*2.03,3,.8,.013);noise(2,.007)}
},4600)
