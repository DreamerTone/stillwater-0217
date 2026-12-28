// Per-device controls. Only the host's timing choice enters the shared game state.
;(() => {
 const key = 'stillwater-access-v1-' + (me ? 'guest' : 'host')
 const reduced = matchMedia('(prefers-reduced-motion: reduce)')
 let saved
 try { saved = JSON.parse(localStorage.getItem(key)) } catch {}
 const bool = (id, fallback = false) => typeof saved?.[id] === 'boolean' ? saved[id] : fallback
 const prefs = window.comfort = {
  toggle: bool('toggle'),
  calm: bool('calm', reduced.matches),
  captions: bool('captions'),
  volume: Number.isFinite(saved?.volume) ? Math.max(0, Math.min(1, saved.volume)) : 1,
  untimed: !me && bool('untimed')
 }
 function store() {
  try { localStorage.setItem(key, JSON.stringify(prefs)) } catch {}
 }
 function displayMotion() {
  document.documentElement.classList.toggle('stillMotion', prefs.calm)
 }
 displayMotion()

 // All output, including the compressed effects bus, shares this final gain.
 let output
 window.comfortOutput = () => {
  if (!output || output.context !== audio) {
   output = audio.createGain()
   output.gain.value = prefs.volume
   output.connect(audio.destination)
  }
  return output
 }

 const sound = document.getElementById('sound')
 const trigger = document.createElement('button')
 trigger.id = 'accessButton'
 trigger.type = 'button'
 trigger.setAttribute('aria-label', 'Accessibility and audio settings')
 trigger.title = 'Accessibility and audio settings'
 trigger.setAttribute('aria-haspopup', 'dialog')
 trigger.setAttribute('aria-controls', 'accessPanel')
 trigger.setAttribute('aria-expanded', 'false')
 trigger.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg><span>Access</span>`
 sound.after(trigger)
 const dialog = document.createElement('dialog')
 dialog.id = 'accessPanel'
 dialog.setAttribute('aria-labelledby', 'accessTitle')
 dialog.innerHTML = `
  <div class="accessTop">
   <h2 id="accessTitle">Accessibility</h2>
   <button type="button" id="accessDone" autofocus>Done</button>
  </div>
  <div class="accessBody">
   <div class="accessSound">
    <label for="accessVolume">Volume <output id="accessValue" for="accessVolume"></output></label>
    <input type="range" id="accessVolume" min="0" max="100" step="1">
    <button type="button" id="accessSound"></button>
   </div>
   <label><input type="checkbox" data-pref="captions"><span>Sound captions<small>Show effect cues even with sound off.</small></span></label>
   <label><input type="checkbox" data-pref="toggle"><span>Tap to hold<small>Tap once to hold, again to release.</small></span></label>
   <label><input type="checkbox" data-pref="calm"><span>Reduced scares<small>Replace sudden scenes with a quiet notice and reduce motion.</small></span></label>
  </div>`
 document.body.append(dialog)
 const slider = dialog.querySelector('#accessVolume')
 const value = dialog.querySelector('#accessValue')
 const soundButton = dialog.querySelector('#accessSound')
 const done = dialog.querySelector('#accessDone')
 function showSound() {
  soundButton.textContent = sound.textContent
  soundButton.setAttribute('aria-pressed', String(enabled))
  sound.setAttribute('aria-pressed', String(enabled))
 }
 new MutationObserver(showSound).observe(sound, {childList:true, characterData:true, subtree:true})
 showSound()
 soundButton.onclick = () => sound.click()
 function volumeLabel() {
  value.textContent = slider.value + '%'
  slider.setAttribute('aria-valuetext', value.textContent)
 }
 slider.value = Math.round(100 * prefs.volume)
 volumeLabel()
 slider.oninput = () => {
  prefs.volume = slider.valueAsNumber / 100
  if (output) {
   if (audio.state === 'running') output.gain.setTargetAtTime(prefs.volume, audio.currentTime, .012)
   else {
    output.gain.cancelScheduledValues(audio.currentTime)
    output.gain.setValueAtTime(prefs.volume, audio.currentTime)
   }
  }
  volumeLabel()
  store()
 }
 for (const input of dialog.querySelectorAll('[data-pref]')) {
  const id = input.dataset.pref
  input.checked = prefs[id]
  input.onchange = () => {
   prefs[id] = input.checked
   store()
   if (id === 'calm') displayMotion()
   if (id === 'captions') {
    if (input.checked) captionCue('sample')
    else hideCue()
   }
  }
 }
 trigger.onclick = () => {
  if(!onBreak()&&(hunt||hall||draft||s.line&&(live||status==='Local'))){
   screenNotice.textContent='Pause to change accessibility settings.'
   screenNotice.hidden=false
   clearTimeout(noticeTimer)
   noticeTimer=setTimeout(()=>screenNotice.hidden=true,4000)
   return
  }
  dialog.showModal()
  dialog.scrollTop = 0
  trigger.setAttribute('aria-expanded', 'true')
 }
 dialog.onclose = () => {
  trigger.setAttribute('aria-expanded', 'false')
  // Do not pull focus away from a newly started cooperative action.
  if (!hunt && !hall && !draft && !s.line) trigger.focus({preventScroll:true})
 }
 done.onclick = () => dialog.close()
 dialog.onclick = e => {
  if (e.target !== dialog) return
  const r = dialog.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close()
 }
 for (const type of ['keydown','keyup']) dialog.addEventListener(type, e => e.stopPropagation())
 // A remote player can start a timed action while local settings are open.
 const urgent = new MutationObserver(() => {
  if (!onBreak() && dialog.open && (hunt || hall || draft || s.line)) dialog.close()
 })
 for (const el of [panel, camera, outbox]) urgent.observe(el, {attributes:true, attributeFilter:['hidden']})

 document.addEventListener('DOMContentLoaded',()=>{
  const line=$('#linecall')
  if(line)urgent.observe(line,{attributes:true,attributeFilter:['hidden']})
 },{once:true})
 function addTimingOption() {
  const mode = document.getElementById('mode')
  if (me || !mode || document.getElementById('accessTiming')) return
  const label = document.createElement('label')
  label.id = 'accessTiming'
  label.innerHTML = '<input type="checkbox">No time limits for either player'
  const input = label.querySelector('input')
  input.checked = prefs.untimed
  input.onchange = () => { prefs.untimed = input.checked; store() }
  const update = () => { label.hidden = mode.value !== 'long' }
  mode.addEventListener('change', update)
  update()
  mode.after(label)
 }
 addTimingOption()
 if (!me) new MutationObserver(addTimingOption).observe(main, {childList:true})

 // Captions name the sound, without revealing its source ahead of the story.
 const cues = new Map()
 function cue(keys, message) {
  for (const id of keys.split(' ')) cues.set(id, message)
 }
 cue('sample', 'Sound captions on')
 cue('switch', 'Click')
 cue('ping', 'Two bright tones')
 cue('note0', 'Low note')
 cue('note1', 'Middle note')
 cue('note2', 'High note')
 cue('tape', 'A sequence of notes')
 cue('stamp','Paper slides, then a heavy stamp')
 cue('tick','Four evenly spaced ticks')
 cue('knock', 'Two knocks, then a third')
 cue('pipe', 'Two ringing taps, breath, then a third tap')
 cue('belt', 'A buckle clicks and fabric stretches')
 cue('fuse', 'A switch snaps, then a crackle')
 cue('diner', 'A chair scrapes across tile, then a brass bell rings')
 cue('chair', 'A breath, then a chair drags right')
 cue('ceramic', 'Dial tone, then a cup shatters')
 cue('crossed', 'Two clicks, then slow and fast breaths')
 cue('pilothouse', 'Two pages turn over a faint hiss')
 cue('sleeve', 'A bolt catches, then a breath and sliding cloth')
 cue('winch', 'Metal strains twice, then a close breath')
 cue('hull', 'Two low knocks echo underwater')
 cue('radio', 'A thin whistle in static, then a click')
 cue('crackle', 'Breathing through static')
 cue('nail', 'A scratch, one tap left, two right')
 cue('towel', 'Metal clinks, then cloth rubs back and forth')
 cue('bench', 'Wood creaks, then a soft breath')
 cue('echoBreath', 'Three breaths, closer together each time')
 cue('typewriter', 'Four keys clack, then a bell rings')
 cue('handset', 'A receiver lifts, then a slow breath')
 cue('dockMic', 'Three knocks over water, then a breath')
 cue('bellDock', 'A bell, three knocks, then a breath')
 cue('palm', 'Four muffled taps')
 cue('voicemail', 'One beep, a breath, then two beeps')
 cue('wiper', 'Rain and squeaking wipers')
 cue('rain', 'Steady rain')
 cue('bell chime dawn', 'A bell rings')
 cue('phone', 'Telephone ringing')
 cue('dial', 'Dial tone, then a thud')
 cue('mimic', 'Three breaths, then a hinge squeaks')
 cue('closet', 'Two breaths, then a footstep')
 cue('hush listen', 'Breathing, left to right')
 cue('engine', 'Engine rumble')
 cue('horn', 'One horn blast, then two lower blasts')
 cue('ferry fog', 'A low horn sounds')
 cue('glass behind scratch cupboard', 'Scraping on both sides')
 cue('drip below water ripple deep', 'Water bubbling')
 cue('splash', 'A heavy splash')
 cue('run', 'Quickening footsteps')
 cue('hinge', 'A hinge creaks')
 cue('intake', 'A sharp breath')
 cue('face', 'A low crash')
 cue('hit', 'A crash and a shriek')
 cue('mirrorBreak', 'Glass shatters, scattering to both sides')
 cue('undertow', 'A heavy splash muffles to a low rumble')
 cue('silence blackout', 'A thud, then silence')
 cue('approach', 'Steps crossing the room')
 cue('breach metalImpact','Metal buckles and rings')
 cue('bite dryImpact','A close, dry crunch')
 cue('seize', 'A stifled cry')
 cue('lostline', 'A phone rings underwater')
 cue('bar', 'Metal sliding')
 cue('still','A buzz fades into footsteps')
 cue('seat','Upholstery creaks')
 cue('mirror','Glass ringing')
 cue('reflection','Glass ringing')
 cue('bedside','Cloth rustles nearby')
 cue('hollow', 'A knock directly behind you')
 cue('count', 'A second heartbeat')
 const notice = document.createElement('div')
 notice.id = 'accessCue'
 notice.setAttribute('role', 'status')
 notice.setAttribute('aria-atomic', 'true')
 document.body.append(notice)
 let cueTimer, lastCue = 0
 const delayedCues={
  winch:['Metal strains twice',2860,'A close breath'],
  bench:['Wood creaks',1270,'A soft breath'],
  chair:['A breath',1240,'A chair drags right'],
  dockMic:['Three knocks over water',1610,'A breath on the right'],
  bellDock:['A bell, then three knocks',2470,'A breath on the right'],
  mimic:['Breathing quickens',2780,'A hinge squeaks'],
  closet:['Two breaths',2820,'A single footstep']
 }
 function hideCue() {
  unschedule(cueTimer)
  notice.textContent = ''
 }
 window.captionCue = (id, position) => {
  if (!prefs.captions || !cues.has(id)) return
  const now = gameNow()
  if (id === 'switch' && now - lastCue < 1000) return
  lastCue = now
  unschedule(cueTimer)
  const prefix = position && /^note[0-2]$/.test(id) ? position + ' · ' : ''
  const split=delayedCues[id]
  notice.textContent = '[' + prefix + (split?.[0]||cues.get(id)) + ']'
  if(split){
   // A background loop must not replace the second half of a caption.
   quietUntil=Math.max(quietUntil,now+split[1]+1600)
   cueTimer=schedule(()=>{
    if(!prefs.captions)return
    notice.textContent='['+split[2]+']'
    lastCue=gameNow()
    cueTimer=schedule(hideCue,1600)
   },split[1])
  }else cueTimer = schedule(hideCue, id === 'switch' ? 1150 : 2750)
 }
 // Leave the desktop and any urgent controls in place, without a loud impact.
 const still = document.createElement('div')
 still.id = 'accessStill'
 still.setAttribute('role', 'status')
 document.body.append(still)
 let stillTimer
 window.comfortStill = () => {
  unschedule(stillTimer)
  hideCue()
  still.textContent = '◇  Signal interrupted'
  stillTimer = schedule(() => { still.textContent = '' }, 1900)
 }
})()
