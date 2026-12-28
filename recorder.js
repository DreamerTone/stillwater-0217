// Only the host resolves a clip. Both machines receive the same replay cue
// through the normal cue channel and apply their own volume and captions.
let lastReplayAt=-Infinity
function replayFile(index){
 let cue
 if(index==null||index===''){
  const page=storyPage()
  if(page?.pic!=='sound')return
  cue=page.cue
 }else{
  if(!/^\d+$/.test(String(index)))return
  const file=s.files[Number(index)]
  if(!file||file[2]!=='sound')return
  cue=file[5]
  // Older saves stored the title, but not the corresponding instrument.
  if(!cue)cue=Object.values(moments).find(m=>m.pic==='sound'&&m.title===file[0])?.cue
 }
 const now=performance.now()
 if(now-lastReplayAt<120)return
 lastReplayAt=now
 // Original short-story scenes threaded through Long Night use knocks.
 playCue('tape:'+(cue||'knock'))
}
