
// The host owns the clock. Send snapshots only on changes; each screen interpolates the countdown.
const roll=n=>Math.floor(Math.random()*n)
const pick=arr=>arr[roll(arr.length)]
const panel=document.createElement('div'),trace=document.createElement('aside'),ghost=document.createElement('div')
panel.id='danger';trace.id='trace';ghost.id='ghost'
panel.hidden=trace.hidden=ghost.hidden=true
document.body.append(trace,ghost,panel)
let hunt=null,deadline=0,heat=0,quiet=0,lastMode=-1,serial=0,lastGlitch=0
const sigils=['◆','▲','●','✚']
function publishHunt(){
 if(hunt)hunt.left=Math.max(0,deadline-performance.now())
 send({danger:hunt,heat})
 showHunt()
}
function receiveHunt(m){
 hunt=m.danger;heat=m.heat;deadline=performance.now()+(hunt?.left||0)
 showHunt()
}
function showHunt(){
 trace.hidden=true
 trace.textContent=heat>77?'● IN THE ROOM':heat>48?'◉ FOOTSTEPS':'◌ LISTENING'
 trace.style.setProperty('--heat',heat+'%')
 panel.hidden=!hunt
 main.inert=dock.inert=tools.inert=!!hunt
 if(!hunt){holding=null;if(panel.childElementCount)panel.innerHTML='';return}
 if(document.activeElement?.matches('input'))document.activeElement.blur()
 mark=null;ghost.hidden=true
 const h=hunt
 let title,body,buttons=''
 if(h.dead){
 holding=null;title='It found you.'
 body='The desktop is still warm. Try again from the last checkpoint.'
 buttons=me?'Waiting for the host…':'<button data-defense="retry">Retry chapter</button>'
 }else if(h.mode===0){
 const who=live?(h.first+h.step)%2:0
 title='Bolt the door'
 body='Match the bright symbol. Take turns.<br>'+names[who]+' · '+(who===me?'Your move':'Wait')+' · '+(h.step+1)+'/5'
 buttons='<div class="runes">'+h.code.map((v,i)=>`<b class="${i===h.step?'now':i<h.step?'done':''}">${sigils[v]}</b>`).join('')+'</div>'+sigils.map((v,i)=>`<button data-defense="${i}" ${who===me?'':'disabled'}><small>${i+1}</small> ${v}</button>`).join('')
 }else if(h.mode===1){
 title='Kill the lights'
 body='Each player must shut off their own glowing monitors.'
 buttons='<div class="screens">'+h.tiles.map((v,i)=>`<button data-defense="${i}" class="${v===me?'lit':''}" ${v!==me?'disabled':''}>${v<0?'·':v===me?'YOU '+(i+1):names[v]}</button>`).join('')+'</div>'
 }else{
 title='Hold your breath'
 body='Press and hold together for two seconds. Don’t let go.'
 buttons=`<button id="hold" data-defense="hold">PRESS &amp; HOLD</button><p id="hands"></p><progress id="breath" max="2000" value="0"></progress>`
 }
 panel.innerHTML=`<div class="panic"><small>STILLWATER / CONNECTION HIJACKED</small><h1>${title}</h1><p>${body}</p>${buttons}${h.dead?'':'<div class="life"><i></i></div><output></output>'}</div>`
}
function startHunt(mode=pick([0,1,2].filter(i=>i!==lastMode)),caughtInHall=false){
 if(me||hunt||hall||!playing||s.ending||(!live&&status!=='Local'))return
 breachAt=0;armedAt=0;lastMode=mode
 const duration=[17500,13500,11500][mode]+(s.level<3?4000:0)
 const tiles=Array.from({length:8},(_,i)=>live?i%2:0)
 for(let i=7;i>0;i--){let j=roll(i+1);[tiles[i],tiles[j]]=[tiles[j],tiles[i]]}
 hunt={id:++serial,mode,duration,step:0,first:roll(2),tiles,code:Array.from({length:5},()=>roll(4)),hands:[false,false],held:0}
 deadline=performance.now()+duration;if(!caughtInHall){effect('knock');publishHunt()}
}
function escapeHunt(){
 if(s.story){hunt=null;publishHunt();return storyMove(({powertrial:'powerout',sealtrial:'postbolt'})[s.beat]||'breathe')}
 s.escapes++;heat=0;quiet=performance.now()+13500;if(roll(3)===0)breachAt=performance.now()+2200
 hunt=null;publishHunt();effect('ping');sync()
}
function caught(){
 hunt.dead=true;publishHunt();effect(pick(['visitor','face']))
}
function defend(who,key,id){
 const h=hunt
 if(!h||h.id!==id||me)return
 if(h.dead){
 if(who===0&&key==='retry'){
 if(s.story){
 hunt=null;publishHunt()
 return storyMove(({powertrial:'circuit',sealtrial:'buttonwall',guard:'hallway'})[s.beat]||'chase')
 }
 const {level,escapes,visits}=s
 s={...fresh(),level,escapes,visits,photo:level>=4?4:0}
 ink=[];hunt=null;heat=0;quiet=performance.now()+18000;publishHunt();sync()
 }
 return
 }
 if(performance.now()>=deadline)return caught()
 if(h.mode===0&&/^[0-3]$/.test(key)&&(!live||who===(h.first+h.step)%2)){
 if(+key===h.code[h.step]){h.step++;effect('switch')}else{deadline-=1300;effect('knock')}
 if(h.step===5)return escapeHunt()
 }else if(h.mode===1&&/^[0-7]$/.test(key)&&h.tiles[key]===who){
 h.tiles[key]=-1;effect('switch')
 if(h.tiles.every(v=>v===-1))return escapeHunt()
 }else if(h.mode===2&&['hold','release'].includes(key)){
 h.hands[who]=key==='hold'
 h.held=h.hands[0]&&(!live||h.hands[1])?performance.now():0
 send({hands:h.hands,id:h.id});return
 }else return
 publishHunt()
}
function defense(k){
 if(!hunt)return
 if(me)send({defense:k,id:hunt.id});else defend(0,k,hunt.id)
}
panel.onclick=e=>{let k=e.target.closest("[data-defense]")?.dataset.defense;if(k&&k!=='hold')defense(k)}
let holding=null
panel.onpointerdown=e=>{
 if(e.target.id!=='hold'||holding!==null||!e.isPrimary||e.button!==0)return
 e.preventDefault();holding=e.pointerId
 e.target.setPointerCapture(e.pointerId);defense('hold')
}
function releaseHold(){
 if(holding===null)return
 holding=null
 if(hunt?.mode===2)defense('release')
}
panel.onpointerup=panel.onpointercancel=panel.onlostpointercapture=e=>{if(e.pointerId===holding)releaseHold()}
window.addEventListener('blur',()=>{if(holding!==null)releaseHold();else if(hunt?.hands[me])defense('release')})
function flicker(type){
 ghost.hidden=false
 ghost.className='glitch'+type
 ghost.innerHTML=[scene(2),'<b>Stillwater Drive</b><br>Unable to eject. Someone is using your files.',scene(3),'<b>'+names[1-s.owner]+' is typing…</b><br>don’t turn around',scene(2),'<b>↖</b><span>Guest 03</span>','<b>Stillwater OS / Recovery</b><br>Restoring a third user…<progress></progress>'][type]
 noise(.28,.055);tone(59,.8,0,.09)
 setTimeout(()=>{ghost.hidden=true},[1800,2900,260,2500,3300,3600,2650][type])
}
function stir(amount){
 if(s.story)return
 if(me||!playing||!s.level||s.ending||hunt||hall||breachAt||(!live&&status!=='Local'))return
 const now=performance.now()
 if(now<quiet)return
 heat=Math.min(100,heat+amount)
 if(heat>=100)return roll(3)===0||!s.visits?startCamera():startHunt()
 if(now-lastGlitch>9000&&heat>23&&roll(100)<(amount>3?52:9)){
 const type=pick([1,3,5,6]);lastGlitch=now;flicker(type);send({glitch:type})
 }
 send({heat});showHunt()
}
setInterval(()=>stir(1.1+s.level*.13+Math.random()*.65),1000)
setInterval(()=>{
 if(!hunt||hunt.dead)return
 const now=performance.now(),left=deadline-now
 if(!me&&left<=0)return caught()
 if(!me&&hunt.held&&now-hunt.held>=2000)return escapeHunt()
 const ratio=Math.max(0,left/hunt.duration)
 panel.style.setProperty('--near',1-ratio)
 panel.querySelector('i').style.width=ratio*100+'%'
 panel.querySelector('output').textContent=(Math.max(0,left)/1000).toFixed(1)+' s'
 if(hunt.mode===2){
 $('#hands').textContent=names.slice(0,live?2:1).map((n,i)=>n+(hunt.hands[i]?' ●':' ○')).join('   ')
 $('#breath').value=hunt.held?now-hunt.held:0
 }
 if(now-(hunt.beat||0)>350+ratio*660){tone(72,.23,0,.105);tone(58,.22,.14,.07);hunt.beat=now}
},65)


window.addEventListener('keydown',e=>{
 if(!playing||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input'))return
 const key=e.key.toLowerCase()
 if(hunt){
 if(key===' '||/^[1-8]$/.test(key))e.preventDefault()
 if(e.repeat||hunt.dead)return
 if(key===' '&&hunt.mode===2)defense('hold')
 if(/^[1-8]$/.test(key)&&hunt.mode!==2)defense(String(+key-1))
 return
 }
 if(s.owner!==me||e.repeat)return
 if(key==='p'&&live)request('pass')
 if(/^[1-5]$/.test(key))request(Object.keys(art)[+key-1])
 if(key===' '&&s.app==='Archive'&&s.level===5){e.preventDefault();request('tune',needle)}
})
window.addEventListener('keyup',e=>{
 if(e.key===' '&&hunt?.mode===2)defense('release')
})
