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
      show("task");
      return;
    }
    $("#goalText").textContent = m.goal;
    $("#needItems").innerHTML = (m.needs || [])
      .map(([i, t]) => `<div>${i} <b>${t}</b></div>`)
      .join("");
    $("#stepsRow").innerHTML = (m.steps || [])
      .map(([a, t], i) => `<div class="step-card step"><span class="num">${i+1}</span><b>${a}</b><p>${t}</p></div>`)
      .join("");
    decorateWorkPlan();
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
    copy.querySelectorAll("button, .num, [id]").forEach(el => { if (el.matches("button,.num")) el.remove(); else el.removeAttribute("id"); });
    copy.querySelector(".step-expand-mark")?.remove();
    $("#workFocusContent").replaceChildren(copy);
    $("#workFocusCount").textContent = `STEP ${index+1} OF ${focusSteps.length}`;
    $("#workFocusPrev").disabled = index === 0;
    $("#workFocusNext").disabled = index === focusSteps.length-1;
    focusModal.classList.remove("hidden");
  }
  function closeFocus() {
    focusModal.classList.add("hidden");
    focusReturn?.focus({preventScroll:true});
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
    const items = stepMaterials[mission]?.[n-1] || [];
    const footer = document.createElement("div"); footer.className = "step-material-footer";
    const icons = document.createElement("div"); icons.className = "step-material-icons";
    items.forEach(([src,label])=>{ const img=document.createElement("img"); img.src=src;img.alt=label;img.title=label;icons.append(img); });
    footer.append(icons);
    const expand=document.createElement("span");expand.className="step-expand-mark";expand.textContent="⤢";expand.setAttribute("aria-hidden","true");footer.append(expand);
    card.append(footer);
  }
  function decorateWorkPlan() {
    document.querySelectorAll(".timeline-wrap .step .num").forEach(num => {
      const n = Number(num.textContent.trim());
      if (!n || n > 10 || num.querySelector("img")) return;
      const img = document.createElement("img");
      img.src = `number-${String(n).padStart(2,"0")}.webp`;
      img.alt = String(n);
      num.replaceChildren(img);
      num.classList.add("christmas-num");
      const card = num.closest(".step");
      addStepMaterials(card,n);
      card.tabIndex = 0;
      card.setAttribute("role","button");
      card.setAttribute("aria-label",`Step ${n}: ${card.querySelector("strong,b")?.textContent || "Work plan"}. Enlarge`);
      const open = () => {
        focusSteps = [...card.closest(".timeline-wrap").querySelectorAll(".step")];
        focusReturn = card;
        showFocus(focusSteps.indexOf(card));
        $("#workFocusClose").focus();
      };
      card.addEventListener("click", e => { if (!e.target.closest("button,a")) open(); });
      card.addEventListener("keydown", e => { if (e.target === card && (e.key === "Enter" || e.key === " ")) {e.preventDefault();open();} });
    });
  }
  $("#workFocusClose").addEventListener("click",closeFocus);
  $("#workFocusPrev").addEventListener("click",()=>showFocus(focusIndex-1));
  $("#workFocusNext").addEventListener("click",()=>showFocus(focusIndex+1));
  focusModal.addEventListener("click", e=>{if(e.target===focusModal) closeFocus();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!focusModal.classList.contains("hidden")) closeFocus();});
  decorateWorkPlan();

  renderWords("decorations", "#wordGrid");
})();