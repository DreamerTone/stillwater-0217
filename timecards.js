// The first file chosen at the desk belongs to the player who picked it.
// Store the two punched cards in the host's normal story checkpoint.
function atTimecards(){
 return playing&&s.story&&s.long&&!s.ending&&s.beat==='fixshift'&&s.app==='Notes'
}
function canLeaveCards(){
 return !atTimecards()||s.flags.timecards===3&&(s.flags.compared??3)===3
}
function openTimecard(who){
 if(me||!atTimecards()||(!live&&status!=='Local'))return
 const bit=1<<who
 if(s.flags.timecards&bit)return
 s.flags.compared??=0
 s.flags.timecards=(s.flags.timecards||0)|bit
 s.scroll=0
 storySave()
}
function compareCard(who){
 if(me||!atTimecards()||s.flags.timecards!==3||canLeaveCards()||!live&&status!=='Local')return
 if(s.flags.compared&(1<<who))return
 s.flags.compared|=1<<who
 s.scroll=0
 if(canLeaveCards())playCue('stamp')
 storySave()
}
function cardsPacket(m){
 if(m.compareCard===true){
  if(!me&&live&&m.beat==='fixshift')compareCard(1)
  return true
 }
 if(m.cardOpen!==true)return false
 // The connection identifies the guest. Never accept a claimed seat.
 if(!me&&live&&m.beat==='fixshift')openTimecard(1)
 return true
}
function mountCards(){
 if(!atTimecards()||(!live&&status!=='Local'))return
 const pane=main.querySelector('section'),sheet=pane?.querySelector('.sheet')
 if(!sheet||pane.querySelector('.payroll'))return
 const both=canLeaveCards(),mask=s.flags.timecards||0,r=s.responses,compare=mask===3&&!both
 const desk=document.createElement('div')
 desk.className='payroll'+(both?' matched':'')
 pane.querySelector('h2').textContent='Night payroll · 13 Oct 1998'
 if(!both){
  sheet.hidden=true
  pane.querySelector('.storyActions')?.remove()
 }
 const hint=document.createElement('div')
 hint.setAttribute('role','status')
 hint.textContent=both?'Same signature. Same seven hours.':
  compare?(!live?'Tap the shift on both cards to compare hours.':
    s.flags.compared&(1<<me)?'Marked. Waiting for '+names[1-me]+' to compare hours.':'Compare the hours. Tap the shift on your card.'):
  !live?'Open both cards to read the correction.':
  mask&(1<<me)?'Waiting for '+names[1-me]+' to open their card.':
  'Open your card. Compare the names when both are ready.'
 const pair=document.createElement('div')
 pair.className='payPair'
 desk.append(hint,pair)
 sheet.before(desk)
 for(let who=0;who<2;who++){
  const ferry=who===(r.wax===1?0:1),self=!live||who===me
  const card=document.createElement('div')
  card.className='payStub'+(ferry?' ferry':'')
  pair.append(card)
  const title=document.createElement('b')
  title.textContent=ferry?'East Landing':'North Shore Café'
  card.append(title)
  if(both||compare||self&&(mask&(1<<who))){
   const source=ferry?(r.cardtwo===1?'Crew copy':'Pilot’s amendment'):
     (r.cardone===1?'Staff key log':'Supervisor’s correction')
   const line=ferry?'Save my crust for Ruth. She likes it best.':
     'Leave the filling for Mara. I’ll have her crust.'
   const side=document.createElement('div')
   side.className='payFace'
   side.innerHTML='<div class="payTime">16:00 – 23:00</div><i>Ruth Vale</i><span>'+source+'</span><q>'+line+'</q>'
   if(compare){
    const time=side.querySelector('.payTime')
    if(s.flags.compared&(1<<who))time.textContent='✓ '+time.textContent
    else if(self){
     const pick=document.createElement('button')
     pick.type='button'
     pick.textContent=time.textContent
     pick.dataset.compare=String(who)
     pick.setAttribute('aria-label','Mark hours for '+title.textContent+' · '+pick.textContent)
     pick.onclick=()=>{if(me)send({compareCard:true,beat:s.beat});else compareCard(who)}
     time.replaceWith(pick)
    }
   }
   card.append(side)
  }else if(self){
   const button=document.createElement('button')
   button.type='button'
   button.dataset.cardOpen=String(who)
   button.textContent=live?'Open my card':'Open for '+names[who]
   button.setAttribute('aria-label',button.textContent+' · '+title.textContent)
   button.onclick=()=>{
    if(!atTimecards()||live&&who!==me)return
    if(me)send({cardOpen:true,beat:s.beat})
    else openTimecard(who)
   }
   card.append(button)
  }else{
   const hold=document.createElement('div')
   hold.className='payHold'
   hold.textContent=names[who]+(mask&(1<<who)?' · Opened':' · Sealed')
   card.append(hold)
  }
 }
}
