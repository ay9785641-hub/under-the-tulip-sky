/* Under The Tulip Sky
   Mobile-first interactive single-page experience
   index.html + styles.css + this script.js
*/

(() => {
  // Basic state
  const app = document.getElementById('app');
  const pagesWrap = document.getElementById('pages');
  const pages = Array.from(document.querySelectorAll('.page'));
  let current = 0; // index in pages array (0-based)
  let isAnimating = false;

  // Canvas layers
  const bgCanvas = document.getElementById('bgCanvas');
  const confettiCanvas = document.getElementById('confettiCanvas');
  const ctx = bgCanvas.getContext('2d');
  const confettiCtx = confettiCanvas.getContext('2d');

  // Audio via WebAudio ambient (soft piano/lofi-like pad)
  let audioOn = false;
  let audioCtx = null;
  let masterGain = null;
  let lfo = null;
  let ambientLooper = null;

  // DOM elements
  const loader = document.getElementById('loader');
  const skipIntro = document.getElementById('skipIntro');
  const musicToggle = document.getElementById('musicToggle');
  const audioUpload = document.getElementById('audioUpload');

  // Page-specific elements
  const typing1 = document.getElementById('typing1');
  const photoUpload = document.getElementById('photoUpload');
  const userPhoto = document.getElementById('userPhoto');
  const openGift = document.getElementById('openGift');
  const confettiCanvasEl = confettiCanvas;
  const heartBtn = document.getElementById('heartBtn');
  const letter = document.getElementById('letter');
  const closeLetter = document.getElementById('closeLetter');
  const tulipGrid = document.getElementById('tulipGrid');
  const gameMsg = document.getElementById('gameMessage');
  const gameNext = document.getElementById('gameNext');
  const puzzleBoard = document.getElementById('puzzleBoard');
  const movesLabel = document.getElementById('moves');
  const puzzleReset = document.getElementById('puzzleReset');
  const passwordWrap = document.querySelector('#passwordWrap');
  const passwordInput = document.getElementById('passwordInput');
  const unlockBtn = document.getElementById('unlockBtn');
  const pwMsg = document.getElementById('pwMsg');
  const readAgain = document.getElementById('readAgain');

  // Loader intro: animate then open first page
  function showApp() {
    loader.classList.remove('active');
    setTimeout(() => loader.style.display = 'none', 800);
    app.setAttribute('aria-hidden', 'false');
    goTo(0, true);
    startBackground();
  }

  skipIntro.addEventListener('click', showApp);

  // Typing effect for Page1
  const p1text = "I don't know aapka mood kyu off off sa he, but I hope sab acha hi ho. And you know what, aap ese ache nhi lagte so please thoda sa smile karo. Maine thodi si koshish ki he ki aap smile karo... Hena.";
  function typeText(el, text, speed = 25) {
    el.innerHTML = '';
    let i = 0;
    const t = setInterval(() => {
      el.innerHTML += text[i] === ' ' ? '&nbsp;' : text[i];
      i++;
      if (i >= text.length) clearInterval(t);
    }, speed);
  }

  // Navigation helpers
  function goTo(index, instant = false) {
    if (isAnimating) return;
    if (index < 0) index = 0;
    if (index >= pages.length) index = pages.length - 1;
    const prev = current;
    current = index;

    pages.forEach((p, i) => {
      p.classList.remove('active','left');
      if (i === current) p.classList.add('active');
      else if (i < current) p.classList.add('left');
    });

    // special setup per page
    if (pages[current].dataset.index === "1") {
      // type into typing1
      typing1.innerHTML = '';
      setTimeout(()=> typeText(typing1, p1text, 18), 350);
    }
    if (pages[current].dataset.index === "2") {
      // auto-fit photo if uploaded
      if (!userPhoto.src) {
        // show placeholder gradient photo
        userPhoto.src = generatePlaceholderDataURL();
      }
    }
    if (pages[current].dataset.index === "6") {
      setupTulipGame();
    }
    if (pages[current].dataset.index === "8") {
      initPuzzle();
    }
    if (pages[current].dataset.index === "12") {
      // final reveal animate
      revealFinal();
    }
  }

  // Continue buttons & swipe
  document.addEventListener('click', (e)=>{
    const nxt = e.target.closest('[data-next]');
    if (nxt) {
      goTo(current + 1);
    }
  });

  // Swipe detection (left/right)
  let touchStartX = 0, touchStartY = 0, touchActive=false;
  pagesWrap.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    touchActive = true;
  }, {passive:true});
  pagesWrap.addEventListener('touchmove', (e) => {
    // optional: visual drag (not implemented to keep smooth)
  }, {passive:true});
  pagesWrap.addEventListener('touchend', (e) => {
    if (!touchActive) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) { goTo(current + 1); } // swipe left
      else { if (current>0) goTo(current - 1); }
    }
    touchActive = false;
  });

  // Keyboard left/right
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') goTo(current - 1);
    if (e.key === 'ArrowRight' || e.key === 'Enter') goTo(current + 1);
  });

  /* =====================
     BACKGROUND: stars, twinkles, petals, shooting stars
     ===================== */
  function startBackground() {
    resizeCanvases();
    initStars();
    animate();
  }

  function resizeCanvases() {
    [bgCanvas, confettiCanvas].forEach(c => {
      c.width = window.innerWidth * devicePixelRatio;
      c.height = window.innerHeight * devicePixelRatio;
      c.style.width = window.innerWidth + 'px';
      c.style.height = window.innerHeight + 'px';
      c.getContext('2d').scale(devicePixelRatio, devicePixelRatio);
    });
  }

  window.addEventListener('resize', () => {
    resizeCanvases();
  });

  // Stars
  let stars = [];
  const STAR_COUNT = 120;
  function initStars() {
    stars = [];
    for (let i=0;i<STAR_COUNT;i++){
      stars.push({
        x: Math.random()*innerWidth,
        y: Math.random()*innerHeight,
        r: Math.random()*1.6 + 0.3,
        alpha: Math.random()*0.8 + 0.2,
        twinkle: Math.random()*0.02 + 0.005,
        phase: Math.random()*Math.PI*2
      });
    }
  }

  // Petals
  let petals = [];
  function initPetals() {
    petals = [];
    for (let i=0;i<12;i++){
      petals.push({
        x: Math.random()*innerWidth,
        y: -Math.random()*innerHeight,
        r: Math.random()*6 + 6,
        vx: (Math.random()-0.5)*0.4,
        vy: Math.random()*0.6 + 0.4,
        rot: Math.random()*360,
        rotSpeed: (Math.random()-0.5)*1.2,
        color: `rgba(255,${120+Math.floor(Math.random()*100)},${150+Math.floor(Math.random()*80)},${0.9})`
      });
    }
  }

  initPetals();

  // Shooting stars
  let shootingStars = [];
  function spawnShootingStar() {
    shootingStars.push({
      x: Math.random()*innerWidth,
      y: Math.random()*innerHeight*0.45,
      vx: - (Math.random()*6 + 8),
      vy: Math.random()*2 - 1,
      life: 0,
      maxLife: Math.random()*40 + 60,
      len: Math.random()*60 + 60
    });
  }

  // Confetti (for gift)
  let confettiPieces = [];

  function animate() {
    ctx.clearRect(0,0,innerWidth, innerHeight);
    // draw gradient moonlight
    const g = ctx.createLinearGradient(0,0,0,innerHeight);
    g.addColorStop(0, "rgba(10,8,18,0.6)");
    g.addColorStop(1, "rgba(4,6,12,0.65)");
    ctx.fillStyle = g;
    ctx.fillRect(0,0,innerWidth,innerHeight);

    // draw stars
    for (let s of stars){
      s.phase += s.twinkle;
      const a = s.alpha + Math.sin(s.phase)*0.2;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
      ctx.fill();
    }

    // occasionally spawn shooting star
    if (Math.random() < 0.006) spawnShootingStar();

    // draw shooting stars
    for (let i = shootingStars.length-1; i>=0; i--){
      const ss = shootingStars[i];
      ss.x += ss.vx;
      ss.y += ss.vy;
      ss.life++;
      const grad = ctx.createLinearGradient(ss.x, ss.y, ss.x - ss.len, ss.y - ss.len*0.2);
      grad.addColorStop(0, "rgba(255,255,255,0.95)");
      grad.addColorStop(1, "rgba(255,255,255,0.0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ss.x, ss.y);
      ctx.lineTo(ss.x - ss.len, ss.y - ss.len*0.2);
      ctx.stroke();

      if (ss.life > ss.maxLife || ss.x < -100 || ss.y > innerHeight + 200) shootingStars.splice(i,1);
    }

    // draw petals
    for (let p of petals){
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.rotSpeed;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * Math.PI/180);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0,0,p.r*1.3,p.r,0,0,Math.PI*2);
      ctx.fill();
      ctx.restore();

      if (p.y > innerHeight + 40) {
        p.y = -20;
        p.x = Math.random()*innerWidth;
      }
    }

    // confetti layer (separate canvas)
    confettiCtx.clearRect(0,0,innerWidth, innerHeight);
    for (let i = confettiPieces.length - 1; i >= 0; i--){
      const c = confettiPieces[i];
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 0.06; // gravity
      c.spin += c.spinSpeed;
      confettiCtx.save();
      confettiCtx.translate(c.x, c.y);
      confettiCtx.rotate(c.spin);
      confettiCtx.fillStyle = c.color;
      confettiCtx.fillRect(-c.w/2, -c.h/2, c.w, c.h);
      confettiCtx.restore();
      if (c.y > innerHeight + 40) confettiPieces.splice(i,1);
    }

    requestAnimationFrame(animate);
  }

  function burstConfetti(x=innerWidth/2, y=innerHeight/2, count=40) {
    for (let i=0;i<count;i++){
      confettiPieces.push({
        x: x + (Math.random()-0.5)*60,
        y: y + (Math.random()-0.5)*60,
        vx: (Math.random()-0.5)*6,
        vy: (Math.random()-1.5)*8,
        w: 8+Math.random()*12,
        h: 6+Math.random()*10,
        color: ['#ffb3c1','#ffd1a8','#8ef2c0','#c6b3ff'][Math.floor(Math.random()*4)],
        spin: Math.random()*6,
        spinSpeed: (Math.random()-0.5)*0.4
      });
    }
  }

  /* =====================
     MUSIC: WebAudio ambient pad + optional uploaded audio
     ===================== */
  musicToggle.addEventListener('click', async () => {
    if (!audioOn) {
      await startAudio();
      musicToggle.classList.add('playing');
      audioOn = true;
    } else {
      stopAudio();
      musicToggle.classList.remove('playing');
      audioOn = false;
    }
  });

  audioUpload.addEventListener('change', (e) => {
    // user-provided audio - if provided, we'll stop our generated audio and play the file via <audio>
    const file = e.target.files && e.target.files[0];
    if (file) {
      // stop ambient (if running)
      stopAudio();
      audioOn = false;
      musicToggle.classList.remove('playing');
      // play uploaded file
      const url = URL.createObjectURL(file);
      playUserAudio(url);
    }
  });

  let userAudioEl = null;
  function playUserAudio(src) {
    if (userAudioEl) {
      try { userAudioEl.pause(); } catch(e){}
      userAudioEl.remove();
    }
    userAudioEl = document.createElement('audio');
    userAudioEl.src = src;
    userAudioEl.loop = true;
    userAudioEl.volume = 0.55;
    userAudioEl.play().then(()=> {
      musicToggle.classList.add('playing');
      audioOn = true;
    }).catch(()=>{ /* Autoplay may be blocked until interaction */ });
    document.body.appendChild(userAudioEl);
  }

  async function startAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.18;
      masterGain.connect(audioCtx.destination);
    }

    // create a soft pad by combining 3 detuned oscillators with heavy lowpass + reverb-ish delay
    const oscA = audioCtx.createOscillator();
    const oscB = audioCtx.createOscillator();
    const oscC = audioCtx.createOscillator();
    oscA.type = 'sine'; oscB.type = 'sine'; oscC.type = 'sine';
    oscA.detune.value = -10; oscB.detune.value = 0; oscC.detune.value = 12;

    const gainA = audioCtx.createGain(); gainA.gain.value = 0.25;
    const gainB = audioCtx.createGain(); gainB.gain.value = 0.2;
    const gainC = audioCtx.createGain(); gainC.gain.value = 0.18;

    const lowpass = audioCtx.createBiquadFilter();
    lowpass.type = 'lowpass'; lowpass.frequency.value = 1200;

    // slow LFO for subtle movement
    lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 200;
    lfo.connect(lfoGain);

    // destination chain
    oscA.connect(gainA); oscB.connect(gainB); oscC.connect(gainC);
    gainA.connect(lowpass); gainB.connect(lowpass); gainC.connect(lowpass);
    lowpass.connect(masterGain);

    // connect LFO to frequency of lowpass
    lfoGain.connect(lowpass.frequency);

    // subtle chord loop
    const now = audioCtx.currentTime;
    const scheduleChord = (rootFreq, startTime) => {
      oscA.frequency.value = rootFreq;
      oscB.frequency.value = rootFreq * Math.pow(2,4/12);
      oscC.frequency.value = rootFreq * Math.pow(2,7/12);
    };

    // start oscillators
    oscA.start(); oscB.start(); oscC.start(); lfo.start();

    ambientLooper = {oscA, oscB, oscC, lfo, gainA, gainB, gainC, lowpass};
  }

  function stopAudio() {
    if (userAudioEl) {
      try { userAudioEl.pause(); } catch(e) {}
      musicToggle.classList.remove('playing');
      audioOn = false;
    }
    if (ambientLooper) {
      try {
        ambientLooper.oscA.stop();
        ambientLooper.oscB.stop();
        ambientLooper.oscC.stop();
        ambientLooper.lfo.stop();
      } catch(e){}
      ambientLooper = null;
    }
    if (masterGain) masterGain.gain.value = 0;
  }

  /* =====================
     PHOTO: handle upload for Page 2
     ===================== */
  function generatePlaceholderDataURL() {
    // simple gradient placeholder using canvas
    const c = document.createElement('canvas');
    c.width = 800; c.height = 1200;
    const g = c.getContext('2d').createLinearGradient(0,0,c.width,c.height);
    g.addColorStop(0, '#0f1220');
    g.addColorStop(1, '#3c1b2d');
    const cx = c.getContext('2d');
    cx.fillStyle = g; cx.fillRect(0,0,c.width,c.height);
    cx.fillStyle = 'rgba(255,255,255,0.06)';
    cx.fillRect(0, c.height*0.6, c.width, c.height*0.4);
    cx.fillStyle = 'rgba(255,255,255,0.06)';
    cx.font = 'bold 56px Playfair Display, serif';
    cx.fillStyle = '#fff';
    cx.textAlign = 'center';
    cx.fillText('Your photo here', c.width/2, c.height/2);
    return c.toDataURL('image/jpeg', 0.8);
  }

  photoUpload.addEventListener('change', (e)=>{
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    userPhoto.src = url;
  });

  // Also allow an independent "Upload photo" control near music if needed
  // (We included a file input in the loader music area earlier for user audio too)

  /* =====================
     Gift button & confetti (Page 3 -> 4)
     ===================== */
  openGift.addEventListener('click', () => {
    // animate an opening sequence and move to page 4 with confetti
    burstConfetti(innerWidth/2, innerHeight/2, 80);
    setTimeout(()=> {
      goTo(current + 1);
      // extra burst on page open
      setTimeout(()=> burstConfetti(innerWidth/2, innerHeight/2, 60), 600);
    }, 800);
  });

  /* =====================
     Heart touch & folded letter (Page 5)
     ===================== */
  heartBtn.addEventListener('click', ()=>{
    letter.classList.remove('folded');
    letter.classList.add('open');
    letter.setAttribute('aria-hidden','false');
    // subtle confetti and glow
    burstConfetti(innerWidth/2, innerHeight/3, 30);
  });
  closeLetter.addEventListener('click', ()=>{
    letter.classList.remove('open');
    letter.classList.add('folded');
    letter.setAttribute('aria-hidden','true');
  });

  /* =====================
     Tulip game (Page 6)
     ===================== */
  let correctIndex = null;
  function setupTulipGame() {
    tulipGrid.innerHTML = '';
    gameMsg.textContent = '';
    gameNext.disabled = true;
    // choose random correct position
    correctIndex = Math.floor(Math.random()*9);
    for (let i=0;i<9;i++){
      const t = document.createElement('div');
      t.className = 'tulip';
      t.tabIndex = 0;
      // design: use emoji + small decoration
      t.innerHTML = `<div style="text-align:center">
                      <div style="font-size:26px">🌷</div>
                      <div style="font-size:11px;color:var(--muted);margin-top:6px">Tulip ${i+1}</div>
                     </div>`;
      // highlight one a tiny bit to hint if you want (we keep hidden)
      t.addEventListener('click', ()=> {
        if (i === correctIndex) {
          t.classList.add('glow');
          gameMsg.textContent = 'Yay! I knew you could do it.';
          burstConfetti(t.getBoundingClientRect().left + t.offsetWidth/2, t.getBoundingClientRect().top + t.offsetHeight/2, 40);
          gameNext.disabled = false;
        } else {
          t.classList.add('shake');
          gameMsg.textContent = 'Nope... Try Again 😊';
          setTimeout(()=> t.classList.remove('shake'), 520);
        }
      });
      tulipGrid.appendChild(t);
    }
  }

  /* =====================
     Puzzle (Page 8)
     3x3 sliding puzzle with numbers (satisfying)
     ===================== */
  let puzzle = [];
  let emptyPos = 8;
  let moves = 0;

  function initPuzzle() {
    // create pieces 1..8 and one empty
    puzzle = [...Array(8).keys()].map(i => i+1);
    puzzle.push(null);
    shufflePuzzle();
    renderPuzzle();
    moves = 0;
    movesLabel.textContent = moves;
    passwordWrap.setAttribute('aria-hidden','true');
    pwMsg.textContent = '';
  }

  function shufflePuzzle() {
    // simple Fisher-Yates but ensure solvable
    do {
      for (let i = puzzle.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [puzzle[i], puzzle[j]] = [puzzle[j], puzzle[i]];
      }
    } while (!isSolvable() || isSolved());
  }

  function isSolvable() {
    const arr = puzzle.filter(Boolean);
    let inv = 0;
    for (let i=0;i<arr.length;i++){
      for (let j=i+1;j<arr.length;j++){
        if (arr[i] > arr[j]) inv++;
      }
    }
    // for 3x3, solvable if inversions even
    return inv % 2 === 0;
  }

  function isSolved() {
    for (let i=0;i<8;i++){
      if (puzzle[i] !== i+1) return false;
    }
    return puzzle[8] === null;
  }

  function renderPuzzle() {
    puzzleBoard.innerHTML = '';
    puzzle.forEach((val, idx) => {
      const el = document.createElement('div');
      el.className = 'piece' + (val === null ? ' hidden' : '');
      el.textContent = val === null ? '' : val;
      el.addEventListener('click', ()=> tryMove(idx));
      puzzleBoard.appendChild(el);
    });
  }

  function tryMove(idx) {
    const row = Math.floor(idx/3), col = idx%3;
    const emptyIdx = puzzle.indexOf(null);
    const erow = Math.floor(emptyIdx/3), ecol = emptyIdx%3;
    const dist = Math.abs(row - erow) + Math.abs(col - ecol);
    if (dist === 1) {
      // swap
      [puzzle[idx], puzzle[emptyIdx]] = [puzzle[emptyIdx], puzzle[idx]];
      moves++;
      movesLabel.textContent = moves;
      renderPuzzle();
      if (isSolved()) {
        // reveal password input
        passwordWrap.setAttribute('aria-hidden','false');
        pwMsg.textContent = 'Puzzle solved! Enter the password to proceed.';
      }
    } else {
      // small nudge animation
      const el = puzzleBoard.children[idx];
      el.animate([{transform:'translateX(0)'},{transform:'translateX(-8px)'},{transform:'translateX(0)'}],{duration:300});
    }
  }

  puzzleReset.addEventListener('click', ()=>{
    shufflePuzzle();
    renderPuzzle();
    moves = 0;
    movesLabel.textContent = moves;
    passwordWrap.setAttribute('aria-hidden','true');
    pwMsg.textContent = '';
  });

  unlockBtn.addEventListener('click', ()=>{
    const val = passwordInput.value.trim();
    if (val === '0611') {
      pwMsg.textContent = 'Unlocked!';
      setTimeout(()=> goTo(current + 1), 700);
    } else {
      pwMsg.textContent = "Hmm... not this one 😊";
      passwordInput.classList.add('shake');
      setTimeout(()=> passwordInput.classList.remove('shake'), 500);
    }
  });

  /* =====================
     Final reveal animation
     ===================== */
  function revealFinal() {
    // animate strokes and small starburst connecting to tulip
    const tulip = document.getElementById('finalTulip');
    if (!tulip) return;
    // make small star particles that converge into tulip
    const rect = tulip.getBoundingClientRect();
    const centerX = rect.left + rect.width/2;
    const centerY = rect.top + rect.height/2;
    // burst tiny sparks
    burstConfetti(centerX, centerY, 120);
    // reveal text with delay
    const reveal = document.querySelector('.reveal');
    reveal.style.opacity = 0;
    setTimeout(()=> {
      reveal.style.transition = 'opacity 900ms ease, transform 900ms cubic-bezier(.2,.9,.25,1)';
      reveal.style.opacity = 1;
      reveal.style.transform = 'translateY(0)';
    }, 700);
    // fade music
    if (userAudioEl) {
      const a = userAudioEl;
      const fade = setInterval(()=> {
        if (a.volume > 0.02) a.volume = Math.max(0, a.volume - 0.02);
        else { a.volume = 0; a.pause(); clearInterval(fade); }
      }, 150);
    } else if (masterGain) {
      let g = masterGain.gain.value;
      const fadeI = setInterval(()=> {
        g = Math.max(0, g - 0.02);
        masterGain.gain.value = g;
        if (g <= 0.01) {
          try { audioCtx && audioCtx.suspend(); } catch(e) {}
          clearInterval(fadeI);
        }
      }, 160);
    }
    // final shooting star
    setTimeout(()=> spawnShootingStar(), 900);
  }

  // Read again button goes back to the start with a smooth transition
  readAgain.addEventListener('click', () => {
    // reset to first page and replay typing
    goTo(0);
    // small twinkle effect
    burstConfetti(innerWidth/2, innerHeight/2, 30);
  });

  /* =====================
     Small helpers / initialize app
     ===================== */
  // Move pages into initial positions
  pages.forEach((p,i) => {
    // keep them off-screen initially
    p.style.transform = 'translateX(120%)';
  });

  // On DOM ready show loader for a short moment, then show app
  window.addEventListener('load', ()=> {
    setTimeout(()=> {
      showApp();
    }, 1400);
  });

  // small helper for confetti triggered externally
  window._burstConfetti = burstConfetti;

  // Init puzzle board sized for mobiles
  function initPuzzleBoardSize() {
    const w = Math.min(window.innerWidth*0.9, 320);
    puzzleBoard.style.width = w + 'px';
    puzzleBoard.style.height = w + 'px';
  }
  initPuzzleBoardSize();
  window.addEventListener('resize', initPuzzleBoardSize);

  // small polyfill for requestAnimationFrame on older browsers handled by environment

})();
