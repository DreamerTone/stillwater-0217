// Only the wallpaper belongs on the lobby's critical path. Once play starts,
// prime each chapter's sprite sheets using the same URLs as the CSS.
const warmedArt = new Set()
function warmArt(name) {
 if (warmedArt.has(name)) return
 warmedArt.add(name)
 const pic = new Image()
 pic.decoding = 'async'
 pic.fetchPriority = 'low'
 pic.onerror = () => warmedArt.delete(name)
 pic.src = name + '.jpg?v=9'
}

function prepareArt(state) {
 if (!playing) return
 if (state.long) {
  const n = chapterFor(state).n
  if (n <= 3) warmArt('station')
  if (n <= 2) warmArt('window')
  if (n === 1) warmArt('trip')
  if (n >= 3 && n <= 5) warmArt('deep')
  if (n >= 7) primeTake(belowFrames)
  if (n < 3) return
 } else warmArt('trip')
 warmArt('hall')
 primeTake(guestFrames)
}

// Keep the JPEGs compressed. Prime two opening images and the contact pose
// for each take, then decode a short moving window while it's on screen.
function loadTake(prefix,total) {
 const frames = Array.from({length:total}, (_,i) => ({
  src: prefix + String(i+1).padStart(4,'0') + '.jpg?v=11'
 }))
 frames.contact = {'f':10,'under/u':14,'rush/r':26}[prefix] ?? Math.floor(total/2)
 return frames
}

// All takes share two low-priority connections, even on a late chapter join.
// Fill in the motion between landmarks after each take has its key poses.
const takeQueue = []
let takeJobs = 0
function primeTake(frames) {
 if (frames.pending) return
 frames.pending = true
 const hit = frames.contact
 const poses = [0,hit,1,hit+1,frames.length-1,Math.floor(hit/2)]
 if (location.protocol === 'file:') {
  for (const i of poses.slice(0,3)) if (frames[i]) decodeFrame(frames[i])
  return
 }
 frames.forEach((frame,i)=>{
  frame.queued = true
  const rank = poses.indexOf(i)
  takeQueue.push({frames,frame,rank:rank<0?poses.length+i:rank,retry:false})
 })
 sortTakeQueue()
 // Let this render start its chapter sheets first.
 setTimeout(pumpTakes,0)
}

function sortTakeQueue() {
 takeQueue.sort((a,b)=>Number(!!b.frames.playing)-Number(!!a.frames.playing) ||
  Number(b.rank<2)-Number(a.rank<2) ||
  Number(!!b.frame.wanted)-Number(!!a.frame.wanted) || a.rank-b.rank)
}

function pumpTakes() {
 while (takeJobs<2 && takeQueue.length) {
  const job = takeQueue.shift()
  if (job.frame.image){job.frame.queued=false;continue}
  takeJobs++
  fetchPose(job).finally(()=>{ takeJobs--; pumpTakes() })
 }
}

async function fetchPose(job) {
 const {frame,frames,rank} = job
 frame.retried=job.retry
 const controller = new AbortController()
 const timer = setTimeout(()=>controller.abort(),6000)
 frame.fetching = true
 try {
  const response = await fetch(frame.src,{priority:'low',signal:controller.signal})
  if (response.ok) frame.blob = await response.blob()
 } catch { /* Direct image loading remains available during playback. */ }
 finally {
  clearTimeout(timer)
  frame.fetching = false
 }
 if (!frame.blob && !job.retry) {
  job.retry = true
  setTimeout(()=>{ takeQueue.push(job); sortTakeQueue(); pumpTakes() },350)
 }
 if(frame.blob||job.retry&&frame.retried)frame.queued=false
 if (frame.wanted || (rank<3 && !frames.playing && !frames.played && frame.blob)) decodeFrame(frame)
}

function decodeFrame(frame,retry=false) {
 if (frame.image) return
 frame.wanted = true
 if (frame.fetching||frame.queued) return
 const img = frame.image = new Image()
 img.alt = ''
 img.draggable = false
 img.decoding = 'async'
 const ready = () => { if (frame.image === img) frame.ready = true }
 const failed = () => {
  if (frame.image !== img) return
  frame.blob = null
  releaseFrame(frame)
  if (!retry) decodeFrame(frame,true)
 }
 img.onerror = failed
 if (!img.decode) img.onload = ready
 img.src = frame.blob ? (frame.url = URL.createObjectURL(frame.blob)) : frame.src
 if (img.decode) img.decode().then(ready,()=>img.naturalWidth ? ready() : failed())
}

function releaseFrame(frame) {
 frame.wanted = false
 if (frame.image) {
  frame.image.onload = frame.image.onerror = null
  if (!frame.image.complete) frame.image.removeAttribute('src')
 }
 if (frame.url) URL.revokeObjectURL(frame.url)
 frame.url = null
 frame.image = null
 frame.ready = false
}

// Start audio on the same 50 ms timeline even on a late join. Keep the last
// drawable image visible until a new one is decoded, with the wallpaper sheet
// as a fallback if a cold or failed request leaves no first frame.
function playTake(target,frames,impact,sound,active,done) {
 if (frames.playing) frames.forEach(releaseFrame)
 primeTake(frames)
 frames.played = true
 const run = frames.playing = {}
 sortTakeQueue()
 const start = gameNow()
 let struck = false, next = 0, shown = -1, released = 0
 function ahead(index) {
  next = Math.max(index,next)
  const before=next
  while (next < Math.min(index+6,frames.length)) decodeFrame(frames[next++])
  if(next!==before&&takeQueue.length)sortTakeQueue()
 }
 function tick() {
  if (frames.playing !== run) return
  const live = active()
  if(onBreak() && live){requestAnimationFrame(tick);return}
  const i = Math.max(0,Math.floor((gameNow()-start)/50))
  if (!live || i >= frames.length) {
   frames.forEach(releaseFrame)
   frames.playing = null
   sortTakeQueue()
   if (live) done()
   return
  }
  if (!struck && i >= impact-1) {
   struck = true
   foley(sound)
  }
  ahead(i)
  let drawable = i
  while (drawable>shown && drawable>=released && !frames[drawable].ready) drawable--
  if (drawable>shown && drawable>=released) {
   if (shown>=0 && shown<released) releaseFrame(frames[shown])
   target.replaceChildren(frames[drawable].image)
   shown = drawable
  } else if (shown < 0 && !target.firstChild) {
   const still = document.createElement('div')
   still.className = 'scene s3'
   still.style.width = 'max(100vw,177.78vh)'
   target.append(still)
  }
  // A stalled request mustn't keep every skipped image alive. Give late
  // frames two ticks to land, retaining the last displayed image separately.
  while (released < Math.max(shown,i-2)) {
   if (released!==shown) releaseFrame(frames[released])
   released++
  }
  requestAnimationFrame(tick)
 }
 ahead(0)
 requestAnimationFrame(tick)
}

const belowFrames=loadTake('under/u',28)
function playUnder(layer,blank,end,active){
 layer.classList.add('full','darkrun')
 playTake(layer,belowFrames,15,'seize',active,()=>{
  blank()
  end(380)
 })
 end(2400)
}
