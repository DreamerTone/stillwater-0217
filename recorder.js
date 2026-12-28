// Assign a distinct instrument to recordings that shared the room's ambience.
// The story uses these same cues on entry, after votes and when saving files.
const recordingTracks=new Map([
 ['Beneath the dock','dockMic'],['Call transcript · 00:11','chair'],
 ['Line open · 27 years','crackle'],['Dock microphone','bellDock'],
 ['Audio only','palm'],['Voicemail · 04:57','voicemail']
])
for(const [beat,cue] of Object.entries({
 receipt:'diner',beforework:'ceramic',cutline:'crossed',pilot:'pilothouse',
 boltbed:'sleeve',tension:'winch',wetsignal:'hull',replyradio:'radio',
 reach:'nail',powerout:'towel',bench:'bench',innervoice:'echoBreath',
 maraname:'typewriter',ruthname:'handset'
})){
 const page=moments[beat]
 page.cue=cue
 recordingTracks.set(page.title,cue)
}

// Only the host resolves a clip. Both machines receive the same replay cue
// through the normal cue channel and apply their own volume and captions.
let lastReplayAt=-Infinity
function replayFile(index){
 let cue
 if(index==null||index===''){
  const page=storyPage()
  if(page?.pic!=='sound')return
  cue=recordingTracks.get(page.title)||page.cue
 }else{
  if(!/^\d+$/.test(String(index)))return
  const file=s.files[Number(index)]
  if(!file||file[2]!=='sound')return
  cue=recordingTracks.get(file[0])||file[5]
  // Older saves stored the title, but not the corresponding instrument.
  if(!cue)cue=Object.values(moments).find(m=>m.pic==='sound'&&m.title===file[0])?.cue
 }
 const now=gameNow()
 if(now-lastReplayAt<120)return
 lastReplayAt=now
 playCue('tape:'+(cue||'knock'))
}
