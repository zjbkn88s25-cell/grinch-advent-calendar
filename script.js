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
  const listeningQuestions = {1:"Does the Grinch like Christmas?",2:"What are the Whos hanging up?",3:"What do the Whos eat at Christmas?",4:"What do the Whos do together?",5:"What does the Grinch make?",6:"Who is the Grinch’s reindeer?"};
  const categoryTitles = {decorations:"Christmas Decorations",food:"Christmas Food and Drinks",santa:"Santa Claus"};
  let musicOn = false;
  let phaseIndex = 0;
  const phaseChime = new Audio("phase-signal.mp3");
  phaseChime.preload = "auto";
  function playPhaseChime() {
    const message=$("#storySignalStatus");if(message)message.textContent="";const phaseMessage=$("#phaseSoundStatus");if(phaseMessage)phaseMessage.textContent="";
    phaseChime.pause(); phaseChime.currentTime = 0;
    phaseChime.play().catch(() => { const status = $("#phaseSoundStatus"); if(status) status.textContent = "Tap SIGNAL to try again."; const storyStatus=$("#storySignalStatus");if(storyStatus&&$("#screen-story")?.classList.contains("active"))storyStatus.textContent="Tap the bell to start talking."; });
  }
  function quietChime(){phaseChime.pause();phaseChime.currentTime=0;}
  function phaseCards(){return [...document.querySelectorAll("#screen-task #stepsRow .step")];}
  function selectPhase(i,scroll=true){
    const cards=phaseCards();if(!cards.length)return;
    phaseIndex=Math.max(0,Math.min(cards.length-1,i));
    cards.forEach((card,j)=>{card.classList.toggle("current-phase",j===phaseIndex); if(j===phaseIndex)card.setAttribute("aria-current","step");else card.removeAttribute("aria-current");});
    const label=$("#phaseNow");if(label) label.textContent=`${phaseIndex+1} · ${cards[phaseIndex].querySelector("strong")?.textContent||"WORK"}`;
    const prev=$("#phasePrev"),next=$("#phaseNext");if(prev)prev.disabled=phaseIndex===0;if(next){next.disabled=phaseIndex===cards.length-1;next.textContent=cards[phaseIndex+1]?.querySelector("strong")?.textContent==="REFLECTION"?"NEXT · REFLECTION ♫":"NEXT →";}
    try{sessionStorage.setItem("whovillePhase"+currentMission,String(phaseIndex));}catch{}
    if(scroll){const wrap=cards[phaseIndex].closest(".timeline-wrap"),r=cards[phaseIndex].getBoundingClientRect(),w=wrap.getBoundingClientRect();wrap.scrollTo({left:wrap.scrollLeft+r.left-w.left-(w.width-r.width)/2,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
  }
  function setupPhaseControls(){
    let bar=$("#phaseControls"); if(!bar){bar=document.createElement("div");bar.id="phaseControls";bar.className="phase-controls";bar.innerHTML='<div class="phase-current"><span>CURRENT STEP</span><strong id="phaseNow"></strong><small id="phaseSoundStatus" role="status"></small></div><div class="phase-buttons"><button type="button" id="phasePrev">← BACK</button><button type="button" id="phaseSignal">🔔 SIGNAL</button><button type="button" id="phaseNext">NEXT →</button></div>';$("#screen-task .timeline-wrap").before(bar);$("#phasePrev").onclick=()=>selectPhase(phaseIndex-1);$("#phaseSignal").onclick=playPhaseChime;$("#phaseNext").onclick=()=>{const cards=phaseCards();if(phaseIndex>=cards.length-1)return;const next=cards[phaseIndex+1].querySelector("strong")?.textContent;const old=cards[phaseIndex].querySelector("strong")?.textContent;selectPhase(phaseIndex+1);if(next==="REFLECTION"){location.href=`reflection.html?mission=${currentMission}&view=entry&return=1`;}else if(old!=="REFLECTION")playPhaseChime();};}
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
    screens.forEach(s => s.classList.toggle("active", s.id === `screen-${name}`));
    $("#floatingHome")?.classList.toggle("hidden", name === "home");

    stopAudio();
    quietChime();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    window.scrollTo(0,0);
    document.querySelector(".screen.active")?.scrollTo(0,0);
    if (name === "home") {
      if (musicOn) music.play().catch(() => {});
    } else {
      music.pause();
    }
  }

  function openMission(n) {
    currentMission = n;
    phaseIndex = 0;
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
      set.add(pendingUnlock);
      saveUnlocked(set);
      $("#codeModal").classList.add("hidden");
      const n = pendingUnlock;
      pendingUnlock = null;

      // Cliffhanger logic: reveal next mission image, but do NOT autoplay audio.
      openMission(n);
    } else {
      $("#codeError").textContent = "Wrong code. Try again!";
    }
  }

  function renderWords(cat, target) {
    const grid = $(target);
    grid.innerHTML = "";
    const words = [...(SITE_DATA.vocabulary[cat] || [])];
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
      grid.appendChild(b);
    });
  }

  function showWordsForMission() {
    const m = SITE_DATA.missions[currentMission];
    $("#missionWordsTitle").textContent = categoryTitles[m.wordCategory] || m.name;
    renderWords(m.wordCategory, "#missionWordGrid");
    show("mission-words");
  }

  function showTask() {
    const m = SITE_DATA.missions[currentMission];
    $("#screen-task").classList.toggle("decorate-task", currentMission === 2);
    $("#taskNextPanel").classList.toggle("hidden", currentMission !== 2);
    if (currentMission === 2) {
      $("#goalText").innerHTML = '<span class="decorate-title">LET’S DECORATE WHOVILLE!</span><span class="decorate-label">YOUR GOAL</span>I can read my clues and work with my team.';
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
    $("#goalText").textContent = m.goal;
    $("#needItems").innerHTML = (m.needs || [])
      .filter(([i,t]) => !/^your team$/i.test(String(t).trim())).map(([i, t]) => `<div>${i} <b>${t}</b></div>`)
      .join("");
    const originals = Object.fromEntries(m.steps || []);
    const plan = currentMission === 6 ? [
      ["TEAM WORK","PLAN","Decide who takes which task.","ui-teamwork.png","ui-think.png"],
      ["TEAM WORK","LOOK & THINK",[originals.LOOK,originals.THINK].filter(Boolean).join(" "),"ui-teamwork.png","ui-think.png"],
      ["TEAM WORK","SOLVE & CHECK",[originals.SOLVE,originals.CHECK].filter(Boolean).join(" "),"ui-teamwork.png","ui-check.png"]
    ] : [
      ["TEAM WORK","PLAN","Decide who takes which task.","ui-teamwork.png","ui-think.png"],
      ["INDIVIDUAL WORK","READ & THINK",[originals.READ,originals.THINK||"Think about what you have to do."].filter(Boolean).join(" "),"ui-individual-work-girl.png","ui-read.png"],
      ["TEAM WORK","SHARE & WORK TOGETHER",[originals.SHARE,originals.DO||"Work together.",originals.CHECK].filter(Boolean).join(" "),"ui-teamwork.png","ui-share.png"]
    ];
    plan.push(["TEAM WORK","REFLECTION","Reflect on your teamwork. ICH – DU – WIR.","ui-teamwork.png","ui-reflect.png","entry"],["CLASS WORK","PRESENT","Present your results. Share your team reflection.","ui-class-work.png","ui-read.png","present"]);
    $("#stepsRow").innerHTML=plan.map(([social,action,text,picture,icon,mode],i)=>`<div class="step-card step"><span class="num">${i+1}</span><div class="step-icons"><img src="${picture}" alt=""><img src="${icon}" alt=""></div><b>${social}</b><strong>${action}</strong><p>${text}</p>${mode==="entry"?'<button type="button" class="garden-link primary" data-garden="entry">TOGETHER WE GROW!</button>':mode==="present"?'<button type="button" class="garden-link primary" data-garden="present">WHOVILLE PRESENTS</button><button type="button" class="garden-link primary garden-results" data-garden="results">OUR GROWING JOURNEY</button>':''}</div>`).join("");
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
    musicOn = !musicOn;
    $("#musicToggle").textContent = musicOn ? "♫ MUSIC ON" : "♫ MUSIC OFF";
    if (musicOn && $("#screen-home").classList.contains("active")) {
      music.play().catch(() => {});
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
  // When the story ends, signal the listening-to-speaking transition. Manual button remains available on Safari.
  storyAudio?.addEventListener("ended",()=>{if($("#screen-story")?.classList.contains("active")&&storyPhase==="listen")playPhaseChime();});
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
    const copy = card.cloneNode(true);
    copy.removeAttribute("tabindex"); copy.removeAttribute("role"); copy.removeAttribute("aria-label");
    copy.querySelectorAll("button:not(.step-material-button):not(.garden-link), .num, [id]").forEach(el => { if (el.matches("button:not(.step-material-button):not(.garden-link),.num")) el.remove(); else el.removeAttribute("id"); });
    copy.querySelector(".step-expand-mark")?.remove();
    $("#workFocusContent").replaceChildren(copy);
    $("#workFocusCount").textContent = `STEP ${index+1} OF ${focusSteps.length}`;
    $("#workFocusPrev").disabled = index === 0;
    $("#workFocusNext").disabled = index === focusSteps.length-1;
    focusModal.classList.remove("hidden");
  }
  function closeFocus() {
    focusModal.classList.add("hidden");
    focusReturn?.querySelector(".step-expand-mark")?.focus({preventScroll:true});
  }
  const trackerMaterials = [["team-role-tracker-4.jpg","Role Tracker · 4"],["team-role-tracker-5.jpg","Role Tracker · 5"]];
  const roleCard = ["mission1-role-cards.png","Role Cards"];
  const board4 = ["mission1-team-board.png","Team Board · 4"], board5 = ["mission1-team-board-5.png","Team Board · 5"];
  const moderation = ["mission1-moderation.png","Moderation Card"];
  const scissors = ["cut.png","Scissors"], glue = ["ui-glue-stick.png","Glue Stick"];
  const mapCard = ["mission2-map.jpg","Whoville Map"], clues = ["mission2-clues.jpg","Clue Cards"];
  const picture1 = ["mission2-pictures-1.jpg","Picture Sheet 1"], picture2 = ["mission2-pictures-2.jpg","Picture Sheet 2"];
  const finalCard = ["mission2-final-code.jpg","Final Code Card"];
  const stepMaterials = {
    1: [[roleCard],[roleCard],[roleCard,board4,board5,scissors,glue],[],[moderation]],
    2: [[roleCard,...trackerMaterials],[clues],[clues],[mapCard,picture1,picture2,scissors,glue],[finalCard,mapCard],[moderation],[mapCard,clues],[moderation]]
  };
  function addStepMaterials(card,n) {
    const mission = card.closest("#screen-mission1") ? 1 : currentMission;
    const items = stepMaterials[mission]?.[n-1] || (mission>=3 ? (n===1?[roleCard,...trackerMaterials]:n===4?[moderation]:[]) : []);
    const footer = document.createElement("div"); footer.className = "step-material-footer";
    const icons = document.createElement("div"); icons.className = "step-material-icons";
    items.forEach(([src,label])=>{
      const button=document.createElement("button"); button.type="button"; button.className="step-material-button";
      button.dataset.src=src; button.dataset.label=label; button.setAttribute("aria-label",`Enlarge ${label}`); button.title=label;
      const img=document.createElement("img"); img.src=src; img.alt=label; button.append(img); icons.append(button);
    });
    footer.append(icons);
    const expand=document.createElement("button");expand.type="button";expand.className="step-expand-mark";expand.textContent="⤢";expand.setAttribute("aria-label","Enlarge work step");footer.append(expand);
    card.append(footer);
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
      card.classList.add("step-interactive");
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
  }
  $("#workFocusClose").addEventListener("click",closeFocus);
  $("#workFocusPrev").addEventListener("click",()=>showFocus(focusIndex-1));
  $("#workFocusNext").addEventListener("click",()=>showFocus(focusIndex+1));
  focusModal.addEventListener("click", e=>{if(e.target===focusModal) closeFocus();});
  // Independent material viewer: stays above the work-step dialog.
  const materialModal=document.createElement("div");
  materialModal.className="modal hidden"; materialModal.id="stepMaterialModal";
  materialModal.setAttribute("role","dialog"); materialModal.setAttribute("aria-modal","true"); materialModal.setAttribute("aria-labelledby","stepMaterialTitle");
  materialModal.innerHTML='<div class="modal-card step-material-view"><button type="button" class="modal-close" aria-label="Close material">×</button><h2 id="stepMaterialTitle"></h2><div class="material-zoom-controls"><button type="button" data-z="-1">−</button><button type="button" data-z="0">100%</button><button type="button" data-z="1">+</button></div><div class="material-scroll"><img alt=""></div><button type="button" class="primary mission-back step-material-back">← BACK TO STEP</button></div>';
  document.body.append(materialModal);
  let materialReturn=null, zoom=1;
  function setZoom(z){zoom=Math.max(1,Math.min(4,z));const img=materialModal.querySelector("img");img.style.width=(zoom*100)+"%";img.style.maxWidth="none";img.style.maxHeight=zoom===1?"60vh":"none";img.style.objectFit="contain";}
  materialModal.addEventListener("click",e=>{const b=e.target.closest("[data-z]");if(b)setZoom(Number(b.dataset.z)===0?1:zoom+Number(b.dataset.z)*.5);});
  function closeStepMaterial(){materialModal.classList.add("hidden"); materialModal.querySelector("img").removeAttribute("src"); materialReturn?.focus({preventScroll:true}); materialReturn=null;}
  document.addEventListener("click", e=>{
    const button=e.target.closest(".step-material-button, .need-card[data-material], .need-card.zoomable[data-image], .role-preview.zoomable[data-image], .help-grid .zoomable[data-image]"); if(!button)return;
    $("#imageModal").classList.add("hidden");
    e.preventDefault(); materialReturn=button;
    materialModal.querySelector("h2").textContent=button.dataset.label || button.textContent.trim() || button.querySelector("img")?.alt || "Material";
    const image=materialModal.querySelector("img"); image.src=button.dataset.src || button.dataset.material || button.dataset.image; image.alt=materialModal.querySelector("h2").textContent; setZoom(1);
    materialModal.classList.remove("hidden"); materialModal.querySelector(".modal-close").focus();
  });
  materialModal.addEventListener("click",e=>{if(e.target===materialModal||e.target.closest(".modal-close,.step-material-back"))closeStepMaterial();});
  document.addEventListener("keydown",e=>{if(e.key!=="Escape")return; if(!materialModal.classList.contains("hidden")){e.preventDefault();closeStepMaterial();}else if(!focusModal.classList.contains("hidden")){e.preventDefault();closeFocus();}});
  decorateWorkPlan();

  document.addEventListener("click", e=>{const b=e.target.closest(".garden-link");if(!b)return;selectPhase(b.dataset.garden==="entry"?3:4,false); if(b.dataset.garden==="present"){location.href=`present.html?mission=${currentMission}`;}else{location.href=`reflection.html?mission=${currentMission}&view=${b.dataset.garden}&return=1`;}});
  $("#teacherResetModal .teacher-reset-actions")?.insertAdjacentHTML("beforeend", '<button type="button" id="gardenAdmin">REFLECTION OVERVIEW</button>');
  $("#gardenAdmin")?.addEventListener("click",()=>location.href="reflection.html?mission=3&view=teacher");
  renderWords("decorations", "#wordGrid");
  const resume=Number(new URLSearchParams(location.search).get("resume")); if(resume>=3&&resume<=6&&unlocked().has(resume)){openMission(resume);if(resume===6){finalPart=2;storyAudio.src=SITE_DATA.missions[6].secondAudio;$("#storyImage").src=SITE_DATA.missions[6].secondImage;$("#storyMissionLabel").textContent="MISSION 6 · FINALE · PART 2";}showListening();let remembered=0;try{remembered=Number(sessionStorage.getItem("whovillePhase"+resume))||0}catch{}phaseIndex=new URLSearchParams(location.search).get("phase")==="present"?4:remembered;showTask();selectPhase(phaseIndex,true);history.replaceState(null,"",location.pathname);}
})();