(() => {
'use strict';
const api=window.whovilleFinaleAPI;if(!api)return;
const $=s=>document.querySelector(s), root=$('#screen-mission7');
const key='whovilleMission7HeartV2', legacyKey='whovilleMission7HeartV1';
const DEFAULT_CODE='24126';
let state={code:DEFAULT_CODE,complete:false,ready:false,steps:[],finalSeen:false};
try{
  const current=JSON.parse(localStorage.getItem(key));
  if(current&&typeof current==='object'){
    state={...state,...current};
    if(typeof state.code!=='string'||!/^[0-9]{1,8}$/.test(state.code))state.code=DEFAULT_CODE;
    state.complete=!!state.complete;state.ready=!!state.ready;state.finalSeen=!!state.finalSeen;
    state.steps=Array.isArray(state.steps)?[...new Set(state.steps.filter(Number.isInteger))]:[];
  }else{
    const old=JSON.parse(localStorage.getItem(legacyKey));
    if(old&&typeof old==='object'){
      state.ready=!!old.ready;
      state.steps=Array.isArray(old.steps)?[...new Set(old.steps.filter(Number.isInteger))]:[];
      state.finalSeen=!!old.finalSeen;
      state.complete=Array.isArray(old.used)&&(old.used.includes(DEFAULT_CODE)||old.used.length>=5);
    }
  }
}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{const s=$('#m7status');if(s)s.textContent='Progress could not be saved in this browser.';}}
const assets='';
let view='intro', phase=0, lastComplete=state.complete, autoStartFinal=false;
const materials=[['mission1-role-cards.png','Role cards'],['team-board-4.png','Team Board · 4'],['team-board-5.png','Team Board · 5']];
const reflect=[...Array.from({length:5},(_,i)=>[`reflection-puzzle-${i+1}.png`,['My reflection','Your strength','Thank you','Keep growing','Our team'][i]]),[assets+'my-growth.png','My growth'],[assets+'team-heart.webp','Our Team Heart']];
const phases=[['PLAN','TEAM WORK','Sprecht darüber, warum ihr euch für eure Aufgaben entschieden habt und welche Stärken ihr einbringt.','ui-teamwork.png',materials],['ESCAPE ROOM','TEAM WORK','Read and think. Share your ideas. Solve the tasks together. Find the next clue.','home-lock.png',[]],['REFLECT','TEAM WORK','Reflektiert eure Zusammenarbeit. Haltet eure gemeinsamen Stärken auf dem Teamherz fest.','ui-reflect.png',reflect],["FIND THE GRINCH’S HEART!",'CLASS WORK','Trefft euch vorne. Find the Grinch’s heart!','hotspot.png',[]]];
function button(text,fn,cls='primary'){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.onclick=fn;return b;}
function stopAllAudio(except=null){root.querySelectorAll('audio').forEach(a=>{if(a!==except&&!a.paused)a.pause();});}
function audio(name,label,{onTime=null,onEnded=null}={}){const box=document.createElement('div'),b=button(label,async()=>{if(!a.paused){a.pause();return;}stopAllAudio(a);try{await a.play();}catch{msg.textContent='Audio could not be played. Tap again.';}}),a=document.createElement('audio'),msg=document.createElement('p');a.preload='metadata';a.src=assets+name;a.onplay=()=>{b.textContent='■ PAUSE';msg.textContent='';};a.onpause=()=>{if(!a.ended)b.textContent=label;};a.onended=()=>{b.textContent=label;if(onEnded)onEnded();};if(onTime)a.ontimeupdate=()=>onTime(a.currentTime,a);box.className='m7audio';box.append(b,a,msg);return {box,a,button:b,msg};}
function image(src,alt,cls=''){const im=document.createElement('img');im.src=src;im.alt=alt;if(cls)im.className=cls;return im;}
function heading(t){const h=document.createElement('h2');h.textContent=t;return h;}
function talkTogether(){const wrap=document.createElement('div');wrap.className='m7talk';const p=document.createElement('strong');p.textContent='💬 Talk together.';const music=button('♫ MUSIC',()=>{api.toggleTalkMusic?.();},'m7music');wrap.append(p,music);return wrap;}
function goHome(){stopAllAudio();api.home();}
function open(v){view=v;root.dataset.view=v;api.show();render();}
function render(){stopAllAudio();const content=$('#m7content');content.replaceChildren();root.dataset.view=view;api.syncNav?.(view);
  if(view==='intro'||view==='assignment'){
    const intro=view==='intro';const panel=document.createElement('div');panel.className='m7scene';
    panel.append(heading(intro?'LOOK AND LISTEN':'YOUR MISSION'),image(assets+(intro?'dialog.webp':'cindy.webp'),intro?'Cindy Lou and the Grinch':'Cindy Lou'));
    const track=audio(intro?'lock-start.m4a':'lock-mission.m4a','▶ PLAY AUDIO');panel.append(track.box,talkTogether());
    if(!intro){const steps=document.createElement('div');steps.className='m7actions';for(const [icon,t] of [['📖','READ & THINK'],['💬','SHARE YOUR IDEAS'],['🧩','SOLVE TOGETHER'],['🔎','FIND THE NEXT CLUE']]){const e=document.createElement('div');e.textContent=icon+' '+t;steps.append(e);}panel.append(steps);}
    const actions=document.createElement('div');actions.className='m7pageactions';actions.append(button('← BACK',()=>intro?goHome():open('intro'),'secondary'),button(intro?'NEXT →':'YOUR WORK PLAN →',()=>open(intro?'assignment':'plan')));panel.append(actions);content.append(panel);return;
  }
  if(view==='plan'){
    const goal=document.createElement('div');goal.className='goal-strip';goal.innerHTML='<img class="goal-flag" src="ui-goal.png" alt=""><div><div class="mini-label">YOUR GOAL</div><h2><span class="decorate-title">The Grinch Escape Room</span>Bring Christmas back to Whoville!</h2></div>';content.append(goal);const title=heading('YOUR WORK PLAN');title.className='timeline-title';content.append(title);const row=document.createElement('div');row.className='m7timeline';
    phases.forEach(([name,social,txt,pic,items],i)=>{const card=document.createElement('article');card.className='m7step'+(i===phase?' current-phase':'');const n=image(`number-0${i+1}.webp`,String(i+1),'m7number');const socialImg=image(social==='CLASS WORK'?'ui-class-work.png':'ui-teamwork.png',social,'m7social');const motif=image(pic,'','m7motif');const h=heading(name),p=document.createElement('p');p.textContent=txt;card.append(n,socialImg,motif,document.createTextNode(social),h,p);if(items.length){const label=document.createElement('b');label.textContent='WHAT DO YOU NEED?';card.append(label);const group=document.createElement('div');group.className='m7materials';items.forEach(([src,label],j)=>{const b=button('',()=>api.material(items,j),'m7material');b.append(image(src,label),document.createTextNode(label));group.append(b);});card.append(group);}if(i===1)card.append(button('YOUR MISSION',()=>open('assignment')));if(i===3)card.append(button('FIND THE HEART →',()=>{state.ready=true;save();goHome();}));card.append(button(state.steps.includes(i)?'✓ DONE · UNDO':'✓ MARK DONE',()=>{state.steps=state.steps.includes(i)?state.steps.filter(x=>x!==i):[...state.steps,i];phase=i;save();render();},'m7mark'));card.addEventListener('click',e=>{if(!e.target.closest('button')){phase=i;render();}});row.append(card);});content.append(row);return;
  }
  renderHeart(content);
}
function renderHeart(content){const complete=state.complete;const panel=document.createElement('div');panel.className='m7heartpanel'+(complete?' m7complete':'');panel.append(heading(complete?'MISSION COMPLETE!':'Our Growing Heart'));
  const heart=button('',()=>{if(!complete)openCode();},'m7heart');heart.setAttribute('aria-label',complete?'Our full heart':'Enter your secret number');heart.append(image(assets+'heart.jpg','Our growing heart'));heart.style.width=(complete?500:96)+'px';panel.append(heart,heading(complete?'Our heart is full!':'A small heart …'));
  if(complete!==lastComplete&&!matchMedia('(prefers-reduced-motion: reduce)').matches){heart.animate([{width:'96px',transform:'scale(.82)'},{width:'500px',transform:'scale(1.10)'},{width:'500px',transform:'scale(1)'}],{duration:1350,easing:'cubic-bezier(.2,.8,.2,1)'});}lastComplete=complete;
  if(!complete){panel.append(button('ENTER YOUR SECRET NUMBER',openCode));content.append(panel);return;}
  const stage=document.createElement('div');stage.className='m7finalstage';const first=image('heart-scene-before.webp','Cindy Lou and the Grinch standing together','m7finalimage'+(state.finalSeen?'':' active'));const second=image('heart-scene-embrace.webp','Cindy Lou and the Grinch hugging','m7finalimage'+(state.finalSeen?' active':''));stage.append(first,second);panel.append(stage);
  const finalMessage=document.createElement('div');finalMessage.className='m7finalmessage';finalMessage.hidden=!state.finalSeen;const p=document.createElement('p');p.textContent='You saved Christmas!\nYou discovered your strengths.\nYou worked together.\nYou made our heart grow.\nDifferent strengths. One team. One heart.\nMerry Christmas, Christmas Helpers!';finalMessage.append(p);
  const songs=document.createElement('div');songs.className='m7songs';songs.append(audio('christmas-chorus.m4a','▶ OUR CHRISTMAS CHORUS').box,audio('christmas-song.mp3','▶ OUR CHRISTMAS SONG').box);finalMessage.append(songs);panel.append(finalMessage);
  const finalAudio=audio('heart-dialogue.m4a','▶ PLAY AUDIO',{onTime:t=>{const embrace=t>=49.4;first.classList.toggle('active',!embrace);second.classList.toggle('active',embrace);},onEnded:()=>{state.finalSeen=true;save();first.classList.remove('active');second.classList.add('active');finalMessage.hidden=false;finalMessage.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});}});panel.insertBefore(finalAudio.box,finalMessage);content.append(panel);
  if(autoStartFinal&&!state.finalSeen){autoStartFinal=false;const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?100:1450;setTimeout(async()=>{try{await finalAudio.a.play();}catch{finalAudio.msg.textContent='Tap PLAY AUDIO to start the finale.';}},delay);}
}
function openCode(){let code=$('#m7code');if(!code){code=document.createElement('dialog');code.id='m7code';code.innerHTML='<form><h2>Enter your secret number!</h2><input aria-label="Secret number" inputmode="numeric" pattern="[0-9]{1,8}" required maxlength="8"><p role="status"></p><button class="primary">CHECK</button><button type="button">CANCEL</button></form>';root.append(code);code.querySelector('button[type=button]').onclick=()=>code.close();code.querySelector('form').onsubmit=e=>{e.preventDefault();const input=code.querySelector('input'),v=input.value.trim(),msg=code.querySelector('p');if(v!==state.code){msg.textContent='Try again!';return;}if(state.complete){msg.textContent='This heart is already complete.';return;}state.complete=true;state.finalSeen=false;autoStartFinal=true;save();input.value='';msg.textContent='';code.close();render();};}code.showModal();code.querySelector('input').focus();}
$('#m7settings').onclick=()=>{const d=document.createElement('dialog');d.className='m7settings';d.append(heading('TEACHER · HEART SETTINGS'));const p=document.createElement('p');p.textContent='One secret number unlocks the complete heart.';d.append(p);const input=document.createElement('input');input.value=state.code;input.inputMode='numeric';input.disabled=state.complete;d.append(input);d.append(button('SAVE',()=>{const value=input.value.trim();if(!/^[0-9]{1,8}$/.test(value)){p.textContent='Enter one number with 1–8 digits.';return;}state.code=value;save();d.close();}),button('RESET HEART ONLY',()=>{if(confirm('Reset only the heart? All other data stays unchanged.')){state.complete=false;state.finalSeen=false;lastComplete=false;save();d.close();render();}}),button('CLOSE',()=>d.close()));d.onclose=()=>d.remove();document.body.append(d);d.showModal();};
new MutationObserver(()=>{if(!root.classList.contains('active'))stopAllAudio();}).observe(root,{attributes:true,attributeFilter:['class']});
$('#m7back').onclick=()=>open('plan');$('#m7home').onclick=goHome;
window.whovilleFinale={start:()=>open('intro'),plan:()=>open('plan'),assignment:()=>open('assignment'),heart:()=>{if(state.ready)open('heart');else alert('Find the heart after your team reflection.');},ready:()=>state.ready,complete:()=>state.complete};
})();
