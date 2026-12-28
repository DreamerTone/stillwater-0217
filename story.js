
// Each conversation beat belongs to one player. Rebuild the choices from their shared history.
function beginStory(long=false){
 return {...fresh(),long,responses:{},completed:[],story:true,beat:'wake',log:[],flags:{},files:[],chapter:0,route:[],ended:''}
}
const acts=['The weekend','A message from tomorrow','The third guest','The call downstairs','Something to take home','Daybreak']
const endings={
 passage:['The third fare',37,'At the diner, a woman opens the door with her elbow. She carries the life ring in both hands. The waitress drops a plate. Neither sister says a word for a long time. Then the one in the wet coat starts laughing and the other one joins in. Under the table, two cold hands quietly let go of your ankles.'],
 double:['Copy on both devices',34,'The first thing you do at sunrise is call each other. A second pair of voices answers. They are having the conversation you almost had at the diner. You leave them talking. On the third morning, one of them asks which pair of you owns the car.'],
 shore:['Two on the shore',7,'In daylight you take the boat back. The cabin is gone. In its place there are two dry rectangles in the grass, exactly the size of your screens. Your phones buzz at the same time. For once, it’s just each other.'],
 loop:['Read at 02:17',0,'The clock rolls over to 02:17. The first text arrives again. Both of you remember sending it. This time, beneath the typing dots, is a button marked Skip introduction.'],
 third:['Family sharing',6,'The backup completes. There are three accounts now. The third only comes online when one of you is asleep. It always knows how to finish the conversation.'],
 witness:['The witness',5,'A ranger recovers the memory card. You listen to the rescue call on the morning news. You hear yourselves breathing. Behind you, someone is quietly rehearsing the words you chose.'],
 stay:['Last seen yesterday',2,'Only one account signs out. The other is still moving the cursor around the empty room. Every night it draws a little door and waits for somebody to open it.'],
 bell:['One more crossing',4,'A boat noses out of the fog. A woman in a wet coat steps ashore and asks what year it is. Behind her the old desktop finally shuts down. In the morning there are three sets of footprints, all leading away from the water.']
}
function scriptFor(g){
 const [a,b]=names,f=g.flags,code=f.word||'paper moon',dock=f.place==='dock'
 const say=(who,...choices)=>({who,app:'Messages',choices})
 const file=(who,app,title,body,pic,...choices)=>({who,app,title,body,pic,choices})
 const photo=(...args)=>file(args[0],'Photos',...args.slice(1))
 const note=(...args)=>file(args[0],'Notes',args[1],args[2],null,...args.slice(3))
 const disk=(...args)=>file(args[0],'Archive',args[1],args[2],null,...args.slice(3))
 const tape=(...args)=>file(args[0],'Recorder',args[1],args[2],'sound',...args.slice(3))
 return {
 wake:say(0,['you awake? the cabin photos finally synced','hello','opening=photos'],['did you leave your laptop at the lake?','hello','opening=laptop'],['i just got a receipt for another night at the cabin','hello','opening=bill']),
 hello:say(1,[f.opening==='laptop'?'i’m literally on it. why?':f.opening==='bill'?'we checked out at eight. send me the receipt':'show me the boat one first please','choose','mood=soft'],['don’t open anything yet. i got a weird email too','mail','mood=wary']),
 mail:disk(1,'Stillwater Rentals · Checkout','The following item was left in Unit 3. One blue hair ribbon. Please arrange collection before sunrise. A guest has elected to wait with it.',['Forward to '+a,'ribbon','ribbon=yes']),
 ribbon:say(0,['that was tied around the handle of the shed','choose','memory=shed'],['there was a girl wearing that in the boat photo','choose','memory=boat']),
 choose:say(0,[f.memory==='boat'?'look at the end of the pier':'i’ll send the dock photo. look on the right','pier','place=dock'],[f.memory==='shed'?'there. that’s the shed.':'look at the shed. was that light on?','shed','place=shed']),
 pier:photo(0,'18:42 · Last crossing','A second shutter sound follows the first. The camera saved a three-second audio track.',4,['Share the live photo','pierReply','clip=water'],['Crop out the canoe and send','pierReply','clip=crop']),
 pierReply:say(1,[f.clip==='crop'?'the part you cut out is still moving on my end':'someone’s knocking on the bottom of the boat','under'],['you said you took this from the water. who took this one?','reverse']),
 under:tape(1,'Beneath the dock','Recovered audio caption · Three knocks. Water hitting wood. A woman takes a breath and says “Wait for me.”',['Play the knocks back','knocks','answer=yes'],['Mute the track','safe','answer=no']),
 knocks:say(0,['my desk just did that. three times.','safe'],['please tell me that was you knocking','safe']),
 reverse:photo(1,'18:43 · Camera two','Taken from the opposite bank. Both of you are listed as subjects. The camera belongs to a third guest.',0,['Look up the owner','owner'],['Close the photo','safe']),
 shed:photo(0,'19:18 · Outside the shed','The image has a handwritten caption. Hold the latch up or she’ll hear the spring.',5,['Send the original','shedReply','clip=original'],['Send only the caption','shedReply','clip=caption']),
 shedReply:say(1,[f.clip==='caption'?'that’s exactly what i was told as a kid':'zoom in on the window. there’s a desk in there','basement'],['i have the key. it was in my coat when i got home','key']),
 key:note(1,'Back of the key tag','A phone number is scratched out. Beneath it, in fresh blue ink, somebody has written your first name twice.',['Trace the scratched number','owner'],['Put the key away','safe']),
 basement:photo(1,'19:19 · Through the glass','The screen in the photograph shows the photo you just opened. There’s another window behind it.',6,['Read the window title','owner'],['Back away from the glass','safe']),
 owner:disk(1,'Account · M. Vale','Permanent guest. Check-in 13 October 1998. Last activity just now. The only shared file is named HOW TO TELL US APART.',['Share the file','safe','know=yes']),
 safe:say(1,[f.know?'it learns by reading this. give it a phrase. if it says it back we’ll know':'if something texts as me, ask for a code phrase. pick one','word'],['i don’t trust this chat. give me a phrase only we’d say','word']),
 word:say(0,['paper moon. like the sticker on your bag','remember','word=paper moon'],['two sugars. you always steal mine','remember','word=two sugars'],['last ferry. don’t type it back','remember','word=last ferry']),
 remember:say(1,['got it. i won’t write it down','future','promise=quiet'],['i’m saving it in a private note in case this crashes','private','promise=note']),
 private:note(1,'On this device only','If I forget who I am, ask me for “'+code+'”.',['Save locally','future']),
 future:disk(0,'Incoming transfer · Tomorrow','A file is arriving from '+b+'. It’s dated tomorrow morning. It contains the last 11 seconds of a video call.',['Accept the file','video','download=yes'],['Decline and block','blocked','download=no']),
 blocked:say(1,['why did you block me? it says you’re still watching','blockedFile'],['i got the same request from you. mine is already playing','blockedFile']),
 blockedFile:disk(1,'Recently deleted · Playing','You can hear someone typing on the other side of the speakers. The typing stops when you move the cursor.',['Restore the last frame','video'],['Pull the audio out instead','voice','listen=yes']),
 video:photo(0,'Tomorrow · 06:11','A single frame survives. The fire is still going. Look at the doorway before you advance.',1,['Advance one frame','closer'],['Turn off the picture','voice','listen=yes']),
 closer:photo(0,'Tomorrow · 06:11:01','Someone is standing where the door was. The caption reads “Finally, both of you are looking.”',2,['End video','warning','saw=yes'],['Send a still to '+b,'warning','saw=shared']),
 voice:tape(0,'Call transcript · 00:11','A voice identical to '+b+' whispers “I’m going to type something. Don’t believe it.” A chair scrapes across the floor.',['Send the transcript','warning']),
 warning:say(1,[f.saw==='shared'?'that picture just moved in the chat':'did you just send me our phrase?','challenge','fear=yes'],['there’s another cursor in here. it keeps copying me','challenge','fear=no']),
 challenge:say(0,['prove it’s you. what did we agree on?','proof','ask=yes'],['don’t say the phrase. tell me where we were standing','proof','ask=no']),
 proof:say(1,[f.ask==='yes'?code+'. now tell me what’s going on':dock?'on the pier. you almost dropped the camera':'by the shed. you kept trying the handle','double','proof=honest'],['i can picture the face you’re making. still not saying it in here','double','proof=silent']),
 double:say(0,['i got two replies. yours and one from inside the house','trust','belief=friend'],['which one of you just sent me a picture of my chair?','trust','belief=doubt']),
 trust:say(1,['let me take over. i can see a camera in the corner','hallway','plan=look'],['stop typing. there’s a door opening behind the chat','hallway','plan=hide']),
 hallway:disk(1,'Camera permission · Hall 03','The rental account still has one active feed. Whoever is watching must lock the door. The other player must cut the feed. If you’re alone, do both.',['Connect to Hall 03','guard']),
 guard:disk(1,'Hall 03 · Connected','Keep an eye on the small feed. Wait for the door to open, then use the buttons on the feed.',['Show the feed again','guard']),
 after:say(0,[f.plan==='hide'?'you were right. it was in the hall':'i saw its hands. how did you know to look there?','confess'],['we cut the feed. why can i still hear breathing?','confess']),
 confess:say(1,['i’ve been here before. my aunt used to run the ferry','ledger','family=yes'],['i found a name inside the camera. M. Vale.','ledger','family=no']),
 ledger:note(1,'Last page of the guest book','13 October 1998\n\nMara Vale. One passenger missing after the last crossing. Her sister left the computer on in case she wrote back.\n\n'+(f.family==='yes'?'The signature belongs to your aunt.':'A blue ribbon is pressed into the spine.'),['Read the margin','margin','read=yes'],['Call the number in the book','call','read=no']),
 margin:note(0,'In the margin','“It sends you a copy of someone you love. The real one is still outside. If she taps three times, ring the ferry bell. Never open the front door.”',['Send the warning','plea','bell=yes']),
 call:tape(0,'Line open · 27 years','An operator reads the date. Beneath the static, a woman says “I’m on the wrong bank. Please give me a light.”',['Leave the line open','plea','line=open'],['Hang up','plea','line=shut']),
 plea:say(0,['we have to get her across. she’s been waiting for years','rescue','intent=rescue'],['whatever it is, i’m getting us out first','erase','intent=erase'],['i want proof. send everything to the ranger','report','intent=report']),
 rescue:say(1,[f.bell?'the note said ring the bell. give me the dock controls':'there’s an old ferry app in the backup. let me try','ferry'],['she asked for a light. turn the porch lamp on','porch']),
 ferry:photo(1,'Remote dock · No signal','A bell is wired to the landing. The cable disappears beneath the water. Someone on the far bank raises a hand.',4,['Ring the ferry bell','bell','signal=bell'],['Switch on the cabin light','porch']),
 bell:tape(1,'Dock microphone','The bell rings once. Something knocks three times under the floor. A second voice asks to be let in.',['Keep the door shut','returning','door=shut'],['Release the front latch','inside','door=open']),
 porch:photo(0,'Porch light · On','A shadow crosses the upstairs window. The cabin only has one floor.',0,['Switch it off','returning','signal=dark'],['Open the door for her','inside','door=open']),
 inside:photo(1,'Hall 03 · Local copy','She is much closer than the camera should allow.',10,['Disconnect the camera','chase','danger=yes']),
 erase:disk(0,'Remove shared album','Two devices will lose access. A third device has requested a copy of your messages.',['Erase the messages too','gone','erase=all'],['Keep a copy of our conversation','copy','erase=some']),
 gone:say(1,['i can still see the first thing you sent tonight','chase'],['it’s deleting my name from the contacts','chase']),
 copy:note(1,'Recovered draft','“'+code+'. See? I can be whoever you want. Please let me stay.”',['Delete the draft','chase','draft=gone'],['Save the draft','chase','draft=kept']),
 report:disk(0,'County ranger · Outbox','The old station is still receiving mail. Choose an attachment.',['Attach the original photos','dispatch','evidence=photos'],['Attach the entire chat','dispatch','evidence=chat']),
 dispatch:say(1,[f.evidence==='photos'?'the ranger says there’s a woman in every reflection':'he says the chat has three authors','chase'],['he called me by the wrong name. i’m hanging up','chase']),
 returning:say(0,['there’s a boat coming back. stay with me','chase'],['i can see the reflection but there’s no boat','chase']),
 chase:disk(0,'Remote session requested','Someone is trying the handle on your side of the door. Both players must hold the button together until the footsteps stop.',['Hide under the desk','hide']),
 hide:disk(0,'Under the desk','Stay quiet.',['Hide again','hide']),
 breathe:say(1,['are you still there? send me something only you would say','answer'],['it stopped. i can hear birds outside','answer']),
 answer:say(0,[code+'. i’m still here','echo','reply=code'],[dock?'i owe you another day on the lake':'i’m never going near that shed again','echo','reply=memory'],['i think i should stay with her','echo','reply=stay']),

 echo:say(1,[f.reply==='stay'?'what do you mean stay? you promised we’d leave together':'you just sent that exact message twice','twice'],['i’m getting a call from your account. should i answer?','ring']),
 twice:say(0,['forward both to me. i want to see what changed','forward','pair=read'],['delete the older one. keep talking to me','deleted','pair=delete']),
 forward:note(1,'Compare messages · Drafts',a+' · 04:56\n'+(f.reply==='code'?code+'. i’m still here':f.reply==='stay'?'i think i should stay with her':dock?'i owe you another day on the lake':'i’m never going near that shed again')+'\n\n'+a+' · 04:55\nI am still here. I am still here. I am still here. I am still here. I am still here.',['Forward both copies','forwarded'],['Unsend the second one','deleted']),
 forwarded:say(0,['04:55 was before i even typed it.','clock'],['the earlier one is mine. i typed it under the desk','admit','secret=yes']),
 clock:disk(0,'Restore previous desktop','Go back one minute? Open applications will close. Messages delivered before 04:56 will remain in the conversation.',['Restore 04:55','rewind','rewind=yes'],['Leave it alone','ring']),
 rewind:say(1,['i remember this part. you told me not to answer the call','ring','warn=yes'],['why do i have your half of the conversation now?','mirror']),
 deleted:say(1,['it just unsent one of MY messages. i can’t remember which.','missing'],['it came back as a missed call','ring']),
 missing:say(0,[f.mood==='wary'?'you were trying to warn me. something about an email.':'we were talking about our weekend. remember the canoe?','admit'],['tell me one thing that really happened that night','real']),
 real:say(1,[dock?'i tied the boat up twice. the first knot came undone.':'i never told you i unlocked the shed.','admit'],['we weren’t alone. there was a woman in the back seat.','mirror']),
 admit:say(1,[f.family==='yes'?'my aunt said she hears that bell every october':'i found a ribbon in my pocket when we got home','ring'],['i thought if i kept you talking it couldn’t get in','mirror']),
 mirror:photo(1,'Shared screen · Other participant','Someone is using your name. Their desktop shows both of you as offline.',6,['Disconnect the other participant','sever','blocked=yes'],['Let them share their screen','incoming']),
 sever:say(0,['i’m still here. did it work?','last'],['something is calling again. i need you to answer','incoming']),
 ring:say(0,[f.warn?'i changed my mind. pick it up.':'answer it. put me on speaker','incoming','answerCall=yes'],['decline. send it to voicemail','missed','answerCall=no']),
 incoming:photo(1,'Incoming video · '+a,'The camera is lying on its side. The other end is completely silent.',8,['Switch to the rear camera','turn','turn=yes'],['Cover the lens','blind','turn=no']),
 turn:photo(1,'Rear camera · Live','You see your own cursor move across the far wall.',9,['End call','panicCall'],['Ask who is holding it','panicCall','asked=yes']),
 blind:tape(1,'Audio only','Your hand covers the camera. The tapping comes from the other side of your palm.',['Hang up','missed'],['Lift your hand','turn']),
 missed:tape(1,'Voicemail · 04:57','“I don’t need you to open the door now. I just needed you to keep the line open long enough to learn the way back.”',['Delete voicemail','last','keptCall=no'],['Save voicemail','last','keptCall=yes']),
 panicCall:say(0,[f.asked?'i heard it say my name. i never told it my name.':'close it. close everything.','last'],['if i go quiet, sign me out first','last']),


 last:say(1,[f.reply==='stay'?'no. we leave together.':'i believe you. sign us both out','final','vote=leave'],['save it all. i can’t lose this conversation','final','vote=keep'],['let me go first. wait until my light goes out','final','vote=apart']),
 final:disk(0,'End shared session',b+' asked you to '+({leave:'leave together',keep:'keep the conversation',apart:'wait behind'}[f.vote]||'leave')+'. The cursor is already hovering over the other option.',['Sign out together','finish','exit=both'],['Keep the desktop online','finish','exit=keep'],['Sign out only '+b,'finish','exit=one'])
 }
}



function endingFor(f){
 if(f.exit==='one')return 'stay'
 if(f.keptCall==='yes'&&f.exit==='keep')return 'third'
 if(f.exit==='keep')return f.vote==='keep'||f.draft==='kept'?'third':'loop'
 if(f.door==='open'||(f.reply==='code'&&f.proof==='honest'&&f.ask==='yes'&&f.promise==='note'))return 'third'
 if(f.intent==='report'&&f.evidence==='photos')return 'witness'
 if(f.signal==='bell'&&f.door==='shut')return 'bell'
 if(f.vote==='apart'&&f.reply==='stay')return 'stay'
 if(f.rewind==='yes'&&f.blocked!=='yes')return 'loop'
 if(f.vote==='keep'&&f.erase!=='all')return 'loop'
 return 'shore'
}
function storyPage(){return pageFor(s)}
function storySave(){
 s.pair=[...names]
 if(typeof bookmarkNight==="function")bookmarkNight()
 if(!s.browsing&&(s.route.length||s.ending||s.revisit))saveSession(s.long?'stillwater-long':'stillwater-story')
 send({state:s,names,ink});render()
}
function storyAdvance(index){
 const step=storyPage(),choice=step?.choices[index]
 if(!choice||step.type==='V'||s.app!==step.app||hall||hunt)return
 if(typeof canLeaveMugs==="function"&&!canLeaveMugs())return
 if(typeof canLeaveCards==="function"&&!canLeaveCards())return
 if(typeof canLeaveFocus==="function"&&!canLeaveFocus())return
 const [line,destination,tag]=choice
 const next=through(s,destination)
 recordChoice(step,index,next)
 const from=s.beat
 const speaker=live&&step.app!=='Messages'?s.owner:step.who
 if(step.app==='Messages'){
 s.log.push([speaker,line])
 }else{
 if(step.pic==='sound'&&!s.long)effect('knock')
 s.files.push([step.title,line,step.pic,step.body,step.app,step.cue||null])
 s.log.push([speaker,'↗ '+line+' · '+step.title,true])
 }
 if(tag){const [k,v]=tag.split('=');s.flags[k]=v}
 s.history=false;s.route.push(s.beat)
 if(next==='finish'){
 s.ending=s.long?newEnd(s):endingFor(s.flags);s.chapter=5;s.owner=0;openApp('Ending');storySave()
 if(s.ending==='third'||s.ending==='loop')ambush()
 return
 }
 const chapters={future:1,double:2,after:3,plea:3,breathe:4}
 s.chapter=chapters[next]??s.chapter
 s.level=s.chapter
 s.beat=next
 if(next==='rewind'){
 const first=s.log.find(t=>!t[2])
 if(first)s.log.push([1,first[1]])
 }
 if(next==='deleted'){
 const old=s.log.findIndex(t=>t[0]===1&&!t[2])
 if(old!==-1)s.log[old]=[1,'This message was unsent.',true]
 }
 if(next==='double'){
 s.log.push([1,'ignore that. it’s '+s.flags.word+'. i’m outside your door.'])
 }
 if(next==='plea')s.log.push([2,'I can see your light from here.'])
 if(next==='breathe')s.log.push([2,'You can breathe now.'])
 if(next==='confess')s.log.push([2,s.log.find(t=>!t[2])?.[1]||'you awake?'])
 const dest=storyPage()
 s.owner=live?dest.who:0
 openApp(dest.app)
 if(typeof armLine==='function')armLine(next)
 storySave()
 if(s.line)return
 if(next==='guard')startCamera()
 else if(next==='hide')startHunt(2)
 else if(next==='powertrial')startHunt(1)
 else if(next==='sealtrial')startHunt(0)
 else if(s.long&&nightEvent(from,next,step))return
 else if(next==='panicCall'){send({strike:0});strike(0)}
 else if(next==='rewind'){send({strike:1});strike(1)}
 else if(next==='warning'&&s.flags.saw){send({strike:0});strike(0)}
 else if(next==='double'||next==='plea'){effect('knock')}
 else if(next==='inside'){effect('visitor')}
 else if(next==='breathe'){ambush()}
 else if(next==='blockedFile'||next==='copy'||next==='safe'){flicker(5);send({glitch:5})}
 else effect(step.app==='Messages'?'ping':'switch')
}
function storyHandle(a){
 if(a==='transcript'&&s.ending){openApp(s.app==='Ending'?'Messages':'Ending');storySave();return}
 if(hall||specialStoryAction(a))return
 if(a==='storyNew'&&s.ending){openApp('New story');storySave();return}
 if(a==='cancelNew'&&s.ending){openApp('Ending');storySave();return}
 if(a==='confirmNew'&&((s.ending&&s.app==='New story')||(!s.ending&&s.app==='Reset story'))){clearCamera();clearVote();s={...beginStory(s.long),untimed:!!s.untimed};ink=[];storySave();return}
 if(s.ending)return
 if(a==='storyRestart'){openApp('Reset story');storySave();return}
 if(/^reply[0-2]$/.test(a)){storyAdvance(+a.at(-1));return}
 if(a==='continueStory')openApp(storyPage().app)
 else if(a==='pass'&&live){
 if(s.beat==='borrowed')return
 if(storyPage().app==='Messages')return
 s.owner=1-s.owner
 }
 else if(a==='zoom'){s.big=!s.big;s.x=s.y=0;ink=[]}
 else if(a==='close')openApp('')
 else if(Object.hasOwn(art,a)||a==='Help')openApp(a)
 else if(a==='history'){s.history=!s.history;s.scroll=0}
 else if(a.startsWith('replay')){effect('knock');return}
 else return
 storySave()
}
function attachment(pic,index=""){
 if(pic==='sound')return '<div class="wave">'+Array.from({length:46},(_,i)=>`<i style="height:${8+(i*17%38)}px"></i>`).join('')+'</div>'+button('▶ Play signal','replay'+index)
 if(pic>=40)return paneShot(pic-40)
 if(pic>=20)return photoPlate(pic)
 if(pic>=8)return corridor(pic-8)
 return pic===null?'':scene(pic)
}
function conversation(){
 const log=s.history?s.log:s.log.slice(-4)
 // A local copy alone contains the unsent line. The real transcript and
 // the other player's choices never change.
 if(!comfort.calm&&s.long&&!s.history&&s.responses.cleanpane===1&&
   ['stolen','challenge'].includes(s.beat)&&(!live||me===(s.responses.sink||0))){
  log.push([me,'if you can still read this, don’t tell '+names[1-me]+'. i’m on their side of the glass now.'])
 }
 return `<div class="conversation">${s.log.length>3?button(s.history?'Latest messages':'Earlier messages','history','history'):''}${log.length?log.map(([n,line,link])=>`<div class="bubble ${n===(live?me:0)?'mine':''} ${link?'attachment':''}"><small>${n===2&&link?'Shared desktop':names[n]||'Mara · Guest'}</small><br>${line}</div>`).join(''):'<p>Last seen at the lake · 6 hours ago</p>'}</div>`
}
function storyView(){
 if(s.ending){
 if(s.app==='New story')return '<h2>Start a new story?</h2><p>This replaces the saved ending, texts and chapter bookmarks on the host’s device.</p>'+(me?'<p>Waiting for the host.</p>':button('Keep this ending','cancelNew')+' '+button('Start over','confirmNew'))
 if(s.app==='Messages')return button('Back to ending','transcript')+s.log.map(([n,line,link])=>`<div class="bubble"><small>${n===2&&link?'Shared desktop':names[n]||'Mara · Guest'}</small><br>${line}</div>`).join('')
 const [title,pic,body]=endings[s.ending]
 return attachment(pic)+`<small>DAYBREAK · ENDING ${Object.keys(endings).slice(2).concat(['passage','double']).indexOf(s.ending)+1} / ${s.long?8:6}</small><h2>${title}</h2><p>${body}</p>`+button('Read your texts','transcript')+(me?'':' '+button('New story','storyNew'))+(typeof chapterMenu==='function'?chapterMenu():'')
 }
 const step=storyPage(),active=s.app===step.app
 const back=button('Continue in '+step.app+' →','continueStory','primary')
 if(s.app==='Help')return '<h2>After Hours</h2><p>Choose texts as yourself. The other player gets the message and replies. The glowing app continues your story. You can draw while waiting. When two answers are requested, each player taps their own choice. The waiting player can cancel messages that appear in their outbox. The host can resume after a break with a new invite. For Hall 03, the watcher locks the door, then the other player cuts the feed.</p>'+back+' '+button('Restart…','storyRestart')
 if(s.app==='Reset story')return '<p>Erase the current story, any saved ending and chapter bookmarks, and start over?</p>'+(me?'':button('Start over','confirmNew'))+' '+back
 let html=`<small class="chapter">${s.long?longProgress():'0'+(s.chapter+1)+' / '+acts[s.chapter]}</small>`
 if(active&&step.type==='V')return html+votingPage(step)
 if(active&&s.long)html+=pairCaption()
 if(active&&s.beat==='borrowed'&&(!live||me===0)&&moments.agree.answers[s.responses.agree]){
  html+='<div class="memoryTest"><small>YOUR SENT TEXT · '+names[0]+'</small><br>'+moments.agree.answers[s.responses.agree]+'</div>'
 }
 if(s.app==='Messages')html+='<div class="contact"><b>'+names[live?1-me:1-step.who]+'</b> · '+(live?'Connected':'Shared desktop')+'</div>'+conversation()
 else if(active){
 const last=s.log.at(-1)
 if(last&&!last[2])html+=`<div class="preview"><strong>${names[last[0]]||'Mara'}</strong> &nbsp;${last[1]}</div>`
 html+=`<h2>${step.title}</h2>${step.type==="L"?scanView(step):attachment(step.pic)}<p class="${s.app==='Notes'?'sheet':'storyText'}">${step.body}</p>`
 }else{
 const files=s.files.filter(t=>s.app==='Archive'||t[4]===s.app)
 html+=files.length?files.slice().reverse().map((file)=>{const [title,line,pic,body]=file;return `<h2>${title}</h2>${attachment(pic,s.files.indexOf(file))}<p class="storyText">${body}</p><small>${line}</small>`}).join(''):'<p>No shared files yet.</p>'
 }
 if(!active)return '<div class="return">'+back+'</div>'+html
 if(hall)return html+'<p>Use the Hall 03 window.</p>'
 const role=step.app==='Messages'?step.who:(live?s.owner:step.who)
 const yourTurn=!live||role===me
 if(!yourTurn&&s.beat==='chase')return html+'<div class="typing">Wait for '+names[role]+' to hide. Then hold together.</div>'
 if(!yourTurn&&step.app==='Messages')return html+'<div class="typing"><i></i><i></i><i></i> '+names[role]+' is typing…</div><div class="reserve" aria-hidden="true"></div>'
 return html+`<div class="actions storyActions"><small>${yourTurn?(step.app==='Messages'?'Send as ':'Choose as ')+names[role]:names[role]+(s.app==='Messages'?' is typing…':' is choosing…')}</small>${step.choices.map(([text],i)=>button(text,'reply'+i)).join('')}</div>`
}

function storyMove(beat){
 s.beat=beat;s.history=false;ink=[]
 if(beat==='after')s.chapter=3
 if(beat==='breathe')s.chapter=4
 s.level=s.chapter
 const dest=storyPage()
 s.owner=live?dest.who:0;openApp(dest.app)
 storySave()
 if(beat==='breathe')ambush()
}
