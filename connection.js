// Keep transport retries on wall time, independent of the paused story clock.
;(() => {
 const delays = [1200, 4500, 11000] // Last try outlasts the host's 15 s ICE grace.
 let retryTimer, stableTimer, tries = 0, recovering = false, sameLink = false
 let fault = '', action = 0
 const canRetry = () => me && playing && recovering && !live && !conn &&
  status === 'Offline' && tries < delays.length
 const awake = () => !document.hidden && navigator.onLine !== false

 function cancelRetry() {
  clearTimeout(retryTimer)
  retryTimer = null
 }
 function queue() {
  if (!canRetry() || !awake()) return cancelRetry()
  if (retryTimer) return
  const ticket = attempt
  retryTimer = setTimeout(() => {
   retryTimer = null
   if (ticket !== attempt || !canRetry() || !awake()) return
   tries++
   network()
  }, delays[tries])
 }
 function onWake() {
  if (me && playing && !live && status === 'Offline') toolbar()
 }
 document.addEventListener('visibilitychange', onWake)
 for (const event of ['online', 'offline', 'pageshow']) window.addEventListener(event, onWake)

 function canShare(url) {
  const data = {title:'Stillwater', url}
  try {
   return typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(data))
  } catch { return false }
 }
 async function inviteFriend(native) {
  if (me || live || !invite || status !== 'Waiting') return
  const url = invite, id = ++action
  const active = () => id === action && invite === url && !live && status === 'Waiting'
  const say = message => {
   if (active()) $('#inviteFeedback').textContent = message
  }
  if (native && canShare(url)) {
   try {
    await navigator.share({title:'Stillwater', url})
    say('Waiting for ' + names[1] + ' to join.')
   } catch (err) {
    // Canceling the share sheet must leave the player's clipboard untouched.
    say(err?.name === 'AbortError' ? 'Share canceled. You can still copy the link.' :
     'Sharing is unavailable. Use Copy link instead.')
   }
   return
  }
  try {
   await navigator.clipboard.writeText(url)
   say('Link copied. Send it privately to ' + names[1] + '.')
  } catch {
   if (!active()) return
   const field = $('#inviteManual')
   field.hidden = false
   field.value = url
   field.onclick = () => field.select()
   field.focus()
   field.select()
   field.setSelectionRange(0, url.length)
   say('Select the full link and choose Copy.')
  }
 }

 function describe() {
  if (status === 'Waiting') {
   const share = canShare(invite)
   const buttons = button(share ? 'Invite' : 'Copy invite link', 'invite', 'primary') +
    (share ? button('Copy link', 'copyInvite') : '')
   return [sameLink ? 'Waiting for ' + names[1] : 'Invite ' + names[1],
    sameLink ? 'Leave this tab open. Your friend can reconnect with the same link.' :
    'Send this link privately. Keep this tab open while your friend taps Join.', buttons]
  }
  const fresh = 'If the host restarted, ask for a fresh invite and open it.'
  if (status === 'Connecting…') {
   return me ? ['Reconnecting to ' + names[0], fresh] :
    ['Opening your room…', 'Your invite will appear here.']
  }
  const retry = button('Retry', 'retry', 'primary')
  if (canRetry()) {
   if (navigator.onLine === false) return ['You’re offline', 'We’ll retry when you’re back online.']
   return ['Connection lost', 'Retrying automatically (' + (tries + 1) + ' of ' + delays.length + '). ' + fresh, retry]
  }
  if (me) return ['Couldn’t reach ' + names[0], fault || 'Check your connection and tap Retry. ' + fresh, retry]
  return ['Room offline', fault || 'Check your connection. Tap Retry to create a new invite.', retry]
 }
 function update() {
  const show = playing && !live && status !== 'Local'
  document.body.classList.toggle('swPairing', show && !!s.story)
  tools.classList.toggle('swLink', show)
  queue()
  if (!show) return
  const [title, hint, buttons = ''] = describe()
  const label = me ? 'Guest' : 'Host'
  tools.innerHTML = '<div class="linkSeat"></div><div role="status" aria-atomic="true">' +
   '<h2></h2><p></p></div><div class="linkActions">' + buttons + '</div>' +
   '<div id="inviteFeedback" role="status"></div><input id="inviteManual" aria-label="Invitation link" readonly hidden>'
  tools.querySelector('.linkSeat').textContent = 'Stillwater   /   ' + label + ' · ' + names[me]
  tools.querySelector('h2').textContent = title
  tools.querySelector('p').textContent = hint
  window.padLaunch?.waiting?.()
 }
 window.connectionUI = {
  update, inviteFriend,
  begin() {
   cancelRetry()
   sameLink = false
   fault = ''
   if (playing) toolbar()
  },
  failed(error) {
   if (typeof Peer === 'undefined' || error?.type === 'browser-incompatible') {
    recovering = false
    fault = 'Online play is unavailable. Reload the page or try another browser.'
   } else if (me && error?.type === 'peer-unavailable') {
    recovering = false
    fault = 'This room is unavailable. Ask the host to open the game and send a fresh invite.'
   }
   return fault || 'Couldn’t connect. Check your network and open the host’s latest invite.'
  },
  lost() {
   clearTimeout(stableTimer)
   stableTimer = null
   sameLink = !!invite
   recovering = !!me && playing
  },
  synced() {
   // A brief open/close loop must not keep resetting the retry budget.
   if (!recovering || stableTimer) return
   const channel = conn
   stableTimer = setTimeout(() => {
    if (live && channel === conn) {
     tries = 0
     recovering = false
    }
   }, 15000)
  }
 }
})()
