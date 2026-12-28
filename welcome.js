// A seven-pixel type plate with a broken reflection along the waterline.
;(() => {
 const letters = {
  I: 'M0 0h6v1H4v5h2v1H0V6h2V1H0Z',
  L: 'M0 0h2v6h4v1H0Z',
  W: 'M0 0h2v5h.5V2h1v3H4V0h2v6H5v1H3.5V6h-1v1H1V6H0Z',
  A: 'M0 7V2h1V1h1V0h2v1h1v1h1v5H4V5H2v2ZM2 4h2V2H2Z',
  F: 'M0 0h6v1H2v2h3v1H2v3H0Z',
  T: 'M0 0h6v1H4v6H2V1H0Z',
  E: 'M0 0h6v1H2v2h3v1H2v2h4v1H0Z',
  R: 'M0 0h5v1h1v3H5v1h1v2H4V5H3V4H2v3H0ZM2 1v2h2V1Z',
  H: 'M0 0h2v3h2V0h2v7H4V4H2v3H0Z',
  O: 'M1 0h4v1h1v5H5v1H1V6H0V1h1ZM2 1v5h2V1Z',
  U: 'M0 0h2v6h2V0h2v6H5v1H1V6H0Z',
  S: 'M1 0h5v1H2v2h3v1h1v2H5v1H0V6h4V4H1V3H0V1h1Z'
 }
 function titlePlate(heading) {
  const title = heading.textContent.toUpperCase()
  if (title !== 'STILLWATER') return
  let x = 0, paths = ''
  for (const letter of title) {
   if (letter === ' ') { x += 3; continue }
   paths += `<path transform="translate(${x})" d="${letters[letter]}"/>`
   x += 7
  }
  const label = document.createElement('span')
  label.textContent = heading.textContent
  heading.replaceChildren(label)
  heading.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 72 11" aria-hidden="true" shape-rendering="crispEdges">
   <defs>
    <linearGradient id="swDusk" x2="0" y2="1">
     <stop stop-color="#fffef4"/><stop offset=".53" stop-color="#ffe0ca"/>
     <stop offset=".54" stop-color="#ffb59b"/><stop offset="1" stop-color="#fa909e"/>
    </linearGradient>
    <g id="swHours" fill-rule="evenodd">${paths}</g>
   </defs>
   <use href="#swHours" y=".5" fill="#993f6e"/>
   <use href="#swHours" fill="url(#swDusk)"/>
   <path fill="#d47aa1" opacity=".72" d="M0 8h5v.5H0zm7 0h9v.5H7zm11 0h1v.5h-1zm4 0h6v.5h-6zm10 0h3v.5h-3zm5 0h11v.5H37zm13 0h6v.5h-6zm8 0h3v.5h-3zm6 0h7v.5h-7z"/>
   <path fill="#9368a5" opacity=".7" d="M2 9h7v.5H2zm10 0h5v.5h-5zm9 0h2v.5h-2zm6 0h6v.5h-6zm13 0h2v.5h-2zm4 0h8v.5h-8zm12 0h2v.5h-2zm5 0h4v.5h-4zM6 10h3v.5H6zm13 0h6v.5h-6zm20 0h6v.5h-6zm14 0h3v.5h-3zm13 0h3v.5h-3z"/>
  </svg>`)
 }

 window.mountWelcome = () => {
  const panel = document.querySelector('main article:has(#feedback)')
  const heading = panel?.querySelector('section h1')
  if (!heading || panel.classList.contains('swWelcome')) return
  panel.classList.add('swWelcome')
  const guest = !!panel.querySelector('[data-act="join"]')
  const bar = panel.querySelector('.bar')
  bar.innerHTML = `<svg aria-hidden="true" viewBox="0 0 20 16" shape-rendering="crispEdges">
   <path fill="#ffc69a" d="M4 10V7h1V5h1V4h2V3h4v1h2v1h1v2h1v3z"/>
   <path fill="#fd9294" d="M4 8h12v2H4zm-3 3h7v1H1zm9 0h9v1h-9z"/>
   <path fill="#a7d8ff" d="M5 13h9v1H5zm3 2h3v1H8zM1 2h3v1H1zM2 1h1v3H2zm15 4h1v1h-1z"/>
  </svg>After Hours <span>/</span> ${guest ? 'Guest access' : 'Lobby'}`
  titlePlate(heading)
  window.padLaunch?.lobby?.()
  const premise = heading.nextElementSibling?.firstChild
  const opening = 'One night. Two desktops.'
  if (premise?.nodeValue?.startsWith(opening)) {
   premise.splitText(opening.length).before(document.createElement('br'))
  }
  panel.querySelector('#feedback').setAttribute('role','status')
  if (guest) {
   // Show the same seats as the host without introducing editable name fields.
   const pair = document.createElement('div')
   pair.className = 'row swGuests'
   for (let i = 0; i < 2; i++) {
    const seat = document.createElement('div')
    const name = document.createElement('strong')
    name.textContent = names[i]
    seat.append(i ? 'You' : 'Host', name)
    pair.append(seat)
   }
   panel.querySelector('.actions').before(pair)
  }
 }
})()
