// Help is local. Reading a tip never changes the shared window or checkpoint.
;(() => {
 const help = $('#help'), classic = help.onclick
 const tip = document.createElement('span')
 tip.id = 'guideTip'
 tip.setAttribute('role','status')
 $('header .spacer').append(tip)
 const guide = document.createElement('dialog')
 guide.id = 'gameGuide'
 guide.setAttribute('aria-labelledby','guideTitle')
 guide.innerHTML = `
  <div class="guideTop"><h2 id="guideTitle">Stillwater help</h2><button autofocus>Done</button></div>
  <div class="guideBody">
   <p class="guideNow"></p>
   <button id="guideReturn" hidden></button>
   <details><summary>Joining a friend</summary>
    <p>Enter both names and choose <b>Host online</b>. Tap <b>Invite</b> to share or copy the link. Your friend opens it and taps <b>Join</b>. Check sound and tap <b>I’m ready</b> on both screens.</p>
    <p>On iPad, launch Stillwater from the Home Screen. To join a friend, copy their invitation, open Stillwater, tap <b>Join with link</b> and paste it. Review the names and tap <b>Join</b>.</p>
    <p>On one device, choose <b>Share one device</b>. Follow the name beside each choice. Pass the device or play both parts yourself.</p>
   </details>
   <details><summary>Texts and shared choices</summary>
    <p>Online, only you see your possible replies. Tap one to send it immediately. Both of you see the sent text. The next speaker takes over automatically.</p>
    <p>When <b>Both choose</b> appears, each of you picks once. Both answers appear together. On one device, hand it over after the first pick.</p>
   </details>
   <details><summary>Control, drawing and photos</summary>
    <p>The name at the top shows who controls the desktop. In shared apps, <b>Pass</b> gives your friend control. The glowing app returns you to the story.</p>
    <p>While watching, choose <b>Draw</b> to tap a dot or drag a line with your finger, Pencil or mouse. Both see the marks. Choose <b>Scroll</b> to read independently. With <b>Pencil</b>, draw with the pen or trackpad and scroll with a finger. This device remembers the setting.</p>
    <p>For a frame check, the watcher can say the clue aloud or tap <b>Earlier</b>, <b>Later</b> or <b>Hold</b> to guide the slider. The other player drags the slider or taps <b>Step</b>. The watcher taps <b>Mark frame</b>, then the controller picks the detail you described and taps <b>Freeze</b>. Alone, do both.</p>
   </details>
   <details><summary>Sound and time limits</summary>
    <p>Tap <b>Sound off</b> on each device to turn sound on. Open <b>Access</b> for volume, captions, reduced scares or tap to hold.</p>
    <p>In The Long Night the host can choose <b>No time limits for either player</b> in the lobby, including when resuming. During an alert, follow the prompts for your name. Use <b>Pause</b> or press Escape to stop both clocks and read earlier texts privately. Both players must be ready to resume. Help leaves the clocks running.</p>
    <button id="guideAccess">Open Access</button>
   </details>
   <details><summary>Saving and reconnecting</summary>
    <p>Progress saves automatically in the host’s browser if storage is available. To continue, the host opens the game in the same browser, selects the same mode and leaves <b>Resume</b> checked.</p>
    <p>Check the names and chapter shown on your save. Host again and send a fresh invite, or choose local play. If the host is still connected, try <b>Retry</b> first.</p>
    <button id="backToNight" data-revisit="11" hidden>Return to first ending and texts</button>
    <button id="guideRestart" hidden>Restart story…</button>
   </details>
  </div>`
 document.body.append(guide)
 const back = $('#guideReturn'), restart = $('#guideRestart')
 const ready = () => playing && (live || status === 'Local')
 const busy = () => !!(hunt || hall || draft || (ready() && s.line))
 const canAct = () => ready() && s.story && !s.ending && s.owner===me && !joint() && !busy()
 function direction(){
  if(!playing) return me ? 'Tap Join to connect. Turn sound on here if you want to hear the game.' : 'Playing on two devices? Host here and send an invite. Your friend opens your link.'
  if(!ready()) return me ? 'Check that the host is online. Try reconnecting or ask for a fresh invite.' : 'Keep this tab open. Tap Invite to share the link with your friend.'
  if(s.ending) return 'Open the transcript to look back at your conversation.'
  if(!s.story) return 'The player in control can open Help for puzzle hints. You can draw or scroll while you wait.'
  if(joint()) return live ? (choiceLocked ? 'Your answer is in. Wait for your friend to choose.' : 'Choose on your own screen. Both answers will appear together.') : 'Choose for '+names[soloFirst===null?0:1]+'. '+(soloFirst===null?'Then hand over the device or choose again yourself.':'Both answers appear after this pick.')
  const step=storyPage(), watching=live && s.owner!==me
  if(s.app!==step.app) return (watching?names[s.owner]+' can open ':'Open ')+step.app+' in the dock to continue.'
  if(step.app==='Messages'){
   if(!live) return 'Tap a reply to send it as '+names[step.who]+'. Follow the name as you switch roles.'
   return watching ? names[s.owner]+' is choosing a text. You’ll see only the message they send.' : 'Only you see these replies. Tap one to send it to '+names[1-me]+'.'
  }
  if(window.atTimecards?.()&&!canLeaveCards())return s.flags.timecards===3?'Compare the hours. Mark the shift on your card.':live?'Open your own card, then wait for '+names[1-me]+' to open theirs.':'Open both cards to compare them.'
  if(s.beat==='borrowed')return 'Check the sent copy on '+names[0]+'’s screen, then choose the matching text as '+names[1]+'.'
  if(window.cupsActive?.()&&!canLeaveMugs())return live?'Each person remembers the other’s mug. Share your clue, then choose your own.':'Read both memories and choose for each friend.'
  if(window.focusActive?.() && !canLeaveFocus()) return !live?'Slide or step, mark the frame, choose the detail and freeze.':watching?'Send a signal or read your clue aloud. Tap Mark frame when the picture matches.':'Slide or step while your friend guides you. When they mark a frame, choose the detail they described and tap Freeze.'
  if(watching) return names[s.owner]+' controls this window. Use Draw to point or Scroll to read. Ask them to tap Pass to swap.'
  return live?'You control the shared window. Choose an action or tap Pass to let your friend decide.':'Follow the named player’s prompt. You can take both turns here.'
 }
 function update(){
  guide.querySelector('.guideNow').textContent=direction()
  back.hidden=!canAct() || s.app===storyPage().app
  if(!back.hidden)back.textContent='Continue in '+storyPage().app+' →'
  $('#backToNight').hidden=!!(me||!s.revisit||s.ending||!ready()||busy()||!saved(chaptersKey)?.entries?.[11])
  restart.hidden=me||!canAct() || s.app==='Reset story'
 }
 help.setAttribute('aria-controls',guide.id)
 help.setAttribute('aria-haspopup','dialog')
 help.onclick=()=>{
  if(playing && !s.story && s.owner===me)return classic()
  if(busy())return
  update()
  guide.showModal()
  guide.scrollTop=0
  help.setAttribute('aria-expanded','true')
 }
 guide.onclose=()=>help.setAttribute('aria-expanded','false')
 guide.querySelector('.guideTop button').onclick=()=>guide.close()
 guide.onclick=e=>{
  if(e.target!==guide)return
  const r=guide.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close()
 }
 for(const type of ['keydown','keyup'])guide.addEventListener(type,e=>e.stopPropagation())
 $('#guideAccess').onclick=()=>{guide.close();$('#accessButton').click()}
 back.onclick=()=>{guide.close();if(canAct())request('continueStory')}
 restart.onclick=()=>{guide.close();if(canAct())request('storyRestart')}

 // The tip occupies only unused menu-bar space. Never float it over an action.
 let expiry, previous=''
 const shown=new Set()
 function clear(){clearTimeout(expiry);tip.textContent='';previous=''}
 function suggest(id,text){
  if(previous===id)return
  clear()
  if(shown.has(id))return
  shown.add(id)
  previous=id
  tip.textContent=text
  expiry=setTimeout(clear,12000)
 }
 function interrupt(){
  if(!busy())return
  clear()
  if(guide.open)guide.close()
 }
 const urgent=new MutationObserver(interrupt)
 for(const el of [panel,camera,outbox,callBox])urgent.observe(el,{attributes:true,attributeFilter:['hidden']})
 window.mountGuide=()=>{
  if(busy())return interrupt()
  if(guide.open)update()
  if(!ready()||!s.story||s.ending)return clear()
  if(window.atTimecards?.()&&!canLeaveCards())return suggest('cards',live?'Each of you opens one card.':'Open the two cards.')
  if(window.cupsActive?.()&&!canLeaveMugs())return suggest('cups','Compare notes. Pick your own mug.')
  if(joint())return suggest('joint',live?'Both answers appear together.':'Take turns or choose for both.')
  const step=storyPage()
  if(s.app!==step.app)return suggest('return','Open the glowing app to continue.')
  if(!live)return suggest('local','Follow the name or play both parts.')
  if(step.app==='Messages')return s.owner===me?suggest('write','Only the text you send is shared.'):suggest('read','Wait for their text. Turns switch automatically.')
  if(s.owner!==me)return suggest('watch','Draw to point. Scroll to read.')
  suggest('share','Pass lets your friend take over.')
 }
})()
