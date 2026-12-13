(() => {
'use strict';
const api=window.whovilleFinaleAPI;if(!api)return;
const $=s=>document.querySelector(s), root=$('#screen-mission7'), key='whovilleMission7HeartV2', oldKey='whovilleMission7HeartV1';
const HEART_DIGITS=['2','4','1','2','6'];
let state={progress:0,ready:false,steps:[],finalSeen:false};
try{
  const x=JSON.parse(localStorage.getItem(key));
  if(x&&typeof x==='object') state={...state,...x,progress:Math.max(0,Math.min(5,Number(x.progress)||0)),ready:!!x.ready,steps:Array.isArray(x.steps)?x.steps:[],finalSeen:!!x.finalSeen};
  else {
    const old=JSON.parse(localStorage.getItem(oldKey));
    if(old&&typeof old==='object') state.ready=!!old.ready;
  }
}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{const s=$('#m7status');if(s)s.textContent='Progress could not be saved in this browser.';}}
const assets='';
const messages=['A small heart …','Our heart is growing!','Together we grow!','Our strengths make us stronger!','Almost there!','MISSION COMPLETE!'];
let view='intro', phase=0, lastHeartCount=state.progress;
const materials=[['mission1-role-cards.png','Role cards'],['team-board-4.png','Team Board · 4'],['team-board-5.png','Team Board · 5']];
const reflect=[...Array.from({length:5},(_,i)=>[`reflection-puzzle-${i+1}.png`,['My reflection','Your strength','Thank you','Keep growing','Our team'][i]]),[assets+'team-heart.webp','Our Team Heart']];
const phases=[['PLAN','TEAM WORK','Sprecht darüber, warum ihr euch für eure Aufgaben entschieden habt und welche Stärken ihr einbringt.','ui-teamwork.png',materials],['ESCAPE ROOM','TEAM WORK','Read and think. Share your ideas. Solve the tasks together. Find the next clue.','home-lock.png',[]],['REFLECT','TEAM WORK','Reflektiert eure Zusammenarbeit. Haltet eure gemeinsamen Stärken auf dem Teamherz fest.','ui-reflect.png',reflect],["FIND THE GRINCH’S HEART!",'CLASS WORK','Trefft euch vorne. Find the Grinch’s heart!','hotspot.png',[]]];
function button(text,fn,cls='primary'){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.onclick=fn;return b;}
function stopAllAudio(except=null){root.querySelectorAll('audio').forEach(a=>{if(a!==except&&!a.paused)a.pause();});}
function audio(name,label,{onTime=null,onEnded=null}={}){const box=document.createElement('div'),b=button(label,async()=>{if(!a.paused){a.pause();return;}stopAllAudio(a);try{await a.play();}catch{msg.textContent='Audio could not be played. Tap again.';}}),a=document.createElement('audio'),msg=document.createElement('p');a.preload='metadata';a.src=assets+name;a.onplay=()=>{b.textContent='■ PAUSE';msg.textContent='';};a.onpause=()=>{if(!a.ended)b.textContent=label;};a.onended=()=>{b.textContent=label;if(onEnded)onEnded();};if(onTime)a.ontimeupdate=()=>onTime(a.currentTime,a);box.className='m7audio';box.append(b,a,msg);return {box,a,button:b};}
function image(src,alt,cls=''){const im=document.createElement('img');im.src=src;im.alt=alt;if(cls)im.className=cls;return im;}
function heading(t){const h=document.createElement('h2');h.textContent=t;return h;}
function talkTogether(){const wrap=document.createElement('div');wrap.className='m7talk';const p=document.createElement('strong');p.textContent='💬 Talk together.';const chime=button('🔔 TALK TOGETHER',()=>{api.playTalkChime?.();},'m7music');wrap.append(p,chime);return wrap;}
function open(v){view=v;root.dataset.view=v;api.show();render();}
function render(){stopAllAudio();const content=$('#m7content');content.replaceChildren();root.dataset.view=view;api.syncNav?.(view);
  if(view==='intro'||view==='assignment'){
    const intro=view==='intro';
    const card=document.createElement('div');card.className='story-card m7-story-card';
    const media=document.createElement('div');media.className='story-image-wrap';
    media.append(image(assets+(intro?'lock-cindy-grinch.webp':'lock-cindy.webp'),intro?'Cindy Lou and the Grinch':'Cindy Lou'));
    const side=document.createElement('div');side.className='story-side';
    const eyebrow=document.createElement('div');eyebrow.className='eyebrow';eyebrow.textContent='THE ESCAPE ROOM';
    side.append(eyebrow,heading(intro?'LOOK AND LISTEN':'YOUR MISSION'));
    const track=audio(intro?'lock-start.m4a':'lock-mission.m4a','▶ PLAY AUDIO');
    track.button.className='primary audio-button';
    track.box.className='m7-story-audio';
    side.append(track.box);
    const talk=document.createElement('div');talk.className='story-talk';
    const talkText=document.createElement('p');talkText.textContent='💬 Talk together.';
    const chime=button('🔔 TALK TOGETHER',()=>{api.playTalkChime?.();},'primary talk-signal');
    talk.append(talkText,chime);side.append(talk);
    if(!intro){const steps=document.createElement('div');steps.className='m7actions m7-story-actions';for(const [icon,t] of [['📖','READ & THINK'],['💬','SHARE YOUR IDEAS'],['🧩','SOLVE TOGETHER'],['🔎','FIND THE NEXT CLUE']]){const e=document.createElement('div');e.textContent=icon+' '+t;steps.append(e);}side.append(steps);}
    const actions=document.createElement('div');actions.className='mission-page-nav m7-story-nav';
    actions.append(button('← BACK',()=>intro?api.home():open('intro'),'primary mission-back'),button(intro?'NEXT →':'YOUR WORK PLAN →',()=>open(intro?'assignment':'plan'),'primary'));
    side.append(actions);card.append(media,side);content.append(card);return;
  }
  if(view==='plan'){
    const goal=document.createElement('div');goal.className='goal-strip';goal.innerHTML='<img class="goal-flag" src="ui-goal.png" alt=""><div><div class="mini-label">YOUR GOAL</div><h2><span class="decorate-title">The Grinch Escape Room</span>Bring Christmas back to Whoville!</h2></div>';content.append(goal);const title=heading('YOUR WORK PLAN');title.className='timeline-title';content.append(title);const row=document.createElement('div');row.className='m7timeline';
    phases.forEach(([name,social,txt,pic,items],i)=>{const card=document.createElement('article');card.className='m7step'+(i===phase?' current-phase':'');const n=image(`number-0${i+1}.webp`,String(i+1),'m7number');const socialImg=image(social==='CLASS WORK'?'ui-class-work.png':'ui-teamwork.png',social,'m7social');const motif=image(pic,'','m7motif');const h=heading(name),p=document.createElement('p');p.textContent=txt;card.append(n,socialImg,motif,document.createTextNode(social),h,p);if(items.length){const label=document.createElement('b');label.textContent='WHAT DO YOU NEED?';card.append(label);const group=document.createElement('div');group.className='m7materials';items.forEach(([src,label],j)=>{const b=button('',()=>api.material(items,j),'m7material');b.append(image(src,label),document.createTextNode(label));group.append(b);});card.append(group);}if(i===1)card.append(button('YOUR MISSION',()=>open('assignment')));if(i===3)card.append(button('FIND THE HEART →',()=>{state.ready=true;save();api.home();}));card.append(button(state.steps.includes(i)?'✓ DONE · UNDO':'✓ MARK DONE',()=>{state.steps=state.steps.includes(i)?state.steps.filter(x=>x!==i):[...state.steps,i];phase=i;save();render();},'m7mark'));card.addEventListener('click',e=>{if(!e.target.closest('button')){phase=i;render();}});row.append(card);});content.append(row);return;
  }
  renderHeart(content);
}
function heartPx(count){return [64,88,116,146,178,215][Math.max(0,Math.min(5,count))];}
function renderHeart(content){
  const count=state.progress, complete=count===HEART_DIGITS.length, grew=count!==lastHeartCount;
  const panel=document.createElement('div');panel.className='m7heartpanel'+(complete?' m7complete':'');
  panel.append(heading(complete?'MISSION COMPLETE!':'Our Growing Heart'));
  const heart=button('',()=>{if(!complete)openCode();},'m7heart');
  heart.setAttribute('aria-label',complete?'Our full heart':'Enter one heart number');
  heart.append(image(assets+'heart.jpg','Our growing heart'));
  heart.style.width=heartPx(count)+'px';
  panel.append(heart,heading(messages[count]));
  if(grew&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const from=heartPx(lastHeartCount),to=heartPx(count);
    heart.animate([{width:from+'px',transform:'scale(.92)'},{width:to+'px',transform:'scale(1.08)'},{width:to+'px',transform:'scale(1)'}],{duration:900,easing:'cubic-bezier(.2,.8,.2,1)'});
  }
  lastHeartCount=count;
  const dots=document.createElement('div');dots.className='m7dots';dots.textContent=Array.from({length:5},(_,i)=>i<count?'✓':'○').join('  ');panel.append(dots);
  if(!complete){
    const helper=document.createElement('p');helper.className='m7hearthelper';helper.textContent='One heart. One number. Bring the numbers together.';
    panel.append(helper,button('ENTER ONE NUMBER',openCode));content.append(panel);return;
  }
  const finale=document.createElement('div');finale.className='m7finale-reveal';
  if(grew) finale.hidden=true;
  const stage=document.createElement('div');stage.className='m7finalstage';
  const first=image('heart-scene-before.webp','Cindy Lou and the Grinch standing together','m7finalimage'+(state.finalSeen?'':' active'));
  const second=image('heart-scene-embrace.webp','Cindy Lou and the Grinch hugging','m7finalimage'+(state.finalSeen?' active':''));
  stage.append(first,second);finale.append(stage);
  const finalMessage=document.createElement('div');finalMessage.className='m7finalmessage';finalMessage.hidden=!state.finalSeen;
  const p=document.createElement('p');p.textContent='You saved Christmas!\nYou discovered your strengths.\nYou worked together.\nYou made our heart grow.\nDifferent strengths. One team. One heart.\nMerry Christmas, Christmas Helpers!';finalMessage.append(p);
  const songs=document.createElement('div');songs.className='m7songs';songs.append(audio('christmas-chorus.m4a','▶ OUR CHRISTMAS CHORUS').box,audio('christmas-song.mp3','▶ OUR CHRISTMAS SONG').box);finalMessage.append(songs);
  const finalAudio=audio('heart-dialogue.m4a','▶ PLAY AUDIO',{onTime:t=>{const embrace=t>=49.4;first.classList.toggle('active',!embrace);second.classList.toggle('active',embrace);},onEnded:()=>{state.finalSeen=true;save();first.classList.remove('active');second.classList.add('active');finalMessage.hidden=false;finalMessage.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});}});
  finale.append(finalAudio.box,finalMessage);panel.append(finale);content.append(panel);
  if(grew){setTimeout(()=>{finale.hidden=false;finale.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});},1000);}
}
function openCode(){
  let code=$('#m7code');
  if(!code){
    code=document.createElement('dialog');code.id='m7code';
    code.innerHTML='<form><h2>Enter one heart number!</h2><input aria-label="Heart number" inputmode="numeric" pattern="[0-9]" required maxlength="1"><p class="m7codehint">One heart = one number.</p><p role="status"></p><button class="primary">CHECK</button><button type="button">CANCEL</button></form>';
    root.append(code);
    code.querySelector('button[type=button]').onclick=()=>code.close();
    code.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const input=code.querySelector('input'),v=input.value.trim(),msg=code.querySelector('p[role=status]');
      const expected=HEART_DIGITS[state.progress];
      if(v!==expected){msg.textContent='Try again!';return;}
      if(state.progress>=HEART_DIGITS.length){msg.textContent='The heart is already complete.';return;}
      lastHeartCount=state.progress;state.progress+=1;state.finalSeen=false;save();input.value='';msg.textContent='';code.close();render();
    };
  }
  code.showModal();code.querySelector('input').focus();
}
$('#m7settings').onclick=()=>{
  const d=document.createElement('dialog');d.className='m7settings';d.append(heading('TEACHER · HEART SETTINGS'));
  const p=document.createElement('p');p.textContent='Heart numbers: 2 · 4 · 1 · 2 · 6. Each heart gives one number.';d.append(p);
  d.append(button('RESET HEART ONLY',()=>{if(confirm('Reset only the heart? All other data stays unchanged.')){state.progress=0;state.finalSeen=false;lastHeartCount=0;save();d.close();render();}}),button('CLOSE',()=>d.close()));
  d.onclose=()=>d.remove();document.body.append(d);d.showModal();
};
new MutationObserver(()=>{if(!root.classList.contains('active'))stopAllAudio();}).observe(root,{attributes:true,attributeFilter:['class']});
$('#m7back').onclick=()=>open('plan');$('#m7home').onclick=()=>api.home();
window.whovilleFinale={start:()=>open('intro'),plan:()=>open('plan'),assignment:()=>open('assignment'),heart:()=>open('heart'),ready:()=>state.ready,complete:()=>state.progress===HEART_DIGITS.length};
})();
