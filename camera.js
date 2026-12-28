
// Host schedules all intrusions. The pane never takes over the spotlight.
const camera=document.createElement('aside')
camera.id='camera'
camera.hidden=true
document.body.append(camera)
const still=new Image()
still.src='hall.png'
let hall=null,stageUntil=0,armedAt=0,sequence=0,scareRun=0
let lastVisit=0,firstOpen=0,breachAt=0,lastAmbush=-1
function corridor(n){return `<div class="scene corridor s${n}"></div>`}
function paintCamera(){
 camera.hidden=!hall
 document.body.classList.toggle('breach',!!hall&&hall.frame===2)
 if(!hall){camera.innerHTML='';return}
 const {frame,watch,latched}=hall
 const actor=latched?1-watch:watch
 const yours=!live||actor===me
 const instruction=latched?'Cut feed':'Lock door'
 camera.innerHTML=`<div class="camTop"><i></i> HALL / 03 <span>${frame?'LIVE':'02:17'}</span></div>${corridor(frame)}${frame?`<button ${yours?'':'disabled'}>${yours?instruction:names[actor]+' · '+instruction}</button>`:'<div class="camIdle">Motion recording</div>'}`
}
function shareCamera(){
 paintCamera();send({cam:hall})
}
function clearCamera(){
 hall=null;armedAt=0;firstOpen=0;breachAt=0;lastVisit=performance.now()
 if(me)paintCamera();else shareCamera()
}
function startCamera(){
 if(me||hunt||hall||s.ending||!playing||(!live&&status!=='Local'))return
 hall={id:++sequence,watch:1-s.owner,frame:0,latched:false}
 armedAt=0;stageUntil=performance.now()+2400+roll(3600)
 shareCamera()
}
function latch(who,id,step){
 if(!hall||me||hall.id!==id||!hall.frame||step!==hall.latched)return
 if(live&&who!==(step?1-hall.watch:hall.watch))return
 if(!step){
 hall.latched=true;hall.frame=1;stageUntil=performance.now()+7200
 effect('switch');shareCamera()
 }else{
 s.escapes++;s.visits=(s.visits||0)+1;heat=0
 clearCamera();quiet=performance.now()+10000
 if(s.story){effect('switch');storyMove('after');return}
 effect('switch');sync()
 if(s.visits===1||roll(3)===0)breachAt=performance.now()+1700+roll(3800)
 }
}
camera.onclick=e=>{
 if(!hall||!e.target.closest('button'))return
 if(me)send({bolt:hall.id,step:hall.latched})
 else latch(0,hall.id,hall.latched)
}
function observeOpen(a){
 if(me||s.ending||hunt||!playing||(!live&&status!=='Local'))return
 if(!Object.hasOwn(art,a)&&!/^photo[0-5]$/.test(a)&&a!=='close')return
 const now=performance.now()
 if(hall){
 if(!hall.latched&&hall.frame===0)stageUntil=Math.min(stageUntil,now+350)
 return
 }
 if(breachAt&&now>=breachAt){
 breachAt=0;ambush();return
 }
 if(!firstOpen)firstOpen=now
 if(!s.visits&&!armedAt&&now>=quiet)armedAt=now+4500+roll(5500)
 if(s.visits&&now>quiet&&now-lastVisit>17000&&roll(5)===0)startCamera()
}
function ambush(){
 const kind=pick([0,1,2].filter(k=>k!==lastAmbush))
 lastAmbush=kind;quiet=performance.now()+5700
 send({strike:kind});strike(kind)
}
function strike(kind){
 const run=++scareRun
 const layer=document.createElement('div')
 layer.id='strike';document.getElementById('strike')?.remove()
 document.body.append(layer)
 const rect=$('article')?.getBoundingClientRect()
 if(rect&&kind!==2)Object.assign(layer.style,{left:rect.x+'px',top:rect.y+'px',width:rect.width+'px',height:rect.height+'px'})
 const later=(ms,fn)=>setTimeout(()=>{if(run===scareRun)fn()},ms)
 const cover=()=>layer.removeAttribute('style')
 const frame=n=>layer.innerHTML=corridor(n)
 const impact=()=>{noise(.57,.26);tone(99,.7,0,.18);tone(397,.5,0,.055)}
 if(kind===0){
 frame(0);later(520,()=>frame(1));later(1330,()=>{frame(2);cover();impact()})
 later(1480,()=>frame(3));later(2060,()=>layer.innerHTML='');later(2580,()=>layer.remove())
 }else if(kind===1){
 layer.innerHTML=`<div class="recover">Restoring <b>${names[1-s.owner]}</b>…<br>1 of 2</div>`
 later(1070,()=>{cover();layer.remove();fx('visitor')})
 }else{
 layer.innerHTML=`<div class="recover">${names[s.owner]} is sharing this desktop with 3 guests.</div>`
 later(910,()=>layer.innerHTML='');later(1980,()=>{frame(3);impact()})
 later(2410,()=>layer.remove())
 }
}
setInterval(()=>{
 if(me||!playing||hunt||s.ending||(!live&&status!=='Local'))return
 const now=performance.now()
 if(!hall){
 if(s.story)return
 if(armedAt&&now>armedAt&&now>quiet)startCamera()
 else if(breachAt&&now>breachAt+5600){breachAt=0;ambush()}
 return
 }
 if(now<stageUntil)return
 if(hall.frame===0){
 hall.frame=1;stageUntil=now+7200;effect('knock');shareCamera()
 }else if(hall.frame===1&&!hall.latched){
 hall.frame=2;stageUntil=now+4600;effect('switch');shareCamera()
 }else{
 clearCamera()
 startHunt(0,true)
 if(hunt){hunt.dead=true;publishHunt();ambush()}
 }
},150)

