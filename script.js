(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  const screens = $$(".screen");
  const music = $("#homeMusic");
  const storyAudio = $("#storyAudio");
  const grinchAudio = $("#grinchAudio");

  let currentMission = 1;
  let pendingUnlock = null;
  let finalPart = 1;
  let storyPhase = "look";
  const missionTitles=["Getting ready for our Christmas Mission","Let’s decorate Who-ville!","The Christmas Feast in Who-ville","Christmas Songs in Who-ville","Santa or the Grinch?","The Grinch and His Reindeer","The Grinch Escape Room"];
  missionTitles.slice(0,6).forEach((title,i)=>SITE_DATA.missions[i+1].name=title);
  SITE_DATA.missions[4].wordCategory="grinch";
  SITE_DATA.vocabulary.grinch=[["v5-assets/words/cave.webp","cave"]];
  SITE_DATA.missions[4].goal=SITE_DATA.missions[5].goal="Read and sort the sentences and pictures.";
  const listeningQuestions = {1:"Does the Grinch like Christmas?",2:"What are the Whos hanging up?",3:"What do the Whos eat at Christmas?",4:"What do the Whos do together?",5:"What does the Grinch make?",6:"Who is the Grinch’s reindeer?"};
  const categoryTitles = {decorations:"Christmas Decorations",food:"Christmas Food and Drinks",santa:"Santa Claus",grinch:"Grinch Words"};
  let musicOn = false;
  const completedSteps = new Map();
  function stepSet(){if(!completedSteps.has(currentMission))completedSteps.set(currentMission,new Set());return completedSteps.get(currentMission);}
  function refreshStepMarks(){const cards=[...document.querySelectorAll(".screen.active .timeline-wrap .step")];cards.forEach((c,i)=>c.classList.toggle("step-done",stepSet().has(i)));const panel=$("#taskNextPanel");if(panel)panel.classList.toggle("hidden",![2,3].includes(currentMission)||!cards.length||!cards.every((_,i)=>stepSet().has(i)));}
  function toggleStep(i){const set=stepSet();set.has(i)?set.delete(i):set.add(i);refreshStepMarks();}
  let phaseIndex = 0;
  const phaseChime = $("#phaseChimeAudio");
  const gardenMusic = $("#gardenMusicAudio");
  let gardenFrame = null;
  let puzzleFrame = null;
  document.addEventListener('click',e=>{if(currentMission>=4||!e.target.closest('.puzzle-link')||puzzleFrame)return;puzzleFrame=document.createElement('iframe');puzzleFrame.title='Our Team Reflection Puzzle';puzzleFrame.src='reflection-puzzle.html';puzzleFrame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483000;background:#faf5e8';document.body.append(puzzleFrame);});
  window.addEventListener('message',e=>{if(puzzleFrame&&e.source===puzzleFrame.contentWindow&&e.origin===location.origin&&e.data?.type==='closeReflectionPuzzle'){puzzleFrame.remove();puzzleFrame=null;}});

  const materialPositions = new Map();
  function syncMusicButtons(){document.querySelectorAll('.phase-card-control[data-phase-action="music"]').forEach(b=>b.textContent=gardenMusic.paused?"♫ START REFLECTION MUSIC":"■ STOP REFLECTION MUSIC");}
  gardenMusic.addEventListener("play",syncMusicButtons); gardenMusic.addEventListener("pause",syncMusicButtons);
  function stopGardenMusic(){gardenMusic.pause();gardenMusic.currentTime=0;}
  function startGardenMusic(){music.pause();stopAudio();quietChime();return gardenMusic.play();}
  function reflectionPhase(){return 3;}
  function presentPhase(){return 4;}
  function closeGarden(finish=false){if(finish||!timedReflectionActive())stopGardenMusic(); if(gardenFrame){gardenFrame.remove();gardenFrame=null;} if(finish){if(timedReflectionActive())resetLessonTimer();closeFocus();selectPhase(presentPhase(),true);}syncLessonTimer();}
  function openGarden(){selectPhase(reflectionPhase(),false); if(gardenFrame)return;gardenFrame=document.createElement("iframe");gardenFrame.className="garden-frame";gardenFrame.title="Together we grow!";gardenFrame.allow="autoplay";gardenFrame.src=`reflection.html?mission=${currentMission}&view=entry&return=1&embedded=1`;document.body.append(gardenFrame);}
  window.whovilleGardenAudio={start:startGardenMusic,stop:()=>{if(timedReflectionActive())resetLessonTimer();else stopGardenMusic();},playing:()=>!gardenMusic.paused,volume:v=>{gardenMusic.volume=v},finish:()=>closeGarden(true),back:()=>closeGarden(false),timed:()=>timedReflectionActive(),finishTimer:()=>resetLessonTimer()};
  gardenMusic.volume=.35;
  phaseChime.preload = "auto";
  function playPhaseChime() {
    const message=$("#storySignalStatus");if(message)message.textContent="";const phaseMessage=$("#phaseSoundStatus");if(phaseMessage)phaseMessage.textContent="";
    phaseChime.pause(); try{phaseChime.currentTime = 0;}catch{}
    phaseChime.play().catch(() => { const status = $("#phaseSoundStatus"); if(status) status.textContent = "Tap SIGNAL to try again."; const storyStatus=$("#storySignalStatus");if(storyStatus&&$("#screen-story")?.classList.contains("active"))storyStatus.textContent="Tap the bell to start talking."; });
  }
  function quietChime(){phaseChime.pause();try{phaseChime.currentTime=0;}catch{}}
  function phaseCards(){return [...document.querySelectorAll("#screen-task #stepsRow .step")];}
  function selectPhase(i,scroll=true){
    const cards=phaseCards();if(!cards.length)return;
    phaseIndex=Math.max(0,Math.min(cards.length-1,i));
    cards.forEach((card,j)=>{card.classList.toggle("current-phase",j===phaseIndex); if(j===phaseIndex)card.setAttribute("aria-current","step");else card.removeAttribute("aria-current");});
    const label=$("#phaseNow");if(label) label.textContent=`${phaseIndex+1} · ${cards[phaseIndex].querySelector("strong")?.textContent||"WORK"}`;
    const prev=$("#phasePrev"),next=$("#phaseNext");if(prev)prev.disabled=phaseIndex===0;if(next){next.disabled=phaseIndex===cards.length-1;next.textContent="NEXT →";}
    try{sessionStorage.setItem("whovillePhase"+currentMission,String(phaseIndex));}catch{}
    if(scroll){const wrap=cards[phaseIndex].closest(".timeline-wrap"),r=cards[phaseIndex].getBoundingClientRect(),w=wrap.getBoundingClientRect();wrap.scrollTo({left:wrap.scrollLeft+r.left-w.left-(w.width-r.width)/2,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
  }
  function setupPhaseControls(){
    let bar=$("#phaseControls"); if(!bar){bar=document.createElement("div");bar.id="phaseControls";bar.className="phase-controls";bar.innerHTML='<div class="phase-current"><span>CURRENT STEP</span><strong id="phaseNow"></strong><small id="phaseSoundStatus" role="status"></small></div><div class="phase-buttons"><button type="button" id="phasePrev">← BACK</button><button type="button" id="phaseSignal">🔔 SIGNAL</button><button type="button" id="phaseNext">NEXT →</button></div>';$("#screen-task .timeline-wrap").before(bar);$("#phasePrev").onclick=()=>selectPhase(phaseIndex-1);$("#phaseSignal").onclick=playPhaseChime;$("#phaseNext").onclick=()=>selectPhase(phaseIndex+1);}
    bar.classList.toggle("hidden",currentMission<3);if(currentMission>=3)selectPhase(phaseIndex,false);
  }


  const storeKey = "whovilleUnlockedMissions";

  function unlocked() {
    try {
      return new Set(JSON.parse(localStorage.getItem(storeKey) || "[1]"));
    } catch {
      return new Set([1]);
    }
  }

  function saveUnlocked(set) {
    localStorage.setItem(storeKey, JSON.stringify([...set]));
  }

  function nextMissionNumber() {
    const set = unlocked();
    for (let n = 2; n <= 6; n++) {
      if (!set.has(n)) return n;
    }
    return null;
  }

  function stopAudio() {
    if (storyAudio) storyAudio.pause();
    if (grinchAudio) grinchAudio.pause();
  }

  function show(name) {
    const songPanel=$("#v5SongPanel"); if(songPanel){songPanel.hidden=!(name==="story"&&currentMission===4&&storyPhase==="listen");if(songPanel.hidden)songPanel.querySelector("audio").pause();}
    screens.forEach(s => s.classList.toggle("active", s.id === `screen-${name}`));
    $("#floatingHome")?.classList.toggle("hidden", name === "home");

    stopAudio();
    quietChime();
    if(name === "home") stopGardenMusic();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    window.scrollTo(0,0);
    document.querySelector(".screen.active")?.scrollTo(0,0);
    if (name === "home") {
      if (musicOn) music.play().catch(() => {$("#musicToggle").textContent="♫ RETRY MUSIC";});
    } else {
      music.pause();
    }
    if(name==="home")cancelLessonTimer();
    if(boardNav) updateBoardNav();
    if(name === "home") renderJourney();
  }

  function openMission(n) {
    if(!unlocked().has(n))return;
    if(n!==currentMission)cancelLessonTimer();
    currentMission = n;
    phaseIndex = 0;
    missionWordsVisible=false;
    finalPart = 1;
    const m = SITE_DATA.missions[n];
    $("#storyMissionLabel").textContent = `MISSION ${n} · ${m.name.toUpperCase()}`;
    $("#storyImage").src = m.image;
    storyAudio.src = m.audio;
    storyPhase = "look";
    $("#storyLook").classList.remove("hidden");
    $("#storyListen").classList.add("hidden");
    $("#listeningQuestion").textContent = listeningQuestions[n];
    show("story");
  }

  function askCode(n) {
    pendingUnlock = n;
    $("#codeTitle").textContent = `Unlock Mission ${n}`;
    $("#codeInput").value = "";
    $("#codeError").textContent = "";
    $("#codeModal").classList.remove("hidden");
    setTimeout(() => $("#codeInput").focus(), 50);
  }

  function submitCode() {
    if (!pendingUnlock) return;
    const entered = $("#codeInput").value.replace(/\D/g, "");
    const expected = SITE_DATA.missionCodes[pendingUnlock];

    if (entered === expected) {
      const set = unlocked();
      markCompleted(pendingUnlock-1);
      set.add(pendingUnlock);
      saveUnlocked(set);
      renderJourney();
      $("#codeModal").classList.add("hidden");
      const n = pendingUnlock;
      pendingUnlock = null;

      // Cliffhanger logic: reveal next mission image, but do NOT autoplay audio.
      openMission(n);
    } else {
      $("#codeError").textContent = "Wrong code. Try again!";
    }
  }

  let missionWordsVisible=false;
  function updateWordVisibility(visible){
    missionWordsVisible=visible;
    $("#missionWordGrid").classList.toggle("without-words",!visible);
    $("#missionWordZoom").classList.toggle("without-words",!visible);
    $("#withoutWords").setAttribute("aria-pressed",String(!visible));
    $("#withWords").setAttribute("aria-pressed",String(visible));
  }
  $("#withoutWords").onclick=()=>updateWordVisibility(false);
  $("#withWords").onclick=()=>updateWordVisibility(true);
  $("#missionWordZoomClose").onclick=()=>$("#missionWordZoom").close();
  function renderWords(cat, target) {
    const grid = $(target);
    grid.innerHTML = "";
    const words = [...(SITE_DATA.vocabulary[cat] || [])];
    if(cat==="grinch"){
      grid.dataset.wordCategory=cat;
      const entries=["cave","mountain","night","lights","heart","Christmas songs","snow","live","eat","drink"];
      let index=0, single=true;
      const controls=document.createElement("div");controls.className="grinch-word-controls";
      const make=(label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=fn;return b;};
      const speak=word=>{if(window.speechSynthesis&&window.SpeechSynthesisUtterance){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(word);u.lang="en-GB";u.rate=.85;speechSynthesis.speak(u);}};
      const display=document.createElement("div");display.className="grinch-word-display";
      const learn=make("LEARN ONE BY ONE",()=>{single=true;draw();});const review=make("REVIEW ALL TOGETHER",()=>{single=false;draw();});
      const prev=make("←",()=>{index=(index+entries.length-1)%entries.length;draw();});const next=make("→",()=>{index=(index+1)%entries.length;draw();});const count=document.createElement("span");
      controls.append(learn,review,prev,count,next);grid.append(controls,display);
      function draw(){display.replaceChildren();display.classList.toggle("single",single);learn.setAttribute("aria-pressed",String(single));review.setAttribute("aria-pressed",String(!single));prev.hidden=next.hidden=count.hidden=!single;count.textContent=`${index+1} / ${entries.length}`;
        (single?[entries[index]]:entries).forEach(word=>{const b=make("",()=>speak(word));b.className="word-card";b.setAttribute("aria-label",`Listen to ${word}`);const img=document.createElement("img");img.src=`v5-assets/words/${word.toLowerCase().replace(/ /g,"-")}.webp`;img.alt=word;b.append(img);display.append(b);});}
      draw();return;
    }

    if (cat === "decorations") {
      const existing = words.findIndex(([, word]) => word.toLowerCase().replace(/\s/g, "") === "fireplace");
      if (existing >= 0) words[existing] = ["09-fireplace.webp", "fireplace"];
      else words.push(["09-fireplace.webp", "fireplace"]);
    }
    grid.dataset.wordCategory = cat;
    words.forEach(([img, word]) => {
      const b = document.createElement("button");
      b.className = "word-card";
      b.type = "button";
      b.innerHTML = `<img src="${img}" alt="${word}">`;
      b.setAttribute("aria-label", `Listen to ${word}`);
      b.addEventListener("click", () => {
        if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = "en-GB";
        utterance.rate = 0.85;
        const voices = speechSynthesis.getVoices();
        const voice = voices.find(v => v.lang === "en-GB") || voices.find(v => v.lang.startsWith("en"));
        if (voice) utterance.voice = voice;
        speechSynthesis.speak(utterance);
      });
      if(target==="#missionWordGrid"){
        const image=b.querySelector("img");
        const wrap=document.createElement("span");wrap.className="word-picture";
        image.alt="Picture card";wrap.append(image);
        const cover=document.createElement("span");cover.className="word-cover";cover.setAttribute("aria-hidden","true");wrap.append(cover);b.append(wrap);
        const item=document.createElement("div");item.className="mission-word-item";item.append(b);
        const enlarge=document.createElement("button");enlarge.type="button";enlarge.className="mission-word-enlarge";enlarge.textContent="⤢";enlarge.setAttribute("aria-label","Enlarge picture card");
        enlarge.onclick=()=>{const dialog=$("#missionWordZoom");dialog.querySelector("img").src=img;dialog.show();};item.append(enlarge);grid.append(item);
      }else grid.appendChild(b);
    });
  }

  function showWordsForMission() {
    const m = SITE_DATA.missions[currentMission];
    $("#missionWordsTitle").textContent = categoryTitles[m.wordCategory] || m.name;
    renderWords(m.wordCategory, "#missionWordGrid");
    updateWordVisibility(missionWordsVisible);
    show("mission-words");
  }

  function showTask() {
    const m = SITE_DATA.missions[currentMission];
    $("#screen-task").classList.toggle("decorate-task", currentMission === 2);
    $("#taskNextPanel").classList.toggle("hidden", true);
    $("#taskNextPanel .next-word").textContent=currentMission===3?"BELL":"GINGERBREAD";
    $("#screen-task .goal-strip .mini-label").textContent=currentMission===3?"WHAT’S YOUR MISSION?":"YOUR GOAL";
    $("#screen-task .goal-strip > div > .decorate-title")?.remove();
    if (currentMission === 2) {
      $("#goalText").innerHTML = '<span class="decorate-title">Let’s decorate Who-ville!</span><span class="decorate-label">YOUR GOAL</span>I can read my clues and work with my team.';
      const materials = [
        ["mission2-map.jpg", "Whoville Map"],
        ["mission2-clues.jpg", "Clue Cards"],
        ["mission2-pictures-1.jpg", "Picture Sheet 1"],
        ["mission2-pictures-2.jpg", "Picture Sheet 2"],
        ["cut.png", "Scissors"],
        ["ui-glue-stick.png", "Glue Stick"],
        ["mission1-moderation.png", "Moderation Card"],
        ["team-role-tracker-4.jpg", "Role Tracker · 4"],
        ["team-role-tracker-5.jpg", "Role Tracker · 5"]
      ];
      $("#needItems").innerHTML = materials.map(([image, label]) => `<button type="button" class="need-card" data-material="${image}"><img src="${image}" alt=""><b>${label}</b></button>`).join("");
      $("#needItems").querySelectorAll("[data-material]").forEach(button => button.addEventListener("click", () => {
        $("#reflectionNav")?.classList.add("hidden");
        $("#modalImage").src = button.dataset.material;
        $("#imageModal").classList.remove("hidden");
      }));
      const steps = [
        ["TEAM WORK", "PLAN", "Decide who takes which task. For example: team leader.", "ui-teamwork.png", "ui-think.png"],
        ["INDIVIDUAL WORK", "READ & THINK", "Read your clue cards carefully. Think about what you have to do.", "ui-individual-work-girl.png", "ui-read.png"],
        ["GROUP WORK", "SHARE", "Share your clues with your team. Listen to each other.", "teamwork-kids.png", "ui-share.png"],
        ["TEAM WORK", "PLACE & STICK", "Decide together where the pictures go. Place them on the Whoville map and stick them on.", "ui-teamwork.png", "ui-stick.png"],
        ["TEAM WORK", "GET YOUR CLUE", "Finished? Ask for your Final Code Card. Find your team number!", "ui-teamwork.png", "mission2-final-code.jpg"],
        ["TEAM WORK", "REFLECT", "Reflect on your teamwork. ICH – DU – WIR.", "ui-teamwork.png", "ui-reflect.png"],
        ["CLASS WORK", "PRESENT", "Present your result. Read your clues aloud.", "ui-class-work.png", "ui-read.png"],
        ["CLASS WORK", "REFLECT", "Reflect on our teamwork together. ICH – DU – WIR.", "ui-class-work.png", "ui-reflect.png"]
      ];
      $("#stepsRow").innerHTML = steps.map(([social, action, text, image, icon], i) => `<div class="step-card step"><span class="num">${i+1}</span><div class="decorate-icons"><img src="${image}" alt=""><img src="${icon}" alt=""></div><b>${social}</b><strong>${action}</strong><p>${text}</p></div>`).join("");
      decorateWorkPlan();
      setupPhaseControls();
      show("task");
      return;
    }
    $("#goalText").textContent = currentMission===3?"Read your clues. Share your information. Find the right pictures together!":m.goal;
    if(currentMission>=3){
      $("#screen-task .goal-strip .decorate-title")?.remove();
      $("#goalText").insertAdjacentHTML("beforebegin",`<div class="decorate-title">${missionTitles[currentMission-1]}</div>`);
    }else{$("#screen-task .goal-strip .decorate-title")?.remove();}

    $("#needItems").innerHTML = (m.needs || [])
      .filter(([i,t]) => !/^your team$/i.test(String(t).trim())).map(([i, t]) => `<div>${i} <b>${t}</b></div>`)
      .join("");
    if(currentMission===3){
      const needs=[["mission3-feast.png","Christmas Feast picture"],["mission3-clues-1.png","MUST Clue Cards"],["mission3-clues-3.png","Speedy Sleigh (extra)"],["mission1-role-cards.png","Role Cards"],["team-role-tracker-4.jpg","Role Tracker · 4"],["team-role-tracker-5.jpg","Role Tracker · 5"],["reflection-puzzle-1.png","Reflection Cards"]];
      $("#needItems").innerHTML=needs.map(([image,label])=>`<button type="button" class="need-card" data-material="${image}"><img src="${image}" alt=""><b>${label}</b></button>`).join("")+"<div>✏️ <b>Pens</b></div>";
      $("#needItems").querySelectorAll('[data-material]').forEach(b=>b.onclick=()=>{$("#reflectionNav")?.classList.add("hidden");$("#modalImage").src=b.dataset.material;$("#imageModal").classList.remove("hidden");});
    }
    const originals = Object.fromEntries(m.steps || []);
    const plan = currentMission === 3 ? [
      ["TEAM WORK","PLAN","Choose your team roles for today. Decide who does what. Share the four card packs. Two children read one pack together in a team of five.","ui-teamwork.png","ui-think.png"],
      ["INDIVIDUAL / PARTNER WORK","READ & THINK","Read your two clues carefully. Think about which pictures fit.","ui-individual-work-girl.png","ui-read.png"],
      ["TEAM WORK","SHARE & WORK TOGETHER","Share your clues. Listen to each other. Cross out the wrong pictures. Finished? Try Speedy Sleigh!","ui-teamwork.png","ui-share.png","feast"]
    ] : currentMission === 6 ? [
      ["TEAM WORK","PLAN","Decide who takes which task.","ui-teamwork.png","ui-think.png"],
      ["TEAM WORK","LOOK & THINK",[originals.LOOK,originals.THINK].filter(Boolean).join(" "),"ui-teamwork.png","ui-think.png"],
      ["TEAM WORK","SOLVE & CHECK",[originals.SOLVE,originals.CHECK].filter(Boolean).join(" "),"ui-teamwork.png","ui-check.png"]
    ] : [
      ["TEAM WORK","PLAN","Decide who takes which task.","ui-teamwork.png","ui-think.png"],
      ["INDIVIDUAL WORK","READ & THINK",[originals.READ,originals.THINK||"Think about what you have to do."].filter(Boolean).join(" "),"ui-individual-work-girl.png","ui-read.png"],
      ["TEAM WORK","SHARE & WORK TOGETHER",[originals.SHARE,originals.DO||"Work together.",originals.CHECK].filter(Boolean).join(" "),"ui-teamwork.png","ui-share.png"]
    ];
    plan.push(["TEAM WORK","REFLECTION",currentMission===3?"Use your reflection puzzle. Reflect on your teamwork and choose a team goal. Reflect on your reading.":"Reflect on your teamwork. ICH – DU – WIR.","ui-teamwork.png","ui-reflect.png","entry"],["CLASS WORK",currentMission===3?"PRESENT & CHECK":"PRESENT",currentMission===3?"Read your clues aloud. Cross out the wrong pictures. Check together and get the next code.":"Present your results. Share your team reflection.","ui-class-work.png","ui-read.png","present"]);
    $("#stepsRow").innerHTML=plan.map(([social,action,text,picture,icon,mode],i)=>`<div class="step-card step"><span class="num">${i+1}</span><div class="step-icons"><img src="${picture}" alt=""><img src="${icon}" alt=""></div><b>${social}</b><strong>${action}</strong><p>${text}</p>${mode==="feast"?'<button type="button" class="garden-link primary feast-link">MARK THE PICTURES</button>':mode==="entry"?'<button type="button" class="garden-link primary" data-garden="entry">TOGETHER WE GROW!</button><button type="button" class="garden-link primary puzzle-link" data-puzzle="open">OUR TEAM REFLECTION PUZZLE</button>':mode==="present"?(currentMission===3?'<button type="button" class="garden-link primary" data-garden="present">PRESENT &amp; CHECK</button>':'<button type="button" class="garden-link primary" data-garden="present">WHOVILLE PRESENTS</button>')+'<button type="button" class="garden-link primary garden-results" data-garden="results">OUR GROWING JOURNEY</button>':''}</div>`).join("");
    if([4,5].includes(currentMission)){const a=document.createElement("a");a.className="garden-link primary v5-board-link";a.href=currentMission===4?"v5-board.html?mode=song":"v5-board.html";a.textContent=currentMission===4?"SONG PUZZLE":"SANTA OR THE GRINCH?";$("#stepsRow").lastElementChild.append(a);}
    if(currentMission>=4)$("#stepsRow").querySelectorAll(".puzzle-link").forEach(b=>b.remove());
    decorateWorkPlan();
    setupPhaseControls();
    show("task");
  }

  // Back within the current mission; never change unlock state.
  function backWithinMission() {
    const active = document.querySelector('.screen.active')?.id;
    const m = SITE_DATA.missions[currentMission];
    if (active === 'screen-story') {
      if (storyPhase === 'look') { show('home'); return; }
      if (currentMission === 6 && finalPart === 2) {
        finalPart = 1;
        stopAudio();
        $('#storyMissionLabel').textContent = `MISSION ${currentMission} · ${m.name.toUpperCase()}`;
        $('#storyImage').src = m.image;
        storyAudio.src = m.audio;
        showListening(); return;
      }
      if (m.wordCategory && SITE_DATA.vocabulary[m.wordCategory]?.length) showWordsForMission();
      else openMission(currentMission);
    } else if (active === 'screen-mission-words') openMission(currentMission);
    else if (active === 'screen-escape') showListening();
    else if (active === 'screen-team-intro') show('escape');
    else if (active === 'screen-mission1') show('team-intro');
    else if (active === 'screen-task') showListening();
  }
  $$('[data-mission-back]').forEach(b => b.addEventListener('click', backWithinMission));

  // Main nav
  $$("[data-nav]").forEach(b => b.addEventListener("click", () => {
    if (b.dataset.nav === "words") renderWords("decorations", "#wordGrid");
    show(b.dataset.nav);
  }));

  $("#floatingHome")?.addEventListener("click", () => show("home"));

  // Home music
  $("#musicToggle")?.addEventListener("click", () => {
    musicOn = music.paused;
    $("#musicToggle").textContent = musicOn ? "♫ MUSIC ON" : "♫ MUSIC OFF";
    if (musicOn && $("#screen-home").classList.contains("active")) {
      music.play().catch(() => {musicOn=false;$("#musicToggle").textContent="♫ RETRY MUSIC";});
    } else {
      music.pause();
    }
  });

  // Grinch = special choice: song OR Mission 1
  const grinchChoice = $("#grinchChoice");
  $$(".mission-hotspot").forEach(h => h.addEventListener("click", (e) => {
    const n = Number(h.dataset.mission);
    if (n === 1) {
      e.stopPropagation();
      grinchChoice?.classList.toggle("hidden");
      return;
    }
    if (unlocked().has(n)) {
      openMission(n);
      return;
    }

    const next = nextMissionNumber();
    if (n === next) {
      askCode(n);
      return;
    }

    $("#wrongWord").textContent = "Not this mission yet.";
    $("#wrongToast").classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("#wrongToast").classList.add("hidden"), 2200);
  }));

  $("#grinchListen")?.addEventListener("click", () => {
    music.pause();
    storyAudio.pause();
    grinchAudio.currentTime = 0;
    grinchAudio.play().catch(() => {});
  });

  $("#grinchMission")?.addEventListener("click", () => {
    grinchChoice?.classList.add("hidden");
    openMission(1);
  });

  // Wrong Easter egg
  let toastTimer;
  $$(".vocab-hotspot").forEach(h => h.addEventListener("click", () => {
    const w = h.dataset.word;
    $("#wrongWord").textContent = `${w.charAt(0).toUpperCase() + w.slice(1)} — not this one.`;
    $("#wrongToast").classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("#wrongToast").classList.add("hidden"), 2200);
  }));

  // Permanent teamwork reference
  $("#teamworkHotspot")?.addEventListener("click", () => show("teamwork"));
  $("#mission1Help")?.addEventListener("click", () => show("teamwork"));

  // Story flow
  $("#playStory")?.addEventListener("click", () => {
    music.pause();
    storyAudio.currentTime = 0;
    storyAudio.play().catch(() => {});
  });

  $("#storyTalkSignal")?.addEventListener("click",()=>{stopAudio(); if(window.speechSynthesis) window.speechSynthesis.cancel();playPhaseChime();});
  // Listening-to-speaking transition is teacher-controlled.

  function showListening() {
    storyPhase = "listen";
    $("#storyLook").classList.add("hidden");
    $("#storyListen").classList.remove("hidden");
    show("story");
  }

  $("#storyNext")?.addEventListener("click", () => {
    const m = SITE_DATA.missions[currentMission];
    if (storyPhase === "look") {
      if (m.wordCategory && SITE_DATA.vocabulary[m.wordCategory]?.length) showWordsForMission();
      else showListening();
      return;
    }
    if (currentMission === 1) {
      show("escape");
      return;
    }
    if (currentMission === 6 && finalPart === 1) {
      finalPart = 2;
      stopAudio();
      $("#storyMissionLabel").textContent = "MISSION 6 · FINALE · PART 2";
      $("#storyImage").src = m.secondImage;
      storyAudio.src = m.secondAudio;
      return;
    }
    showTask();
  });

  $("#escapeNext")?.addEventListener("click", () => show("team-intro"));
  $("#startTeamMission")?.addEventListener("click", () => show("mission1"));

  $("#teamIntroNext")?.addEventListener("click", () => show("mission1"));

  // Mission 1 ends with a search clue. The star itself opens the code input.
  $("#backToWhovilleMission1")?.addEventListener("click", () => show("home"));

  // Other missions
  $("#missionWordsNext")?.addEventListener("click", showListening);
  $("#nextSymbolBtn")?.addEventListener("click", () => show("home"));

  $$(".word-tab").forEach(tab => tab.addEventListener("click", () => {
    $$(".word-tab").forEach(x => x.classList.toggle("active", x === tab));
    renderWords(tab.dataset.cat, "#wordGrid");
  }));

  // Code modal
  $("#submitCode")?.addEventListener("click", submitCode);
  $("#codeInput")?.addEventListener("keydown", e => {
    if (e.key === "Enter") submitCode();
  });

  // Modals / image enlarging
  $$("[data-close]").forEach(b => b.addEventListener("click", () => {
    $("#" + b.dataset.close)?.classList.add("hidden");
  }));

  $$(".zoomable").forEach(b => b.addEventListener("click", () => {
    $("#modalImage").src = b.dataset.image;
    $("#imageModal").classList.remove("hidden");
  }));


  // Teacher reset: close Mission 2–6 again in THIS browser.
  const teacherResetModal = $("#teacherResetModal");

  $("#teacherResetBtn")?.addEventListener("click", () => {
    if (prompt("Teacher PIN") !== "0108") return;
    teacherResetModal?.classList.remove("hidden");
  });

  $("#teacherResetCancel")?.addEventListener("click", () => {
    teacherResetModal?.classList.add("hidden");
  });

  $("#teacherResetConfirm")?.addEventListener("click", () => {
    localStorage.removeItem(storeKey);
    localStorage.removeItem("whovilleCompletedMissions");
    localStorage.setItem(storeKey, JSON.stringify([1]));
    pendingUnlock = null;
    currentMission = 1;
    finalPart = 1;
    teacherResetModal?.classList.add("hidden");
    show("home");
  });


  // Use the same original Christmas numerals in every work plan.
  let focusSteps = [], focusIndex = 0, focusReturn = null;
  const focusModal = $("#workFocusModal");
  function showFocus(index) {
    const card = focusSteps[index];
    if (!card) return;

    focusIndex = index;
    focusSteps.forEach((c,i)=>c.classList.toggle("current-phase",i===index));
    refreshStepMarks();
    if(card.closest("#screen-task"))selectPhase(index,false);
    if(currentMission===3 && index===4 && card.closest("#screen-task")){focusModal.classList.add("hidden");openBoardPresentation();return;}
    const copy = card.cloneNode(true);
    copy.removeAttribute("tabindex"); copy.removeAttribute("role"); copy.removeAttribute("aria-label");
    copy.querySelectorAll("button:not(.step-material-button):not(.garden-link):not(.phase-card-control):not(.material-mini-nav), .num, [id]").forEach(el => { if (el.matches("button:not(.step-material-button):not(.garden-link):not(.phase-card-control):not(.material-mini-nav),.num")) el.remove(); else el.removeAttribute("id"); });
    copy.querySelector(".step-expand-mark")?.remove();copy.querySelector(".step-preview")?.remove();
    $("#workFocusContent").replaceChildren(copy);
    refreshMiniGallery(copy.querySelector(".step-material-icons")); syncMusicButtons();
    const left=document.createElement("div"),right=document.createElement("div");left.className="focus-instruction";right.className="focus-materials";
    for(const node of [...copy.children]){if(node.matches(".step-material-footer,.garden-link"))right.append(node);else left.append(node);}copy.append(left,right);
    left.querySelectorAll(".phase-card-control").forEach(b=>b.remove());
    if(currentMission===1 && index===4){const b=document.createElement("button");b.type="button";b.className="primary";b.textContent="ICH – DU – WIR";b.onclick=()=>$("#reflectionStart").click();right.prepend(b);}
    if(right.querySelector(".puzzle-link")){right.classList.add("focus-reflection");right.querySelector(".step-material-footer")?.remove();for(const [selector,src,label] of [[".puzzle-link","reflection-puzzle-1.png","OUR TEAM REFLECTION PUZZLE"],["[data-garden=entry]","plant-flower.webp","TOGETHER WE GROW!"]]){const b=right.querySelector(selector);if(!b)continue;const img=document.createElement("img");img.src=src;img.alt="";const text=document.createElement("span");text.textContent=label;b.replaceChildren(img,text);if(selector.includes("entry")){const sub=document.createElement("small");sub.textContent="TEAMWORK & READING";b.append(sub);}}}

    if(currentMission>=4 && card.querySelector("strong")?.textContent==="REFLECTION"){
      right.classList.add("static-reflection");
      const group=right.querySelector(".step-material-icons");
      if(group){group.classList.add("reflection-five");group.querySelectorAll(".mini-gallery-nav").forEach(n=>n.remove());refreshMiniGallery(group);}
      const entry=right.querySelector('[data-garden="entry"]');if(entry){const img=document.createElement("img");img.src="plant-flower.webp";img.alt="";const label=document.createElement("span");label.textContent="TOGETHER WE GROW!";entry.replaceChildren(img,label);right.append(entry);}
    }
    if(currentMission===6 && index===focusSteps.length-1){const finish=document.createElement("button");finish.className="primary";finish.textContent="COMPLETE MISSION 6";finish.onclick=()=>{markCompleted(6);finish.textContent="MISSION COMPLETE";};right.append(finish);}

    if(currentMission===3 && [1,2].includes(index) && card.closest("#screen-task")){right.querySelector(".step-material-footer")?.remove();const feast=right.querySelector(".feast-link");if(feast)feast.remove();addBoardClues(right,index===2);}
    const regularGroup=right.querySelector(".step-material-icons:not(.board-four)");
    if(regularGroup&&!regularGroup.classList.contains("reflection-five")){const buttons=[...regularGroup.querySelectorAll(".step-material-button")];if(currentMission===3&&index===0&&buttons.length===7){const tabs=document.createElement("div");tabs.className="clue-tabs";const panels=[];for(const [label,start,end] of [["ROLES & TRACKERS",0,3],["CARD PACKS",3,7]]){const g=document.createElement("div");g.className="step-material-icons board-four";g.style.setProperty("--material-columns",end-start);g.dataset.galleryKey=`3:plan:${start}`;buttons.slice(start,end).forEach(b=>g.append(b));const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>{panels.forEach((v,j)=>{v.hidden=v!==g;tabs.children[j].setAttribute("aria-pressed",String(v===g));});};panels.push(g);tabs.append(b);regularGroup.parentElement.append(g);refreshMiniGallery(g);}regularGroup.parentElement.prepend(tabs);regularGroup.remove();tabs.firstChild.click();}else if(buttons.length>1){regularGroup.classList.add("board-four");regularGroup.style.setProperty("--material-columns",Math.min(4,buttons.length));const nav=regularGroup.querySelector(".mini-gallery-nav");if(nav){if(buttons.length<=4)nav.hidden=true;else{const pages=document.createElement("div");pages.className="clue-pages";for(let start=0;start<buttons.length;start+=4){const b=document.createElement("button");b.type="button";b.textContent=`${start+1}–${Math.min(start+4,buttons.length)}`;b.onclick=()=>rememberMaterial(regularGroup.dataset.galleryKey,start);pages.append(b);}nav.replaceChildren(pages);}}refreshMiniGallery(regularGroup);}}
    $("#workFocusCount").textContent = `STEP ${index+1} OF ${focusSteps.length}`;
    let goalCopy=$("#focusGoal");if(!goalCopy){goalCopy=document.createElement("div");goalCopy.id="focusGoal";$("#workFocusCount").before(goalCopy);}goalCopy.textContent=missionTitles[currentMission-1]+" · YOUR GOAL · "+(card.closest(".screen").querySelector(".goal-row h2,.goal-strip h2")?.textContent||"");
    let strip=$('#focusPhaseStrip');if(!strip){strip=document.createElement('nav');strip.id='focusPhaseStrip';strip.setAttribute('aria-label','Work steps');$('#workFocusCount').after(strip);}strip.replaceChildren();focusSteps.forEach((step,i)=>{const b=document.createElement('button');b.type='button';const dot=document.createElement('span');dot.className='track-dot';dot.textContent=stepSet().has(i)?'✓':i+1;const label=document.createElement('span');label.textContent=step.querySelector('strong')?.textContent||'STEP';b.append(dot,label);b.setAttribute('aria-current',i===index?'step':'false');b.onclick=()=>showFocus(i);strip.append(b);});
    let mark=$("#focusMark");if(!mark){mark=document.createElement("button");mark.id="focusMark";mark.type="button";mark.className="primary";$("#workFocusNext").before(mark);}mark.textContent=stepSet().has(index)?"✓ DONE · UNDO":"✓ MARK DONE";mark.onclick=()=>{toggleStep(index);showFocus(index);};
    if(index===0){const all=card.closest(".screen").querySelector(".all-materials");if(all){const details=all.cloneNode(true);details.removeAttribute("open");details.querySelectorAll("[id]").forEach(e=>e.removeAttribute("id"));details.querySelectorAll("button").forEach(b=>b.onclick=()=>{const src=b.dataset.material||b.dataset.image;if(src){$("#modalImage").src=src;$("#imageModal").classList.remove("hidden");}});right.append(details);}}

    $("#workFocusPrev").disabled = index === 0;
    $("#workFocusNext").disabled = index === focusSteps.length-1;
    focusModal.classList.remove("hidden");
    syncLessonTimer();
    updateBoardNav();
  }
  function closeFocus() {
    focusModal.classList.add("hidden");
    syncLessonTimer();
    focusReturn?.focus({preventScroll:true});
    if(boardNav) updateBoardNav();
  }
  const trackerMaterials = [["team-role-tracker-4.jpg","Role Tracker · 4"],["team-role-tracker-5.jpg","Role Tracker · 5"]];
  const roleCard = ["mission1-role-cards.png","Role Cards"];
  const board4 = ["mission1-team-board.png","Team Board · 4"], board5 = ["mission1-team-board-5.png","Team Board · 5"];
  const moderation = ["mission1-moderation.png","Moderation Card"];
  const reflectionPuzzleCards = [["reflection-puzzle-1.png", "My reflection"], ["reflection-puzzle-2.png", "Your strength"], ["reflection-puzzle-3.png", "Thank you"], ["reflection-puzzle-4.png", "Keep growing"], ["reflection-puzzle-5.png", "Our team"]];
  const scissors = ["cut.png","Scissors"], glue = ["ui-glue-stick.png","Glue Stick"];
  const mapCard = ["mission2-map.jpg","Whoville Map"], clues = ["mission2-clues.jpg","Clue Cards"];
  const picture1 = ["mission2-pictures-1.jpg","Picture Sheet 1"], picture2 = ["mission2-pictures-2.jpg","Picture Sheet 2"];
  const finalCard = ["mission2-final-code.jpg","Final Code Card"];
  const feastImage=["mission3-feast.png","Christmas Feast picture"], must1=["mission3-clues-1.png","MUST Clue Cards · 1"], must2=["mission3-clues-2.png","MUST Clue Cards · 2"], speedy=["mission3-clues-3.png","Speedy Sleigh · extra"];
  const packs=Array.from({length:4},(_,i)=>[`mission3-pack-${i+1}.png`,`MUST · Card pack ${i+1}`]);
  const songPoster=["v5-assets/song-poster-1.png","Song group poster"], songPoster2=["v5-assets/song-poster-2.png","Song group poster · 2"], songSheet=["v5-assets/song-sheet-1.png","Song picture and sentence cards"];
  const santaPoster=["v5-assets/santa-poster.png","Santa or the Grinch? · Group poster"], santaMain=["v5-assets/santa-sheet-1.png","Main Mission · Reading and picture cards"], santaExtra=["v5-assets/santa-sheet-2.png","Speedy Sleigh · Reading and picture cards"];
  const stepMaterials = {
    4:[[roleCard,...trackerMaterials,songPoster,songPoster2],[songSheet],[songPoster,songPoster2,songSheet],reflectionPuzzleCards,[songPoster,songPoster2,songSheet]],
    5:[[roleCard,...trackerMaterials,santaPoster],[santaMain,santaExtra],[santaPoster,santaMain,santaExtra],reflectionPuzzleCards,[santaPoster,santaMain,santaExtra]],
    3:[[roleCard,...trackerMaterials,...packs],[...packs],[feastImage,...packs,speedy],reflectionPuzzleCards,[feastImage,...packs,speedy]],
    1: [[roleCard],[roleCard],[roleCard,board4,board5,scissors,glue],[],[moderation]],
    2: [[roleCard,...trackerMaterials],[clues],[clues],[mapCard,picture1,picture2,scissors,glue],[finalCard,mapCard],[moderation],[mapCard,clues],[moderation]]
  };
  function addStepMaterials(card,n) {
    const mission = card.closest("#screen-mission1") ? 1 : currentMission;
    const items = stepMaterials[mission]?.[n-1] || (mission>=3 ? (n===1?[roleCard,...trackerMaterials]:n===4?reflectionPuzzleCards:[]) : []);
    const footer = document.createElement("div"); footer.className = "step-material-footer";
    const icons = document.createElement("div"); icons.className = "step-material-icons";
    items.forEach(([src,label])=>{
      const button=document.createElement("button"); button.type="button"; button.className="step-material-button";
      button.dataset.src=src; button.dataset.label=label; button.setAttribute("aria-label",`Enlarge ${label}`); button.title=label;
      const img=document.createElement("img"); img.src=src; img.alt=label; button.append(img); icons.append(button);
    });
    icons.dataset.galleryKey=`${mission}:${n}`;
    if(items.length){
      const nav=document.createElement("div");nav.className="mini-gallery-nav";
      nav.innerHTML='<button type="button" class="material-mini-nav" data-mini-dir="-1" aria-label="Previous material">‹</button><span class="mini-gallery-count"></span><button type="button" class="material-mini-nav" data-mini-dir="1" aria-label="Next material">›</button>';
      icons.append(nav); refreshMiniGallery(icons);
    }
    footer.append(icons);
    const expand=document.createElement("button");expand.type="button";expand.className="step-expand-mark";expand.textContent="⤢";expand.setAttribute("aria-label","Enlarge work step");footer.append(expand);
    card.append(footer);
    const preview=document.createElement("div");preview.className="step-preview";const image=document.createElement("img");image.src=items[0]?.[0]||card.querySelector(".step-icons img:nth-child(2),.decorate-icons img:nth-child(2)")?.getAttribute("src")||"ui-think.png";image.alt=items[0]?.[1]||"";preview.append(image);card.append(preview);
  }
  function decorateWorkPlan() {
    document.querySelectorAll(".timeline-wrap .step .num").forEach(num => {
      const n = Number(num.textContent.trim());
      if (!n || num.querySelector("img")) return;
      if(n>10)return;
      const img = document.createElement("img");
      img.src = `number-${String(n).padStart(2,"0")}.webp`;
      img.alt = String(n);
      num.replaceChildren(img);
      num.classList.add("christmas-num");
      const card = num.closest(".step");
      addStepMaterials(card,n);
      if(card.closest("#screen-task") && currentMission>=3 && !card.querySelector("strong")?.textContent.startsWith("PRESENT")){const action=card.querySelector("strong")?.textContent;const btn=document.createElement("button");btn.type="button";btn.className="phase-card-control";btn.dataset.phaseStep=String(n-1);btn.dataset.phaseAction=action==="REFLECTION"?"music":"signal";btn.textContent=action==="REFLECTION"?"♫ START REFLECTION MUSIC":"🔔 START STEP";card.insertBefore(btn,card.querySelector(".step-material-footer"));}
      card.classList.add("step-interactive");card.tabIndex=0; const mark=document.createElement("button");mark.type="button";mark.className="overview-mark";mark.textContent="✓";mark.setAttribute("aria-label","Toggle completed step "+n);mark.onclick=e=>{e.stopPropagation();toggleStep(n-1);};card.append(mark);
      const heading=card.querySelector("strong");if(heading){card.dataset.fullHeading=heading.textContent;heading.textContent=({"READ & THINK":"READ","SHARE & WORK TOGETHER":"SHARE","REFLECT":"REFLECTION"})[heading.textContent]||heading.textContent;}
      if(card.closest("#screen-task")&&currentMission===3){const p=card.querySelector("p");if(p)p.textContent=["Choose your roles. Share the four card packs. In a team of five, two children read one pack together.","Read your two clues. Think about the pictures.","Share your clues. Listen to each other. Cross out the wrong pictures. Finished? Try Speedy Sleigh!","Use your reflection puzzle. Choose your team goal. Reflect on your reading.","Read your clues aloud. Cross out the wrong pictures. Check together."][n-1]||p.textContent;}
      const socialLabel=card.querySelector("b");if(socialLabel&&socialLabel.textContent.trim()==="GROUP WORK")socialLabel.textContent="TEAM WORK";
      if(card.closest('#screen-task') && [2,3].includes(currentMission) && heading?.textContent==='READ'){
        const social=card.querySelector('b'), icons=card.querySelector('.step-icons,.decorate-icons');
        if(social&&icons){social.textContent='INDIVIDUAL / PARTNER WORK';const solo=icons.querySelector('img')?.cloneNode();if(solo){solo.alt='Individual work';const slash=document.createElement('span');slash.className='social-slash';slash.textContent='/';const partner=document.createElement('span');partner.className='partner-visual';partner.setAttribute('aria-label','Partner work');const a=solo.cloneNode(),b=solo.cloneNode();a.alt='';b.alt='';partner.append(a,b);icons.replaceChildren(solo,slash,partner);icons.classList.add('social-pair');}}
      }
      card.setAttribute("role","group");
      card.setAttribute("aria-label",`Step ${n}: ${card.querySelector("strong,b")?.textContent || "Work plan"}. Enlarge`);
      const open = () => {
        focusSteps = [...card.closest(".timeline-wrap").querySelectorAll(".step")];
        focusReturn = card;
        showFocus(focusSteps.indexOf(card));
        $("#workFocusClose").focus();
      };
      card.addEventListener("click", e => { if (!e.target.closest("button,a") || e.target.closest(".step-expand-mark")) open(); });
      card.addEventListener("keydown", e => { if (e.target === card && (e.key === "Enter" || e.key === " ")) {e.preventDefault();open();} });
    });
    refreshStepMarks();
  }
  $("#workFocusClose").addEventListener("click",closeFocus);
  $("#workFocusPrev").addEventListener("click",()=>{showFocus(focusIndex-1);if(currentMission>=3&&focusReturn?.closest("#screen-task"))selectPhase(focusIndex,false);});
  $("#workFocusNext").addEventListener("click",()=>{const next=focusIndex+1;showFocus(next);if(currentMission>=3&&focusReturn?.closest("#screen-task"))selectPhase(next,false);});
  let swipeStart=null;focusModal.addEventListener("touchstart",e=>{if(e.touches.length===1&&!e.target.closest("button,.focus-materials"))swipeStart=[e.touches[0].clientX,e.touches[0].clientY];},{passive:true});focusModal.addEventListener("touchend",e=>{if(!swipeStart)return;const t=e.changedTouches[0],dx=t.clientX-swipeStart[0],dy=t.clientY-swipeStart[1];swipeStart=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)showFocus(focusIndex+(dx<0?1:-1));},{passive:true});
  document.addEventListener("keydown",e=>{if(!focusModal.classList.contains("hidden")&&materialModal.classList.contains("hidden")&&$("#imageModal").classList.contains("hidden")&&!e.target.closest("input,textarea")&&["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();showFocus(focusIndex+(e.key==="ArrowRight"?1:-1));}});
  focusModal.addEventListener("click", e=>{if(e.target===focusModal) closeFocus();});
  // Independent material viewer: stays above the work-step dialog.
  const materialModal=document.createElement("div");
  materialModal.className="modal hidden"; materialModal.id="stepMaterialModal";
  materialModal.setAttribute("role","dialog"); materialModal.setAttribute("aria-modal","true"); materialModal.setAttribute("aria-labelledby","stepMaterialTitle");
  materialModal.innerHTML='<div class="modal-card step-material-view"><button type="button" class="modal-close" aria-label="Close material">×</button><h2 id="stepMaterialTitle"></h2><div class="material-gallery-nav"><button type="button" data-material-prev aria-label="Previous material">←</button><span id="materialCounter"></span><button type="button" data-material-next aria-label="Next material">→</button></div><div class="material-scroll"><img alt="" draggable="false"></div><div class="material-gallery-bottom"><button type="button" class="primary feast-link" id="materialMarkFeast" hidden>MARK THE PICTURES</button><div class="material-zoom-controls"><button type="button" data-z="-1">−</button><button type="button" data-z="0">100%</button><button type="button" data-z="1">+</button></div><button type="button" class="primary mission-back step-material-back">← BACK</button></div><p class="material-hint">Swipe left or right · Wischen</p></div>';
  document.body.append(materialModal);
  let materialReturn=null, zoom=1, gallery=[], galleryIndex=0, touchStart=null, galleryKey=null;
  function refreshMiniGallery(group){if(!group)return;const buttons=[...group.querySelectorAll(".step-material-button")];if(!buttons.length)return;const i=Math.max(0,Math.min(buttons.length-1,materialPositions.get(group.dataset.galleryKey)||0));buttons.forEach((b,j)=>b.hidden=group.classList.contains("reflection-five")?false:group.classList.contains("board-four")?Math.floor(j/4)!==Math.floor(i/4):j!==i);const counter=group.querySelector(".mini-gallery-count");if(counter)counter.textContent=group.classList.contains("board-four")?`${Math.floor(i/4)*4+1}–${Math.min(buttons.length,Math.floor(i/4)*4+4)} / ${buttons.length}`:`${i+1} / ${buttons.length}`;const prev=group.querySelector('[data-mini-dir="-1"]'),next=group.querySelector('[data-mini-dir="1"]');if(prev)prev.disabled=group.classList.contains("board-four")?i<4:i===0;if(next)next.disabled=group.classList.contains("board-four")?Math.floor(i/4)===Math.floor((buttons.length-1)/4):i===buttons.length-1;}
  function rememberMaterial(key,index){if(!key)return;materialPositions.set(key,index);document.querySelectorAll(".step-material-icons").forEach(g=>{if(g.dataset.galleryKey===key)refreshMiniGallery(g);});}
  function moveMini(group,dir){const count=group.querySelectorAll(".step-material-button").length;rememberMaterial(group.dataset.galleryKey,Math.max(0,Math.min(count-1,(materialPositions.get(group.dataset.galleryKey)||0)+dir*(group.classList.contains("board-four")?4:1))));}
  document.addEventListener("click",e=>{const b=e.target.closest(".material-mini-nav");if(b){e.preventDefault();moveMini(b.closest(".step-material-icons"),Number(b.dataset.miniDir));}});
  let miniStart=null, suppressMiniClick=0;
  document.addEventListener("pointerdown",e=>{const g=e.target.closest(".step-material-icons");if(g&&!e.target.closest(".material-mini-nav")&&e.isPrimary)miniStart={g,x:e.clientX,y:e.clientY,id:e.pointerId};});
  document.addEventListener("pointercancel",()=>miniStart=null);
  document.addEventListener("pointerup",e=>{if(!miniStart||miniStart.id!==e.pointerId)return;const {g,x,y}=miniStart;miniStart=null;const dx=e.clientX-x,dy=e.clientY-y;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.3){moveMini(g,dx<0?1:-1);suppressMiniClick=Date.now()+450;}});
  document.addEventListener("click",e=>{if(Date.now()<suppressMiniClick&&e.target.closest(".step-material-icons")){e.preventDefault();e.stopImmediatePropagation();}},true);
  const scrollArea=materialModal.querySelector(".material-scroll");
  function setZoom(z){zoom=Math.max(1,Math.min(4,z));const img=scrollArea.querySelector("img");img.style.width=(zoom*100)+"%";img.style.maxWidth="none";img.style.maxHeight=zoom===1?"100%":"none";img.style.height=zoom===1?"100%":"auto";scrollArea.classList.toggle("zoomed",zoom>1);materialModal.querySelector('[data-z="0"]').textContent=Math.round(zoom*100)+"%";if(zoom===1){scrollArea.scrollTop=0;scrollArea.scrollLeft=0;}}
  function itemOf(button){return {src:button.dataset.src||button.dataset.material||button.dataset.image,label:button.dataset.label||button.textContent.trim()||button.querySelector("img")?.alt||"Material"};}
  function showMaterial(index){if(index<0||index>=gallery.length)return;galleryIndex=index;rememberMaterial(galleryKey,index);const item=gallery[index];materialModal.querySelector("#materialMarkFeast").hidden=item.src!=="mission3-feast.png";materialModal.querySelector("h2").textContent=item.label;const image=scrollArea.querySelector("img");image.src=item.src;image.alt=item.label;setZoom(1);$("#materialCounter").textContent=`${index+1} / ${gallery.length}`;materialModal.querySelector("[data-material-prev]").disabled=index===0;materialModal.querySelector("[data-material-next]").disabled=index===gallery.length-1;materialModal.querySelector(".material-hint").hidden=gallery.length<2;}
  function closeStepMaterial(){materialModal.classList.add("hidden");scrollArea.querySelector("img").removeAttribute("src");const returnButton=materialReturn?.closest(".step-material-icons")?.querySelector(".step-material-button:not([hidden])")||materialReturn;returnButton?.focus({preventScroll:true});materialReturn=null;galleryKey=null;}
  function openMaterials(button){const group=button.closest(".step-material-icons");if(!group)return;const candidates=[...group.querySelectorAll(".step-material-button")];gallery=candidates.map(itemOf).filter(x=>x.src);if(!gallery.length)return;galleryKey=group.dataset.galleryKey;materialReturn=button;$("#imageModal").classList.add("hidden");materialModal.classList.remove("hidden");showMaterial(Math.max(0,candidates.indexOf(button)));materialModal.querySelector(".modal-close").focus();}
  document.addEventListener("click",e=>{const button=e.target.closest(".step-material-button");if(!button)return;e.preventDefault();openMaterials(button);});
  materialModal.addEventListener("click",e=>{const b=e.target.closest("[data-z]");if(b)setZoom(Number(b.dataset.z)===0?1:zoom+Number(b.dataset.z)*.5);if(e.target.closest("[data-material-prev]"))showMaterial(galleryIndex-1);if(e.target.closest("[data-material-next]"))showMaterial(galleryIndex+1);if(e.target===materialModal||e.target.closest(".modal-close,.step-material-back"))closeStepMaterial();});
  let pinch=null;
  const distance=ts=>Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY);
  scrollArea.addEventListener("touchstart",e=>{if(e.touches.length===2){pinch={distance:distance(e.touches),zoom};touchStart=null;e.preventDefault();}else if(zoom===1&&e.touches.length===1){touchStart=[e.touches[0].clientX,e.touches[0].clientY];}else touchStart=null;},{passive:false});
  scrollArea.addEventListener("touchmove",e=>{if(pinch&&e.touches.length===2){e.preventDefault();setZoom(pinch.zoom*distance(e.touches)/Math.max(1,pinch.distance));}},{passive:false});
  scrollArea.addEventListener("touchend",e=>{if(pinch){if(!e.touches.length)pinch=null;touchStart=null;return;}if(!touchStart||zoom!==1)return;const t=e.changedTouches[0],dx=t.clientX-touchStart[0],dy=t.clientY-touchStart[1];touchStart=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)showMaterial(galleryIndex+(dx<0?1:-1));},{passive:true});
  scrollArea.addEventListener("touchcancel",()=>{touchStart=null;pinch=null;});
  let mouseSwipe=null;
  scrollArea.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&zoom===1){mouseSwipe=[e.clientX,e.clientY];scrollArea.setPointerCapture(e.pointerId);}});
  scrollArea.addEventListener("pointerup",e=>{if(!mouseSwipe)return;const [x,y]=mouseSwipe;mouseSwipe=null;const dx=e.clientX-x,dy=e.clientY-y;if(zoom===1&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)showMaterial(galleryIndex+(dx<0?1:-1));});
  scrollArea.addEventListener("pointercancel",()=>mouseSwipe=null);
  document.addEventListener("keydown",e=>{if(!materialModal.classList.contains("hidden")){if(e.key==="Escape"){e.preventDefault();closeStepMaterial();}if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();showMaterial(galleryIndex+(e.key==="ArrowRight"?1:-1));}}else if(e.key==="Escape"&&!focusModal.classList.contains("hidden")){e.preventDefault();closeFocus();}});
  decorateWorkPlan();

  document.addEventListener("click", e=>{const b=e.target.closest(".garden-link:not(.puzzle-link):not(.feast-link)");if(!b)return;selectPhase(b.dataset.garden==="entry"?reflectionPhase():presentPhase(),false); if(b.dataset.garden==="entry"){openGarden();}else if(b.dataset.garden==="present"){openBoardPresentation();}else{openBoardPage(`reflection.html?mission=${currentMission}&view=${b.dataset.garden}&return=1`,"Our Growing Journey");}});
  document.addEventListener("click",e=>{const b=e.target.closest(".phase-card-control");if(!b)return;selectPhase(Number(b.dataset.phaseStep),true);if(b.dataset.phaseAction==="music"){if(gardenMusic.paused)startGardenMusic().catch(()=>{const st=$("#phaseSoundStatus");if(st)st.textContent="Bitte Musik erneut starten.";});else{stopGardenMusic();closeFocus();selectPhase(presentPhase(),true);}syncMusicButtons();}else if(b.dataset.phaseAction==="present"){stopGardenMusic();closeFocus();}else playPhaseChime();});
  let feastFrame=null;document.addEventListener("click",e=>{if(!e.target.closest(".feast-link")||feastFrame)return;feastFrame=document.createElement("iframe");feastFrame.title="Mark the Christmas Feast pictures";feastFrame.src="mission3-feast-board.html";feastFrame.style.cssText="position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483000;background:#faf5e8";document.body.append(feastFrame);});window.addEventListener("message",e=>{if(feastFrame&&e.source===feastFrame.contentWindow&&e.origin===location.origin&&e.data?.type==="closeFeastBoard"){feastFrame.remove();feastFrame=null;}});
  $("#teacherResetModal .teacher-reset-actions")?.insertAdjacentHTML("beforeend", '<button type="button" id="gardenAdmin">REFLECTION OVERVIEW</button>');
  $("#gardenAdmin")?.addEventListener("click",()=>location.href="reflection.html?mission=3&view=teacher");
  renderWords("decorations", "#wordGrid");
  // Persistent teaching navigation. No automatic chime or code changes.
  var boardNav=document.createElement("nav");boardNav.id="boardNav";boardNav.className="board-nav hidden";boardNav.setAttribute("aria-label","Mission navigation");
  const navIcons={home:'<path d="m3 10 9-7 9 7v11h-7v-7h-4v7H3z"/>',missions:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',look:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="2"/><path d="m4 18 5-5 4 4 3-6 5 7"/>',words:'<path d="M3 5h10M8 3v2m-4 3c1 4 4 7 9 9M12 5c-1 5-4 9-9 12m12 4 4-10 4 10m-7-3h6"/>',review:'<path d="M12 6C8 3 4 3 2 4v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2zm0 0v15"/>',listen:'<path d="M3 14v-3a9 9 0 0 1 18 0v3M3 13h4v8H4a1 1 0 0 1-1-1zm18 0h-4v8h3a1 1 0 0 0 1-1z"/>',goal:'<path d="M5 22V3m0 1h14l-3 5 3 5H5"/>',overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',reflect:'<path d="M12 22V10m0 5C2 15 2 5 2 5s10 0 10 10zm0-3C12 3 22 2 22 2s0 10-10 10z"/>',present:'<rect x="3" y="3" width="18" height="13" rx="1"/><path d="M12 16v5m-6 0h12"/>',chime:'<path d="M4 17h16l-2-3v-4a6 6 0 0 0-12 0v4zM10 21h4"/>',music:'<path d="M9 18V5l12-2v13M9 18a3 3 0 1 1-3-3h3m12 1a3 3 0 1 1-3-3h3"/>',fullscreen:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/>'};
  const navSpecs=[['home','HOME'],['missions','MISSIONS'],['look','LOOK'],['words','WORDS'],['review','ALL WORDS','Christmas Words'],['listen','LISTEN'],['goal','GOAL'],['overview','WORK PLAN'],['reflect','REFLECTION'],['present','PRESENT'],['chime','CHIME','Play chime'],['music','MUSIC','Reflection music'],['fullscreen','FULL','Fullscreen']];
  boardNav.innerHTML='<div class="board-nav-main">'+navSpecs.map(([key,label,desc])=>`<button type="button" data-board="${key}" aria-label="${desc||label}" title="${desc||label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${navIcons[key]}</svg><span class="nav-caption">${label}</span></button>`).join('')+'</div><div class="board-step-nav" aria-label="Work steps"></div>';

  document.body.append(boardNav);
  const teacherMenu=document.createElement('details');teacherMenu.className='teacher-tools';
  teacherMenu.innerHTML='<summary>⚙ TEACHER TOOLS</summary><div class="teacher-tools-panel"><button type="button" id="toggleClassTimer">SHOW / HIDE TIMER</button></div>';
  const toolsPanel=teacherMenu.querySelector('div');
  const mainNav=boardNav.querySelector('.board-nav-main');
  for(const key of ['chime','music','fullscreen','review']){const button=mainNav.querySelector(`[data-board="${key}"]`);if(key==='review')button.querySelector('.nav-caption').textContent='CHRISTMAS WORDS';toolsPanel.append(button);}
  for(const [label,id] of [['TIMER SETTINGS','lessonTimerClock'],['TEACHER SETTINGS','teacherResetBtn']]){const button=document.createElement('button');button.type='button';button.textContent=label;button.addEventListener('click',()=>{teacherMenu.open=false;const target=document.getElementById(id);if(id==='lessonTimerClock'){timerCollapsed=false;syncLessonTimer();}target?.click();});toolsPanel.append(button);}
  mainNav.append(teacherMenu);
  toolsPanel.addEventListener('click',()=>{teacherMenu.open=false;});
  document.addEventListener('click',e=>{if(!teacherMenu.contains(e.target))teacherMenu.open=false;});

  let boardPage=null;
  function openBoardPage(src,title){if(boardPage)boardPage.remove();boardPage=document.createElement("iframe");boardPage.className="board-subpage";boardPage.title=title;boardPage.src=src;boardPage.allow="autoplay; fullscreen";document.body.append(boardPage);const frame=boardPage;frame.addEventListener("load",()=>{try{if(frame!==boardPage)return;const doc=frame.contentDocument;if(!doc)return;if(frame.contentWindow.location.pathname.endsWith("/index.html")){frame.remove();boardPage=null;goOverview();return;}if(src.startsWith("present.html")||src.startsWith("reflection.html")){const back=src.startsWith("reflection.html")?doc.querySelector("#back"):doc.querySelector("button");if(back)back.onclick=()=>{frame.remove();boardPage=null;updateBoardNav();};}}catch{}});updateBoardNav();}
  function openBoardPresentation(){openBoardPage(currentMission===3?"mission3-present.html":`present.html?mission=${currentMission}`,"Present & Check");}
  function clearBoardOverlays(){if(boardPage){boardPage.remove();boardPage=null;}if(gardenFrame){gardenFrame.remove();gardenFrame=null;}if(puzzleFrame){puzzleFrame.remove();puzzleFrame=null;}if(feastFrame){feastFrame.remove();feastFrame=null;}closeStepMaterial();focusModal.classList.add("hidden");$("#imageModal")?.classList.add("hidden");if($("#missionWordZoom")?.open)$("#missionWordZoom").close();document.querySelectorAll(".board-goal-dialog[open]").forEach(d=>d.close());}
  window.addEventListener("message",e=>{if(!boardPage||e.source!==boardPage.contentWindow||e.origin!==location.origin)return;if(e.data?.type==="closeFeastBoard"){boardPage.remove();boardPage=null;updateBoardNav();}else if(e.data?.type==="mission3Complete"&&currentMission===3){markCompleted(3);}else if(e.data?.type==="openGrowingJourney"&&currentMission===3){openBoardPage("reflection.html?mission=3&view=results&return=1","Our Growing Journey");}});
  function goOverview(){if(currentMission===1)show("mission1");else showTask();}
  function updateBoardNav(){const active=$(".screen.active")?.id;const visible=["screen-story","screen-mission-words","screen-task","screen-mission1","screen-escape","screen-team-intro","screen-words"].includes(active);boardNav.classList.toggle("hidden",!visible);document.body.classList.toggle("board-navigation",visible);const activeKey=boardPage?"present":active==="screen-story"?storyPhase:active==="screen-mission-words"?"words":active==="screen-task"||active==="screen-mission1"?"overview":"";boardNav.querySelectorAll("[data-board]").forEach(b=>b.setAttribute("aria-current",b.dataset.board===activeKey?"page":"false"));boardNav.querySelector('[data-board="present"]').hidden=currentMission<3;boardNav.querySelector('[data-board="reflect"]').hidden=currentMission<3;boardNav.querySelector('[data-board="chime"]').hidden=active==="screen-story"&&storyPhase==="look";boardNav.querySelector('[data-board="words"]').disabled=!SITE_DATA.missions[currentMission]?.wordCategory;const musicButton=boardNav.querySelector('[data-board="music"]');musicButton.querySelector(".nav-caption").textContent=gardenMusic.paused?"MUSIC":"STOP";musicButton.setAttribute("aria-pressed",String(!gardenMusic.paused));const labels=currentMission===1?[...$("#screen-mission1").querySelectorAll(".timeline .step strong")].map(e=>e.textContent):currentMission===2?["PLAN","READ","SHARE","PLACE & STICK","GET YOUR CLUE","REFLECTION","PRESENT","REFLECTION"]:currentMission===6?["PLAN","LOOK & THINK","SOLVE & CHECK","REFLECTION","PRESENT"]:["PLAN","READ","SHARE","REFLECTION",currentMission===3?"PRESENT & CHECK":"PRESENT"];const row=boardNav.querySelector(".board-step-nav");row.replaceChildren();if(visible){labels.forEach((label,i)=>{const b=document.createElement("button");b.type="button";b.dataset.boardStep=i;b.textContent=`${i+1} · ${label}`;if((!focusModal.classList.contains("hidden")&&i===focusIndex)||(boardPage&&i===phaseIndex))b.setAttribute("aria-current","step");row.append(b);});}boardNav.classList.toggle("has-steps",row.children.length>0);boardNav.classList.toggle("compact-steps",["screen-task","screen-mission1"].includes(active)&&!boardPage&&!gardenFrame&&!puzzleFrame&&!feastFrame&&materialModal.classList.contains("hidden")&&$("#imageModal").classList.contains("hidden"));syncLessonTimer();requestAnimationFrame(fitBoard);}
  function fitBoard(){const h=boardNav.classList.contains("hidden")?0:boardNav.getBoundingClientRect().height;document.documentElement.style.setProperty("--board-nav-height",`${h}px`);const top=$(".topbar").getBoundingClientRect().height;document.documentElement.style.setProperty("--board-top-height",`${top}px`);const layout=$(".screen.active .task-layout,.screen.active .mission1-layout");if(layout){layout.style.zoom="";const title=layout.querySelector(".timeline-title");if(title)document.documentElement.style.setProperty("--timer-top",`${Math.max(8,Math.round(title.getBoundingClientRect().top))}px`);}}

  if(window.ResizeObserver){const observer=new ResizeObserver(()=>{document.documentElement.style.setProperty("--board-nav-height",`${boardNav.classList.contains("hidden")?0:boardNav.getBoundingClientRect().height}px`);document.documentElement.style.setProperty("--board-top-height",`${$(".topbar").getBoundingClientRect().height}px`);});observer.observe(boardNav);observer.observe($(".topbar"));}
  window.addEventListener("resize",fitBoard);document.addEventListener("fullscreenchange",fitBoard);
  gardenMusic.addEventListener("play",updateBoardNav);gardenMusic.addEventListener("pause",updateBoardNav);
  boardNav.addEventListener("click",async e=>{const b=e.target.closest("button");if(!b)return;const action=b.dataset.board;if(action==="missions"){openJourneyOverlay();return;}if(action==="chime"){playPhaseChime();return;}if(action==="music"){if(gardenMusic.paused)startGardenMusic().catch(()=>{b.querySelector(".nav-caption").textContent="RETRY";});else {if(timedReflectionActive())resetLessonTimer();else stopGardenMusic();}return;}if(action==="fullscreen"){try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else alert("Use your browser’s fullscreen or Add to Home Screen option.");}catch{alert("Fullscreen is not available in this browser.");}return;}closeJourneyOverlay();clearBoardOverlays();if(b.dataset.boardStep!==undefined){goOverview();const cards=[...$(".screen.active .timeline-wrap").querySelectorAll(".step")];const i=Number(b.dataset.boardStep);if(!cards[i])return;focusSteps=cards;focusReturn=cards[i];selectPhase(i,false);showFocus(i);return;}if(action==="home")show("home");else if(action==="look"){const remembered=phaseIndex,wordsVisible=missionWordsVisible;openMission(currentMission);phaseIndex=remembered;missionWordsVisible=wordsVisible;}else if(action==="words")showWordsForMission();else if(action==="review"){renderWords("decorations","#wordGrid");show("words");}else if(action==="listen"){if(currentMission===4&&storyPhase==="look")showWordsForMission();else showListening();}else if(action==="overview")goOverview();else if(action==="goal"){goOverview();if(currentMission!==1)enlargeGoal();}else if(action==="reflect"){goOverview();const cards=phaseCards();const i=reflectionPhase();focusSteps=cards;focusReturn=cards[i];selectPhase(i,false);showFocus(i);}else if(action==="present"){goOverview();openBoardPresentation();}updateBoardNav();});
  function addBoardClues(copy,withFeast=false){const container=document.createElement("div");container.className="board-clue-groups";for(const [title,start,count,key] of [["MUST DO",1,8,"must"],["SPEEDY SLEIGH · EXTRA",9,4,"extra"]]){const section=document.createElement("section");section.className="board-clue-section "+key;const heading=document.createElement("h3");heading.textContent=title;section.append(heading);const group=document.createElement("div");group.className="step-material-icons board-four";group.dataset.galleryKey=`3:clues:${key}`;for(let i=start;i<start+count;i++){const b=document.createElement("button");b.type="button";b.className="step-material-button";b.dataset.src=`present-clue-${i}.webp`;b.dataset.label=`${title} · Clue ${i-start+1}`;const img=document.createElement("img");img.src=b.dataset.src;img.alt=b.dataset.label;b.append(img);group.append(b);}const nav=document.createElement("div");nav.className="mini-gallery-nav";nav.innerHTML='<button type="button" class="material-mini-nav" data-mini-dir="-1" aria-label="Previous four cards">‹</button><span class="mini-gallery-count"></span><button type="button" class="material-mini-nav" data-mini-dir="1" aria-label="Next four cards">›</button>';group.append(nav);if(key==="must"){const direct=document.createElement("div");direct.className="clue-pages";for(const [first,last] of [[0,3],[4,7]]){const b=document.createElement("button");b.type="button";b.textContent=`CARDS ${first+1}–${last+1}`;b.onclick=()=>rememberMaterial(group.dataset.galleryKey,first);direct.append(b);}nav.replaceChildren(direct);}else nav.hidden=true;section.append(group);container.append(section);refreshMiniGallery(group);}const tabs=document.createElement("div");tabs.className="clue-tabs";if(withFeast){const f=document.createElement("section");f.className="board-clue-section feast-preview";const b=document.createElement("button");b.type="button";b.className="feast-link feast-preview-button";const img=document.createElement("img");img.src="mission3-feast.png";img.alt="Christmas Feast picture";const label=document.createElement("span");label.textContent="MARK THE PICTURES";b.append(img,label);f.append(b);container.prepend(f);}const sections=[...container.children];tabs.style.gridTemplateColumns=`repeat(${sections.length},minmax(0,1fr))`;sections.forEach((section,i)=>{const b=document.createElement("button");b.type="button";b.textContent=section.classList.contains("extra")?"SPEEDY SLEIGH":section.classList.contains("feast-preview")?"FEAST PICTURE":"MUST DO";b.classList.toggle("extra-tab",section.classList.contains("extra"));b.onclick=()=>{sections.forEach((x,j)=>x.hidden=j!==i);[...tabs.children].forEach((x,j)=>x.setAttribute("aria-pressed",String(j===i)));};tabs.append(b);});container.prepend(tabs);tabs.firstChild.click();copy.append(container);}
  // Goal can be read in enlarged view without changing lesson phase.
  const goal=$("#screen-task .goal-strip");goal?.setAttribute("tabindex","0");goal?.setAttribute("role","button");function enlargeGoal(){const d=document.createElement("dialog");d.className="board-goal-dialog";const close=document.createElement("button");close.textContent="× CLOSE";close.onclick=()=>d.close();const title=document.createElement("h2");title.textContent=$(".screen.active .goal-row h2,.screen.active #goalText")?.textContent||"YOUR GOAL";d.append(close,title);document.body.append(d);d.addEventListener("close",()=>d.remove());d.show();}const firstGoal=$("#screen-mission1 .goal-row");firstGoal?.setAttribute('role','button');firstGoal?.setAttribute('tabindex','0');firstGoal?.addEventListener('click',enlargeGoal);firstGoal?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();enlargeGoal();}});goal?.addEventListener("click",enlargeGoal);goal?.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();enlargeGoal();}});

  // One phase timer. Deadline-based countdown survives background throttling.
  let lessonTimerState=null, lessonTimerContext=null, lessonTimerInterval=null;
  const lessonTimerPreferences=new Map();
  let chimeContext=null,chimeBuffer=null,chimeLoading=null;
  const timerPanel=document.createElement("aside");
  timerPanel.id="lessonTimer";timerPanel.hidden=true;timerPanel.setAttribute("aria-label","Your time");
  timerPanel.innerHTML=`<div class="lesson-timer-title">YOUR TIME</div>
    <button class="lesson-clock" id="lessonTimerClock" type="button" aria-label="Set exact time" title="Set minutes and seconds"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="72" fill="#fffaf0" stroke="#d5b65c" stroke-width="2"/><circle cx="80" cy="80" r="62" fill="none" stroke="#e1d8c3" stroke-width="12"/><circle id="lessonTimerRing" cx="80" cy="80" r="62" fill="none" stroke="#659d38" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90 80 80)"/><text id="lessonTimerDigits" x="80" y="91" font-size="38" font-weight="800" text-anchor="middle" fill="#36583b">03:00</text></svg></button><button type="button" id="lessonTimerEnlarge" aria-label="Enlarge timer" aria-expanded="false" title="Enlarge timer">⤢</button>
    <div class="lesson-timer-adjust"><button type="button" id="lessonTimerMinus" aria-label="One minute less">−1m</button><button type="button" id="lessonTimerPlus" aria-label="One minute more">+1m</button><button type="button" id="lessonTimerMinusSec" aria-label="Fifteen seconds less">−15s</button><button type="button" id="lessonTimerPlusSec" aria-label="Fifteen seconds more">+15s</button></div>
    <div class="lesson-timer-modes" role="group" aria-label="Timer mode"><button type="button" id="lessonModeWork">🔔 WORK</button><button type="button" id="lessonModeReflection">♫ REFLECTION</button></div><button type="button" id="lessonTimerStart" class="lesson-timer-main">▶ START</button>
    <button type="button" id="lessonTimerReset" class="lesson-timer-reset" hidden>■ STOP / RESET</button>
    <span id="lessonTimerCue" class="lesson-timer-cue"></span><span id="lessonTimerStatus" class="lesson-timer-status" role="status" aria-live="polite"></span>`;
  document.body.append(timerPanel);
  function timedReflectionActive(){return !!lessonTimerState&&lessonTimerState.reflection&&["running","paused"].includes(lessonTimerState.mode);}
  function timerContext(){
    const screen=$('.screen.active')?.id;
    if(!screen)return null;
    return {key:String(currentMission)};
  }
  function primeTimerChime(){
    // Unlock Web Audio from a teacher's START gesture, rather than relying solely on delayed autoplay.
    try{const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;if(!chimeContext)chimeContext=new AudioCtx();chimeContext.resume().catch(()=>{});if(!chimeBuffer&&!chimeLoading){chimeLoading=fetch(phaseChime.currentSrc||phaseChime.src).then(r=>{if(!r.ok)throw Error("chime");return r.arrayBuffer();}).then(a=>chimeContext.decodeAudioData(a)).then(b=>{chimeBuffer=b;}).catch(()=>{}).finally(()=>{chimeLoading=null;});}}catch{}
  }
  function playTimerChime(){try{if(chimeBuffer&&chimeContext?.state==="running"){const src=chimeContext.createBufferSource();src.buffer=chimeBuffer;src.connect(chimeContext.destination);src.start();return;}}catch{}phaseChime.currentTime=0;phaseChime.play().catch(()=>{$("#lessonTimerStatus").textContent="Time is up! Tap 🔔 if needed.";});}
  function timerRemaining(){return lessonTimerState.mode==="running"?Math.max(0,lessonTimerState.deadline-Date.now()):lessonTimerState.remaining;}
  function renderLessonTimer(){if(!lessonTimerState)return;const t=lessonTimerState;const remaining=timerRemaining();const secs=Math.ceil(remaining/1000);$("#lessonTimerDigits").textContent=`${String(Math.floor(secs/60)).padStart(2,"0")}:${String(secs%60).padStart(2,"0")}`;$("#lessonTimerRing").setAttribute("stroke-dasharray",`${Math.max(0,Math.min(100,remaining/t.total*100))} 100`);$("#lessonTimerRing").style.visibility=remaining>0?"visible":"hidden";timerPanel.dataset.mode=t.mode;const locked=['running','paused'].includes(t.mode);for(const [id,selected] of [['#lessonModeWork',!t.reflection],['#lessonModeReflection',t.reflection]]){const b=$(id);b.disabled=locked;b.setAttribute('aria-pressed',String(selected));}$("#lessonTimerStart").textContent=t.mode==="running"?"Ⅱ PAUSE":t.mode==="paused"?"▶ RESUME":t.mode==="done"?"↻ START":"▶ START";$("#lessonTimerReset").hidden=t.mode==="idle";const base=["idle","done"].includes(t.mode)?t.total:remaining;for(const id of ["#lessonTimerMinus","#lessonTimerMinusSec"])$(id).disabled=base<=1000;for(const id of ["#lessonTimerPlus","#lessonTimerPlusSec"])$(id).disabled=base>=3600000;$("#lessonTimerCue").textContent=t.reflection?"♫ MUSIC ENDS":"🔔 CHIME AT END";}
  function clearTimerInterval(){if(lessonTimerInterval!==null){clearInterval(lessonTimerInterval);lessonTimerInterval=null;}}
  function cancelLessonTimer(){if(!lessonTimerState)return;const wasReflection=timedReflectionActive();clearTimerInterval();lessonTimerState=null;lessonTimerContext=null;if(wasReflection)stopGardenMusic();timerPanel.hidden=true;timerPanel.classList.remove("timer-large");document.body.classList.remove("lesson-timer-visible");$("#lessonTimerEnlarge").setAttribute("aria-expanded","false");$("#lessonTimerStatus").textContent="";}
  let timerCollapsed=false;
  document.addEventListener("click",e=>{if(e.target.closest("#toggleClassTimer")){timerCollapsed=!timerCollapsed;syncLessonTimer();}});
  function syncLessonTimer(){const context=timerContext();if(!context){timerPanel.hidden=true;timerPanel.classList.remove("timer-large");document.body.classList.remove("lesson-timer-visible");return;}if(!lessonTimerState||lessonTimerState.key!==context.key){cancelLessonTimer();const ms=lessonTimerPreferences.get(context.key)||180000;lessonTimerState={...context,reflection:false,total:ms,remaining:ms,deadline:0,mode:"idle"};}lessonTimerContext=context;timerPanel.hidden=timerCollapsed;document.body.classList.toggle("lesson-timer-visible",!timerCollapsed);renderLessonTimer();}
  function lessonTimerTick(){if(!lessonTimerState||lessonTimerState.mode!=="running")return;if(timerRemaining()<=0){const t=lessonTimerState;t.remaining=0;t.mode="done";clearTimerInterval();if(t.reflection)stopGardenMusic();else playTimerChime();$("#lessonTimerStatus").textContent="TIME IS UP!";}renderLessonTimer();}
  function setLessonTime(ms){if(!lessonTimerState)return;const t=lessonTimerState;ms=Math.max(1000,Math.min(3600000,Math.round(ms/1000)*1000));if(t.mode==="idle"||t.mode==="done"){t.total=t.remaining=ms;t.mode="idle";lessonTimerPreferences.set(t.key,ms);$("#lessonTimerStatus").textContent="";}else{const old=timerRemaining();t.total=Math.max(ms,t.total+ms-old);t.remaining=ms;if(t.mode==="running")t.deadline=Date.now()+ms;}renderLessonTimer();}
  function changeLessonTime(deltaSeconds){if(!lessonTimerState)return;const t=lessonTimerState;const base=["idle","done"].includes(t.mode)?t.total:Math.ceil(timerRemaining()/1000)*1000;setLessonTime(base+deltaSeconds*1000);}

  function chooseLessonMode(reflection){const t=lessonTimerState;if(!t||['running','paused'].includes(t.mode))return;t.reflection=reflection;renderLessonTimer();}
  $('#lessonModeWork').onclick=()=>chooseLessonMode(false);$('#lessonModeReflection').onclick=()=>chooseLessonMode(true);
  function startPauseLessonTimer(){if(!lessonTimerState)return;const t=lessonTimerState;if(t.mode==="running"){t.remaining=timerRemaining();t.mode="paused";clearTimerInterval();if(t.reflection)gardenMusic.pause();$("#lessonTimerStatus").textContent="PAUSED";renderLessonTimer();return;}if(t.mode==="idle"||t.mode==="done"){t.remaining=t.total;if(t.reflection){startGardenMusic().catch(()=>{if(lessonTimerState===t)$("#lessonTimerStatus").textContent="Tap ♫ START if music is blocked.";});}else{stopGardenMusic();primeTimerChime();} }else if(!t.reflection){primeTimerChime();}else if(gardenMusic.paused){startGardenMusic().catch(()=>{});}t.mode="running";t.deadline=Date.now()+t.remaining;$("#lessonTimerStatus").textContent="";clearTimerInterval();lessonTimerInterval=setInterval(lessonTimerTick,150);lessonTimerTick();}
  function resetLessonTimer(){if(!lessonTimerState)return;const t=lessonTimerState;clearTimerInterval();const reflection=t.reflection;t.mode="idle";t.remaining=t.total;if(reflection)stopGardenMusic();$("#lessonTimerStatus").textContent="";renderLessonTimer();}
  $("#lessonTimerMinus").onclick=()=>changeLessonTime(-60);$("#lessonTimerPlus").onclick=()=>changeLessonTime(60);$("#lessonTimerMinusSec").onclick=()=>changeLessonTime(-15);$("#lessonTimerPlusSec").onclick=()=>changeLessonTime(15);$("#lessonTimerStart").onclick=startPauseLessonTimer;$("#lessonTimerReset").onclick=resetLessonTimer;
  $("#lessonTimerEnlarge").onclick=()=>{const large=timerPanel.classList.toggle("timer-large");$("#lessonTimerEnlarge").setAttribute("aria-expanded",String(large));};
  const exactTime=document.createElement("dialog");exactTime.id="lessonExactTime";exactTime.innerHTML='<form method="dialog"><h2>SET YOUR TIME</h2><div class="exact-time-fields"><label>MINUTES<input id="exactMinutes" type="number" min="0" max="60" step="1" inputmode="numeric" required></label><span>:</span><label>SECONDS<input id="exactSeconds" type="number" min="0" max="59" step="1" inputmode="numeric" required></label></div><div class="exact-time-actions"><button value="cancel" formnovalidate>CANCEL</button><button value="apply">SET TIME</button></div></form>';document.body.append(exactTime);
  $("#lessonTimerClock").onclick=()=>{if(!lessonTimerState)return;const s=Math.ceil((["idle","done"].includes(lessonTimerState.mode)?lessonTimerState.total:timerRemaining())/1000);$("#exactMinutes").value=Math.floor(s/60);$("#exactSeconds").value=s%60;exactTime.returnValue="";exactTime.showModal();};
  exactTime.querySelector("form").addEventListener("submit",e=>{e.preventDefault();if(e.submitter?.value==="apply")setLessonTime((Number($("#exactMinutes").value)*60+Number($("#exactSeconds").value))*1000);exactTime.close();});
  document.addEventListener("visibilitychange",lessonTimerTick);
  // Re-evaluate the view after explicit phase navigation, not when just zooming an image.
  window.addEventListener("pagehide",()=>{clearTimerInterval();if(timedReflectionActive())stopGardenMusic();});
  const journeyKey="whovilleCompletedMissions";
  function completedMissions(){try{const saved=localStorage.getItem(journeyKey);if(saved!==null)return new Set(JSON.parse(saved));const old=unlocked();const done=[1,2,3,4,5].filter(n=>old.has(n+1));localStorage.setItem(journeyKey,JSON.stringify(done));return new Set(done);}catch{return new Set();}}
  function markCompleted(n){if(n<1||n>6)return;const done=completedMissions();done.add(n);try{localStorage.setItem(journeyKey,JSON.stringify([...done]));}catch{}renderJourney();}
  const journeyOverlay=document.createElement("section");journeyOverlay.id="journeyOverlay";journeyOverlay.hidden=true;journeyOverlay.setAttribute("role","dialog");journeyOverlay.setAttribute("aria-label","Our Christmas Journey");journeyOverlay.innerHTML='<div class="journey-overlay-card"><button type="button" class="journey-close" aria-label="Close missions">×</button><h2>OUR CHRISTMAS JOURNEY</h2><p>Different strengths. One team. One mission.</p><div class="journey-track overlay-track"></div><button type="button" class="journey-return">← BACK TO CURRENT MISSION</button></div>';document.body.append(journeyOverlay);
  const videoOverlay=document.createElement("section");videoOverlay.id="journeyVideo";videoOverlay.hidden=true;videoOverlay.setAttribute("role","dialog");videoOverlay.setAttribute("aria-label","Escape Room explanation");videoOverlay.innerHTML='<div class="journey-video-card"><button type="button" class="journey-close" aria-label="Close video">×</button><h2>THE ESCAPE ROOM</h2><div class="journey-video-slot"></div><div class="journey-video-actions"><button type="button" class="journey-return">← BACK</button><a class="journey-return journey-open-video" target="_blank" rel="noopener">OPEN VIDEO ↗</a></div></div>';document.body.append(videoOverlay);
  let journeyOpener=null;
  function openJourneyOverlay(){journeyOpener=document.activeElement;renderJourney();journeyOverlay.hidden=false;journeyOverlay.querySelector(".journey-close").focus({preventScroll:true});}
  function closeJourneyOverlay(){if(!journeyOverlay.hidden){journeyOverlay.hidden=true;journeyOpener?.focus({preventScroll:true});journeyOpener=null;}closeJourneyVideo();}
  function openJourneyVideo(){const original=$("#screen-escape .video-box iframe");if(!original)return;const copy=original.cloneNode(true);copy.title="Escape Room explanation";copy.setAttribute("allow","autoplay; fullscreen");const link=videoOverlay.querySelector(".journey-open-video");if(link)link.href=original.src;videoOverlay.querySelector(".journey-video-slot").replaceChildren(copy);videoOverlay.hidden=false;videoOverlay.querySelector(".journey-close").focus({preventScroll:true});}
  function closeJourneyVideo(){if(videoOverlay.hidden)return;videoOverlay.hidden=true;videoOverlay.querySelector(".journey-video-slot").replaceChildren();}
  journeyOverlay.querySelectorAll(".journey-close,.journey-return").forEach(b=>b.onclick=closeJourneyOverlay);
  videoOverlay.querySelectorAll(".journey-close,.journey-return").forEach(b=>b.onclick=closeJourneyVideo);
  $("#miniJourney").onclick=openJourneyOverlay;
  const homeJourneyToggle=$("#homeJourneyToggle"), homeJourneyTrack=$("#homeJourneyTrack");
  homeJourneyToggle.onclick=()=>{const open=homeJourneyTrack.hidden;homeJourneyTrack.hidden=!open;homeJourneyToggle.setAttribute("aria-expanded",String(open));homeJourneyToggle.querySelector("span").textContent=open?"▾":"▴";};
  $("#homeJourneyExpand").onclick=openJourneyOverlay;
  const sceneImage=new Image();sceneImage.onload=()=>{if(sceneImage.naturalHeight)document.documentElement.style.setProperty("--whoville-ratio",String(sceneImage.naturalWidth/sceneImage.naturalHeight));};sceneImage.src="whoville-background-v2.png";
  document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;if(!videoOverlay.hidden){e.preventDefault();e.stopImmediatePropagation();closeJourneyVideo();}else if(!journeyOverlay.hidden){e.preventDefault();e.stopImmediatePropagation();closeJourneyOverlay();}},true);
  function openCompletedTask(n){if(!unlocked().has(n)||!completedMissions().has(n))return;closeJourneyOverlay();clearBoardOverlays();if(currentMission!==n)openMission(n);goOverview();if(n===3){openBoardPresentation();return;}const cards=[...$(".screen.active .timeline-wrap").querySelectorAll(".step")];const i=n===1?2:n===2?3:2;if(cards[i]){focusSteps=cards;focusReturn=cards[i];selectPhase(i,false);showFocus(i);} }
  function renderJourney(){const available=unlocked(),done=new Set([...completedMissions()].filter(n=>available.has(n)));const current=[1,2,3,4,5,6].find(n=>available.has(n)&&!done.has(n));const motifs=["mission1-role-cards.png","mission2-journey-solution.webp","mission3-feast.png",SITE_DATA.missions[4].journeyImage,SITE_DATA.missions[5].journeyImage,SITE_DATA.missions[6].journeyImage];const titles=missionTitles;
    for(const track of document.querySelectorAll(".journey-track")){track.replaceChildren();for(let n=1;n<=6;n++){const completed=done.has(n),unavailable=!available.has(n),b=document.createElement("button");b.type="button";b.className="journey-item"+(completed?" journey-done":n===current?" journey-current":"");const img=document.createElement("img");img.src=completed&&motifs[n-1]?motifs[n-1]:"mission-mystery.webp";img.alt=completed&&motifs[n-1]?titles[n-1]:"";const label=document.createElement("span");label.textContent=unavailable?"MISSION "+n:titles[n-1];b.append(img,label);b.disabled=unavailable||!completed;if(completed){const tick=document.createElement("span");tick.className="journey-check";tick.textContent="✓";tick.setAttribute("aria-hidden","true");b.append(tick);}b.setAttribute("aria-label",`Mission ${n} · ${completed?"completed – open task":n===current?"current – find the mission in Whoville":"secret – find the clue"}`);b.addEventListener("click",()=>openCompletedTask(n));track.append(b);}
      const escape=document.createElement("button");escape.type="button";escape.className="journey-item journey-finale";escape.innerHTML='<div class="journey-video-icon"><img src="home-lock.png" alt=""><span class="journey-play" aria-hidden="true">▶</span></div><span>ESCAPE ROOM</span>';escape.setAttribute("aria-label","Escape Room – watch explanation video");escape.onclick=openJourneyVideo;track.append(escape);}
    const mini=$("#miniJourney");mini.replaceChildren();for(let n=1;n<=6;n++){const chip=document.createElement("span");chip.className="progress-chip "+(done.has(n)?"progress-done":n===current?"progress-current":"progress-secret");chip.textContent=available.has(n)?titles[n-1]:String(n);if(done.has(n)){const tick=document.createElement("small");tick.textContent="✓";chip.append(tick);}mini.append(chip);}const goal=document.createElement("span");goal.className="progress-finale";goal.textContent="🔒";mini.append(goal);mini.setAttribute("aria-label",`Our Christmas Journey: ${done.size} of 6 missions completed. Open overview.`);
  }

  renderJourney();
  updateBoardNav();
  const resume=Number(new URLSearchParams(location.search).get("resume")); if(resume>=3&&resume<=6&&unlocked().has(resume)){openMission(resume);if(resume===6){finalPart=2;storyAudio.src=SITE_DATA.missions[6].secondAudio;$("#storyImage").src=SITE_DATA.missions[6].secondImage;$("#storyMissionLabel").textContent="MISSION 6 · FINALE · PART 2";}showListening();let remembered=0;try{remembered=Number(sessionStorage.getItem("whovillePhase"+resume))||0}catch{}phaseIndex=new URLSearchParams(location.search).get("phase")==="present"?presentPhase():remembered;showTask();selectPhase(phaseIndex,true);history.replaceState(null,"",location.pathname);}
})();