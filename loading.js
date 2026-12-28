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

// Keep JPEG data between plays, not 64 decoded 960x540 frames. Only the
// opening frames and a sliding window immediately ahead of play need pixels.
function loadTake(prefix,total) {
 return Array.from({length:total}, (_,i) => ({
  src: prefix + String(i+1).padStart(4,'0') + '.jpg?v=10'
 }))
}

function primeTake(frames) {
 if (frames.pending) return
 frames.pending = true
 let next = 0
 async function load() {
  while (next < frames.length) {
   const index = next++, frame = frames[index]
   if (location.protocol !== 'file:') {
    try {
     const response = await fetch(frame.src,{priority:'low'})
     if (response.ok) frame.blob = await response.blob()
    } catch { /* Direct image loads below also cover local file play. */ }
   }
   if (index < 3 && !frames.playing) decodeFrame(frame)
  }
 }
 for (let i=0;i<4;i++) load()
}

function decodeFrame(frame) {
 if (frame.image) return
 const img = frame.image = new Image()
 img.alt = ''
 img.draggable = false
 img.decoding = 'async'
 img.src = frame.blob ? (frame.url = URL.createObjectURL(frame.blob)) : frame.src
 if (img.decode) img.decode().then(() => {
  if (frame.image === img) frame.ready = true
 }).catch(() => {
  if (frame.image === img) frame.ready = !!img.naturalWidth
 })
 else img.onload = () => { if (frame.image === img) frame.ready = true }
}

function releaseFrame(frame) {
 if (frame.url) URL.revokeObjectURL(frame.url)
 frame.url = null
 frame.image = null
 frame.ready = false
}

// Start audio on the same 50 ms timeline even on a late join. Keep the last
// drawable image visible until a new one is decoded, with the wallpaper sheet
// as a fallback if a cold or failed request leaves no first frame.
function playTake(target,frames,impact,sound,active,done) {
 primeTake(frames)
 const run = frames.playing = {}
 const start = performance.now()
 let struck = false, next = 0, shown = -1, released = 0
 function ahead(index) {
  while (next < Math.min(index+6,frames.length)) decodeFrame(frames[next++])
 }
 function tick(now) {
  if (frames.playing !== run) return
  const i = Math.max(0,Math.floor((now-start)/50))
  const live = active()
  if (!live || i >= frames.length) {
   frames.forEach(releaseFrame)
   frames.playing = null
   if (live) done()
   return
  }
  if (!struck && i >= impact-1) {
   struck = true
   foley(sound)
  }
  ahead(i)
  if (i !== shown && frames[i].ready) {
   target.replaceChildren(frames[i].image)
   shown = i
   while (released < i) releaseFrame(frames[released++])
  } else if (shown < 0 && !target.firstChild) {
   const still = document.createElement('div')
   still.className = 'scene s3'
   still.style.width = 'max(100vw,177.78vh)'
   target.append(still)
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
