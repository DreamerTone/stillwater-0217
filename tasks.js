
function newTasks(){
 const tiles=[0,1,2,3,4,5,6,7,8]
 for(let i=8;i>0;i--){const j=Math.floor(Math.random()*i);[tiles[i],tiles[j]]=[tiles[j],tiles[i]]}
 return {tiles,selected:-1,escapes:0,cell:28,keys:[],locks:0,melody:Array.from({length:5},()=>Math.floor(Math.random()*3))}
}
const map=['...#..E','.X.#.#.','.#...#.','.#.#.#.','S#...#.']
const fuses=[0,32,4]
const bands=[32,76,48]
function taskView(){
 let html=''
 if(s.level===1){
 html=`<h2>Fragmented memory</h2><p>Swap two squares at a time to restore the dock at sunset. Match the horizon and the planks.</p><div class="tiles">${s.tiles.map((n,i)=>`<button aria-label="Tile ${i+1}" data-act="tile${i}" class="${s.selected===i?'selected':''}" style="background-position:${(n%3)*20}% ${Math.floor(n/3)*20}%"></button>`).join('')}</div>`
 }else if(s.level===4){
 html=`<h2>Below the house</h2><p>Guide ● to all three ◆ fuses, then reach E. Stay off the red floor. ${s.keys.length}/3</p><div class="maze">${[...map.join('')].map((c,i)=>`<b class="${c==='#'?'wall':i===s.cell?'hero':c==='X'?'trap':''}">${i===s.cell?'●':fuses.includes(i)&&!s.keys.includes(i)?'◆':c==='.'||c==='S'||c==='#'?'':c}</b>`).join('')}</div><div class="directions">${['←','↑','↓','→'].map((v,i)=>button(v,'walk'+i)).join('')}</div>`
 }else if(s.level===5){
 html=`<h2>Jam the signal</h2><p>Lock the needle inside the green band three times. Each lock hands off control.</p><div class="dial"><i style="left:${bands[s.locks]-10}%"></i><b></b></div><div class="row">${button('Lock frequency','tune','primary')} ${s.locks} / 3</div>`
 }
 return html+'<div id="feedback">'+s.error+'</div>'
}
function finishTask(){
 const level=s.level
 next()
 if(level===4&&!s.seen){s.seen=true;schedule(()=>{if(!hunt&&!hall&&s.level===5)effect('visitor')},1900)}
 sync()
}
function taskAction(a,v){
 if(s.app!=='Archive')return false
 s.error=''
 if(s.level===1&&/^tile[0-8]$/.test(a)){
 const i=+a.at(-1)
 if(s.selected===-1)s.selected=i
 else{
 const j=s.selected;[s.tiles[j],s.tiles[i]]=[s.tiles[i],s.tiles[j]]
 s.selected=-1
 if(s.tiles.every((val,k)=>val===k)){finishTask();return true}
 }
 }else if(s.level===4&&/^walk[0-3]$/.test(a)){
 const j=s.cell+[-1,-7,7,1][+a.at(-1)],c=map.join('')[j]
 if(!c||c==='#'||Math.abs(j%7-s.cell%7)>1)return true
 if(c==='X'){s.cell=28;s.error='The boards gave way.';stir(15);effect('knock')}
 else{
 s.cell=j
 if(fuses.includes(j)&&!s.keys.includes(j)){
 s.keys.push(j);if(live)s.owner=1-s.owner
 }
 if(c==='E'){
 if(s.keys.length===3){finishTask();return true}
 s.error='The exit needs three fuses.'
 }
 }
 }else if(s.level===5&&a==='tune'){
 if(Math.abs(Number(v)-bands[s.locks])<=10){
 s.locks++;if(live)s.owner=1-s.owner
 if(s.locks===3){finishTask();return true}
 }else{s.error='Static. Try again.';stir(8);effect('knock')}
 }else return false
 effect('switch');sync();return true
}
let needle=0,remoteNeedle=0,lastTick=0
function sweep(now){
 const bar=document.querySelector('.dial b')
 if(bar&&!hunt&&!onBreak()){
 now=gameNow()
 if(s.owner===me){
 needle=Math.abs(((now/(19-s.locks*3))%200)-100)
 if(live&&now-lastTick>65){send({needle});lastTick=now}
 }else needle=remoteNeedle
 bar.style.left=needle+'%'
 }
 requestAnimationFrame(sweep)
}
requestAnimationFrame(sweep)
window.addEventListener('keydown',e=>{
 if(s.story||!playing||hunt||s.owner!==me||s.level!==4||s.app!=='Archive')return
 const i=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key)
 if(i!==-1){e.preventDefault();request('walk'+i)}
})
let tapeRun=0
function playTape(){
 const run=++tapeRun
 s.melody.forEach((n,i)=>schedule(()=>{
 if(run!==tapeRun||hunt||s.app!=='Recorder'||s.story)return
 captionCue('note'+n,i+1)
 tone([220,330,494][n],.52)
 const dot=document.querySelectorAll('.track i')[i]
 if(dot){dot.style.bottom=(n+1)*25+'%';dot.classList.add('playing');schedule(()=>{dot.classList.remove('playing');dot.style.bottom='45%'},520)}
 },i*700))
}
