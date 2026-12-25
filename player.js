// PlayVault Interactive Cloud Stream Player & Playable Canvas Mini-Games

const CloudPlayer = (() => {
  const overlay = document.getElementById('streamOverlay');
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const boot = document.getElementById('streamBoot');
  const bootBar = document.getElementById('bootBar');
  const bootTitle = document.getElementById('bootStageTitle');
  const bootSub = document.getElementById('bootStageSub');
  const promptEl = document.getElementById('streamPrompt');
  const promptTitle = document.getElementById('promptGameTitle');
  const promptInstructions = document.getElementById('promptInstructions');
  const promptBadge = document.getElementById('promptModeBadge');
  const hud = document.getElementById('streamHud');
  const hudPing = document.getElementById('hudPing');
  const hudFps = document.getElementById('hudFps');
  const hudBitrate = document.getElementById('hudBitrate');
  const hudScore = document.getElementById('hudScore');
  const timerBadge = document.getElementById('streamTimerBadge');
  const streamTitle = document.getElementById('streamTitle');
  const streamQualityBadge = document.getElementById('streamQualityBadge');
  const streamQualitySelect = document.getElementById('streamQualitySelect');
  const controlsHelp = document.getElementById('streamControlsHelp');
  const controlsHelpList = document.getElementById('controlsHelpList');

  let activeGame = null;
  let activeRentalId = null;
  let rafId = null;
  let bootTimers = [];
  let telemetryTimer = null;
  let muted = false;
  let hudVisible = true;
  let sessionStartMs = 0;
  let running = false;
  let score = 0;
  let onExitCallback = null;
  let onScreenshotCallback = null;
  let onExtendCallback = null;
  let onScoreCallback = null;
  let getRentalRemainingFn = null;
  let isDemoMode = false;
  let demoEndMs = 0;

  // Input state
  const keys = {};
  let pointer = { x: 480, y: 270 };

  // Lightweight Web Audio synth for crisp retro-arcade SFX
  let audioCtx = null;
  function playTone(freq, dur = 0.08, type = 'triangle', vol = 0.06) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  // Mini-game configs per genre
  const MODE_META = {
    racer: {
      badge: 'Playable Stream · Highway Rush',
      desc: 'Steer left/right with Arrow Keys or A/D (or drag mouse) to dodge oncoming traffic and grab nitro orbs!',
      controls: [
        '← / → or A / D — Steer lane',
        'Mouse Move — Follow cursor lane',
        'Collect Emerald Orbs — +150 pts',
        'Avoid Red Vehicles — Keeps streak alive'
      ]
    },
    shooter: {
      badge: 'Playable Stream · Precision Range',
      desc: 'Move your crosshair with the mouse and click to lock targets before they vanish. Chain hits for higher multipliers!',
      controls: [
        'Mouse Move — Aim crosshair',
        'Left Click — Fire plasma shot',
        'Small Targets — Higher points',
        'Miss penalty resets streak multiplier'
      ]
    },
    arena: {
      badge: 'Playable Stream · Relic Survivor',
      desc: 'Move your champion with WASD / Arrow Keys, gather glowing relics, and evade crimson sentinel drones!',
      controls: [
        'WASD / Arrow Keys — Move hero',
        'Spacebar — Quick energy dash',
        'Golden Relics — +100 pts',
        'Sentinels speed up as score rises'
      ]
    }
  };

  function handleKeyDown(e) {
    keys[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && !overlay.hidden) {
      e.preventDefault();
    }
  }
  function handleKeyUp(e) { keys[e.code] = false; }

  function handlePointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    pointer.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  }

  let shooterState = null;
  function handleCanvasClick(e) {
    if (!running || !activeGame || activeGame.miniGame !== 'shooter' || !shooterState) return;
    handlePointerMove(e);
    let hit = false;
    for (let i = shooterState.targets.length - 1; i >= 0; i--) {
      const t = shooterState.targets[i];
      const dist = Math.hypot(pointer.x - t.x, pointer.y - t.y);
      if (dist <= t.r + 6) {
        shooterState.targets.splice(i, 1);
        shooterState.streak += 1;
        const pts = Math.round((50 + (40 - t.r) * 4) * Math.min(4, 1 + (shooterState.streak - 1) * 0.5));
        score += pts;
        shooterState.bursts.push({ x: t.x, y: t.y, life: 1, text: `+${pts}`, color: activeGame.accent });
        playTone(620 + shooterState.streak * 45, 0.09, 'sine', 0.07);
        hit = true;
        break;
      }
    }
    if (!hit) {
      shooterState.streak = 0;
      shooterState.bursts.push({ x: pointer.x, y: pointer.y, life: 0.7, text: 'MISS', color: '#f87171' });
      playTone(170, 0.08, 'sawtooth', 0.04);
    }
  }

  // ============== GAME 1: HIGHWAY RUSH (RACER) ==============
  function startRacer() {
    const laneCount = 4;
    const roadX = 220;
    const roadW = 520;
    const laneW = roadW / laneCount;
    const accent = activeGame.accent || '#22e59b';

    const state = {
      px: canvas.width / 2,
      py: 435,
      speed: 5.5,
      roadOffset: 0,
      enemies: [],
      orbs: [],
      particles: [],
      lives: 3,
      spawnTimer: 0,
      orbTimer: 0,
      invuln: 0
    };

    function loop() {
      if (!running) return;
      rafId = requestAnimationFrame(loop);

      // Background desert / night neon skyline
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, '#070c18');
      bg.addColorStop(1, '#121a2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Side neon strips
      state.roadOffset = (state.roadOffset + state.speed * 1.8) % 60;
      ctx.fillStyle = '#0f1623';
      ctx.fillRect(roadX, 0, roadW, canvas.height);
      ctx.fillStyle = accent;
      ctx.fillRect(roadX - 6, 0, 6, canvas.height);
      ctx.fillRect(roadX + roadW, 0, 6, canvas.height);

      // Dashed lanes
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let l = 1; l < laneCount; l++) {
        const lx = roadX + l * laneW - 3;
        for (let y = -60 + state.roadOffset; y < canvas.height; y += 60) {
          ctx.fillRect(lx, y, 6, 30);
        }
      }

      // Player steering
      const moveSpeed = 7.2;
      if (keys['ArrowLeft'] || keys['KeyA']) state.px -= moveSpeed;
      else if (keys['ArrowRight'] || keys['KeyD']) state.px += moveSpeed;
      else {
        // Gentle cursor assist if cursor inside road
        if (pointer.x > roadX && pointer.x < roadX + roadW) {
          state.px += (pointer.x - state.px) * 0.08;
        }
      }
      state.px = Math.max(roadX + 32, Math.min(roadX + roadW - 32, state.px));

      // Difficulty ramp
      state.speed = 5.5 + Math.min(6, score / 1500);
      score += 1;
      hudScore.textContent = score.toLocaleString();

      // Spawn cars
      state.spawnTimer++;
      if (state.spawnTimer > Math.max(22, 52 - state.speed * 3)) {
        state.spawnTimer = 0;
        const lane = Math.floor(Math.random() * laneCount);
        state.enemies.push({
          x: roadX + lane * laneW + laneW / 2,
          y: -80,
          w: 44,
          h: 74,
          spd: state.speed * (0.65 + Math.random() * 0.45)
        });
      }

      // Spawn nitro orbs
      state.orbTimer++;
      if (state.orbTimer > 78) {
        state.orbTimer = 0;
        const lane = Math.floor(Math.random() * laneCount);
        state.orbs.push({
          x: roadX + lane * laneW + laneW / 2,
          y: -24,
          r: 14
        });
      }

      // Orbs update & draw
      for (let i = state.orbs.length - 1; i >= 0; i--) {
        const o = state.orbs[i];
        o.y += state.speed;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fillStyle = '#22e59b';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.stroke();

        if (Math.hypot(o.x - state.px, o.y - state.py) < 42) {
          score += 150;
          playTone(760, 0.09, 'sine', 0.07);
          state.orbs.splice(i, 1);
          continue;
        }
        if (o.y > canvas.height + 30) state.orbs.splice(i, 1);
      }

      // Enemy cars update & draw
      for (let i = state.enemies.length - 1; i >= 0; i--) {
        const c = state.enemies[i];
        c.y += c.spd;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.roundRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h, 9);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(c.x - 15, c.y - 20, 30, 18);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(c.x - 16, c.y + c.h / 2 - 5, 10, 4);
        ctx.fillRect(c.x + 6, c.y + c.h / 2 - 5, 10, 4);

        const hit = Math.abs(c.x - state.px) < 38 && Math.abs(c.y - state.py) < 62;
        if (hit && state.invuln <= 0) {
          state.lives -= 1;
          state.invuln = 60;
          playTone(130, 0.2, 'sawtooth', 0.08);
          state.enemies.splice(i, 1);
          if (state.lives <= 0) {
            finishMiniGame('Session Run Complete!', `Final Score: ${score.toLocaleString()} pts`);
            return;
          }
          continue;
        }
        if (c.y > canvas.height + 100) state.enemies.splice(i, 1);
      }

      if (state.invuln > 0) state.invuln--;

      // Player car
      if (state.invuln % 8 < 4) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(state.px - 22, state.py - 38, 44, 76, 10);
        ctx.fill();
        ctx.fillStyle = '#082032';
        ctx.fillRect(state.px - 15, state.py - 18, 30, 22);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(state.px - 16, state.py - 37, 11, 5);
        ctx.fillRect(state.px + 5, state.py - 37, 11, 5);
      }

      // HUD lives + speed
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText(`SHIELD ${'♥'.repeat(state.lives)}${'♡'.repeat(3 - state.lives)}`, 28, canvas.height - 24);
      ctx.fillText(`${Math.round(state.speed * 26)} KM/H`, canvas.width - 140, canvas.height - 24);
    }
    loop();
  }

  // ============== GAME 2: PRECISION RANGE (SHOOTER) ==============
  function startShooter() {
    shooterState = {
      targets: [],
      bursts: [],
      spawnTimer: 0,
      timeLeft: 45,
      streak: 0,
      lastTick: performance.now()
    };

    function loop(now) {
      if (!running) return;
      rafId = requestAnimationFrame(loop);

      const dt = (now - shooterState.lastTick) / 1000;
      shooterState.lastTick = now;
      shooterState.timeLeft = Math.max(0, shooterState.timeLeft - dt);
      if (shooterState.timeLeft <= 0) {
        finishMiniGame('Range Complete!', `Final Score: ${score.toLocaleString()} pts`);
        return;
      }

      // Tactical grid background
      ctx.fillStyle = '#090e19';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(56,189,248,0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 48) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += 48) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }

      shooterState.spawnTimer++;
      if (shooterState.spawnTimer > 32 && shooterState.targets.length < 5) {
        shooterState.spawnTimer = 0;
        const r = 18 + Math.random() * 20;
        shooterState.targets.push({
          x: 80 + Math.random() * (canvas.width - 160),
          y: 90 + Math.random() * (canvas.height - 170),
          r,
          life: 1,
          decay: 0.0045 + Math.random() * 0.003
        });
      }

      for (let i = shooterState.targets.length - 1; i >= 0; i--) {
        const t = shooterState.targets[i];
        t.life -= t.decay;
        if (t.life <= 0) { shooterState.targets.splice(i, 1); continue; }

        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(239,68,68,0.22)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#f43f5e';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047';
        ctx.fill();

        // Shrinking timer arc
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t.life);
        ctx.strokeStyle = activeGame.accent || '#22e59b';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      for (let i = shooterState.bursts.length - 1; i >= 0; i--) {
        const b = shooterState.bursts[i];
        b.y -= 1.2;
        b.life -= 0.03;
        if (b.life <= 0) { shooterState.bursts.splice(i, 1); continue; }
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.color;
        ctx.font = '700 18px "JetBrains Mono", monospace';
        ctx.fillText(b.text, b.x - 16, b.y);
        ctx.globalAlpha = 1;
      }

      // Crosshair
      ctx.strokeStyle = '#22e59b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pointer.x - 22, pointer.y); ctx.lineTo(pointer.x - 8, pointer.y);
      ctx.moveTo(pointer.x + 8, pointer.y); ctx.lineTo(pointer.x + 22, pointer.y);
      ctx.moveTo(pointer.x, pointer.y - 22); ctx.lineTo(pointer.x, pointer.y - 8);
      ctx.moveTo(pointer.x, pointer.y + 8); ctx.lineTo(pointer.x, pointer.y + 22);
      ctx.stroke();

      hudScore.textContent = score.toLocaleString();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText(`TIME ${shooterState.timeLeft.toFixed(1)}s`, 28, canvas.height - 24);
      ctx.fillText(`STREAK x${Math.min(4, 1 + Math.max(0, shooterState.streak - 1) * 0.5).toFixed(1)}`, canvas.width - 150, canvas.height - 24);
    }
    rafId = requestAnimationFrame(loop);
  }

  // ============== GAME 3: RELIC SURVIVOR (ARENA) ==============
  function startArena() {
    const accent = activeGame.accent || '#22e59b';
    const state = {
      px: canvas.width / 2,
      py: canvas.height / 2,
      dashCd: 0,
      lives: 3,
      invuln: 0,
      relics: [],
      drones: [],
      spawnTimer: 0
    };

    function spawnRelic() {
      state.relics.push({
        x: 60 + Math.random() * (canvas.width - 120),
        y: 60 + Math.random() * (canvas.height - 120),
        r: 12,
        pulse: Math.random() * 6
      });
    }
    for (let i = 0; i < 4; i++) spawnRelic();

    function spawnDrone() {
      const edge = Math.floor(Math.random() * 4);
      let x = 0, y = 0;
      if (edge === 0) { x = Math.random() * canvas.width; y = -20; }
      else if (edge === 1) { x = canvas.width + 20; y = Math.random() * canvas.height; }
      else if (edge === 2) { x = Math.random() * canvas.width; y = canvas.height + 20; }
      else { x = -20; y = Math.random() * canvas.height; }
      state.drones.push({ x, y, r: 15, spd: 1.8 + Math.random() * 1.4 });
    }
    spawnDrone();
    spawnDrone();

    function loop() {
      if (!running) return;
      rafId = requestAnimationFrame(loop);

      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle arena ring
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 220, 0, Math.PI * 2);
      ctx.stroke();

      let dx = 0, dy = 0;
      if (keys['ArrowLeft'] || keys['KeyA']) dx -= 1;
      if (keys['ArrowRight'] || keys['KeyD']) dx += 1;
      if (keys['ArrowUp'] || keys['KeyW']) dy -= 1;
      if (keys['ArrowDown'] || keys['KeyS']) dy += 1;
      const mag = Math.hypot(dx, dy) || 1;
      let spd = 4.9;
      if (keys['Space'] && state.dashCd <= 0 && (dx !== 0 || dy !== 0)) {
        spd = 36;
        state.dashCd = 55;
        playTone(500, 0.12, 'triangle', 0.06);
      }
      if (state.dashCd > 0) state.dashCd--;

      state.px = Math.max(24, Math.min(canvas.width - 24, state.px + (dx / mag) * spd));
      state.py = Math.max(24, Math.min(canvas.height - 24, state.py + (dy / mag) * spd));

      // Relics
      for (let i = state.relics.length - 1; i >= 0; i--) {
        const r = state.relics[i];
        r.pulse += 0.08;
        const glow = Math.sin(r.pulse) * 3;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r + glow * 0.4, 0, Math.PI * 2);
        ctx.fill();

        if (Math.hypot(r.x - state.px, r.y - state.py) < 30) {
          score += 100;
          playTone(700, 0.08, 'sine', 0.07);
          state.relics.splice(i, 1);
          spawnRelic();
        }
      }

      // Drones
      state.spawnTimer++;
      if (state.spawnTimer > 220 && state.drones.length < 9) {
        state.spawnTimer = 0;
        spawnDrone();
      }
      for (let i = state.drones.length - 1; i >= 0; i--) {
        const d = state.drones[i];
        const vx = state.px - d.x;
        const vy = state.py - d.y;
        const dist = Math.hypot(vx, vy) || 1;
        const chase = d.spd + Math.min(1.6, score / 2000);
        d.x += (vx / dist) * chase;
        d.y += (vy / dist) * chase;

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(d.x + (vx / dist) * 5, d.y + (vy / dist) * 5, 4, 0, Math.PI * 2);
        ctx.fill();

        if (dist < 30 && state.invuln <= 0) {
          state.lives -= 1;
          state.invuln = 65;
          playTone(140, 0.2, 'sawtooth', 0.08);
          state.drones.splice(i, 1);
          if (state.lives <= 0) {
            finishMiniGame('Arena Run Over!', `Final Score: ${score.toLocaleString()} pts`);
            return;
          }
        }
      }

      if (state.invuln > 0) state.invuln--;

      // Player
      if (state.invuln % 8 < 4) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(state.px, state.py, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }

      hudScore.textContent = score.toLocaleString();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText(`HP ${'♥'.repeat(state.lives)}${'♡'.repeat(3 - state.lives)}`, 28, canvas.height - 24);
      ctx.fillText(state.dashCd <= 0 ? 'DASH READY [SPACE]' : 'DASH RECHARGING', canvas.width - 210, canvas.height - 24);
    }
    loop();
  }

  function finishMiniGame(heading, msg) {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (onScoreCallback && activeGame && score > 0) {
      onScoreCallback(activeGame.miniGame, activeGame.title, score);
    }
    promptBadge.textContent = 'Run Finished';
    promptTitle.textContent = heading;
    promptInstructions.textContent = `${msg} — Play another round or hit Save & Exit anytime.`;
    document.getElementById('startMiniGameBtn').textContent = '↻ Play Again';
    promptEl.hidden = false;
  }

  function startSession() {
    if (!activeGame) return;
    score = 0;
    hudScore.textContent = '0';
    running = true;
    promptEl.hidden = true;
    if (activeGame.miniGame === 'racer') startRacer();
    else if (activeGame.miniGame === 'shooter') startShooter();
    else startArena();
  }

  function updateTelemetry() {
    if (!activeGame) return;
    const basePing = activeGame.pingMs || 11;
    hudPing.textContent = `${basePing + Math.floor(Math.random() * 4 - 1)}ms`;
    const is120 = streamQualitySelect.value.includes('120');
    hudFps.textContent = is120 ? (118 + Math.floor(Math.random() * 3)) : (59 + Math.floor(Math.random() * 2));
    hudBitrate.textContent = streamQualitySelect.value.includes('4K') ? `${44 + Math.floor(Math.random() * 8)} Mbps` : `${26 + Math.floor(Math.random() * 6)} Mbps`;

    if (isDemoMode) {
      const remSec = Math.max(0, Math.floor((demoEndMs - Date.now()) / 1000));
      const mm = String(Math.floor(remSec / 60)).padStart(2, '0');
      const ss = String(remSec % 60).padStart(2, '0');
      timerBadge.textContent = `DEMO ${mm}:${ss}`;
      if (remSec <= 0) {
        close();
      }
    } else if (getRentalRemainingFn && activeRentalId) {
      timerBadge.textContent = getRentalRemainingFn(activeRentalId);
    }
  }

  function open(game, rentalId, getRemaining, onExit, options = {}) {
    activeGame = game;
    activeRentalId = rentalId;
    getRentalRemainingFn = getRemaining;
    onExitCallback = onExit;
    onScreenshotCallback = options.onScreenshot || null;
    onExtendCallback = options.onExtend || null;
    onScoreCallback = options.onScore || null;
    isDemoMode = !!options.demoMode;
    demoEndMs = isDemoMode ? Date.now() + 5 * 60 * 1000 : 0;
    document.getElementById('streamExtendBtn').hidden = isDemoMode;
    document.getElementById('touchControls').hidden = true;
    document.getElementById('streamTouchBtn').classList.remove('active');
    sessionStartMs = Date.now();
    running = false;
    score = 0;

    streamTitle.textContent = game.title;
    streamQualityBadge.textContent = streamQualitySelect.value;
    if (getRentalRemainingFn) timerBadge.textContent = getRentalRemainingFn(rentalId);

    const meta = MODE_META[game.miniGame] || MODE_META.arena;
    promptBadge.textContent = meta.badge;
    promptTitle.textContent = `${game.title} — Stream Live`;
    promptInstructions.textContent = meta.desc;
    document.getElementById('startMiniGameBtn').textContent = '▶ Start Session';
    controlsHelpList.innerHTML = meta.controls.map(c => `<li>• ${c}</li>`).join('');

    boot.hidden = false;
    promptEl.hidden = true;
    controlsHelp.hidden = true;
    hud.hidden = true;
    bootBar.style.width = '12%';
    bootTitle.textContent = 'Allocating RTX 4090 Cloud Node...';
    bootSub.textContent = `Edge Node: EU/US-04 · Latency ${game.pingMs}ms`;
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';

    // Reset canvas preview
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    bootTimers.forEach(clearTimeout);
    bootTimers = [
      setTimeout(() => {
        bootBar.style.width = '58%';
        bootTitle.textContent = `Syncing ${game.title} Cloud Saves...`;
        bootSub.textContent = 'Mounting NVMe game image (0 GB local download)';
      }, 650),
      setTimeout(() => {
        bootBar.style.width = '100%';
        bootTitle.textContent = 'Stream Ready!';
        bootSub.textContent = `${streamQualitySelect.value} · Encrypted WebRTC link active`;
      }, 1250),
      setTimeout(() => {
        boot.hidden = true;
        hud.hidden = !hudVisible;
        promptEl.hidden = false;
      }, 1600)
    ];

    clearInterval(telemetryTimer);
    telemetryTimer = setInterval(updateTelemetry, 1000);
    updateTelemetry();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
  }

  function close() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (onScoreCallback && activeGame && score > 0) {
      onScoreCallback(activeGame.miniGame, activeGame.title, score);
    }
    bootTimers.forEach(clearTimeout);
    clearInterval(telemetryTimer);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    overlay.hidden = true;
    document.body.style.overflow = '';
    const elapsedSec = Math.max(1, (Date.now() - sessionStartMs) / 1000);
    if (onExitCallback) onExitCallback(elapsedSec / 60, elapsedSec);
  }

  // Bind player controls
  document.getElementById('streamSimDropBtn').addEventListener('click', () => {
    const banner = document.getElementById('offlineBanner');
    if (banner) banner.hidden = false;
    if (onExitCallback) onExitCallback(0.1, 1);
    playTone(220, 0.14, 'sawtooth', 0.05);
    if (banner) {
      setTimeout(() => { banner.hidden = true; }, 4000);
    }
  });
  document.getElementById('streamExtendBtn').addEventListener('click', () => {
    if (onExtendCallback && activeRentalId) onExtendCallback(activeRentalId);
  });
  document.getElementById('streamShotBtn').addEventListener('click', () => {
    if (!activeGame) return;
    const flash = document.getElementById('streamFlash');
    flash.hidden = false;
    setTimeout(() => { flash.hidden = true; }, 120);
    playTone(900, 0.06, 'sine', 0.05);
    try {
      const dataUrl = canvas.toDataURL('image/png');
      if (onScreenshotCallback) onScreenshotCallback(activeGame.title, dataUrl);
    } catch (_) {}
  });
  document.getElementById('streamTouchBtn').addEventListener('click', (e) => {
    const pad = document.getElementById('touchControls');
    pad.hidden = !pad.hidden;
    e.currentTarget.classList.toggle('active', !pad.hidden);
  });
  document.querySelectorAll('[data-tkey]').forEach(btn => {
    const code = btn.dataset.tkey;
    const down = (e) => { e.preventDefault(); keys[code] = true; };
    const up = (e) => { e.preventDefault(); keys[code] = false; };
    btn.addEventListener('mousedown', down);
    btn.addEventListener('mouseup', up);
    btn.addEventListener('mouseleave', up);
    btn.addEventListener('touchstart', down, { passive: false });
    btn.addEventListener('touchend', up, { passive: false });
  });
  document.getElementById('startMiniGameBtn').addEventListener('click', startSession);
  document.getElementById('exitStreamBtn').addEventListener('click', close);
  document.getElementById('streamHudToggle').addEventListener('click', (e) => {
    hudVisible = !hudVisible;
    hud.hidden = !hudVisible || !boot.hidden;
    e.currentTarget.classList.toggle('active', hudVisible);
  });
  document.getElementById('streamMuteBtn').addEventListener('click', (e) => {
    muted = !muted;
    e.currentTarget.textContent = muted ? '🔇' : '🔊';
  });
  document.getElementById('streamHelpBtn').addEventListener('click', () => {
    controlsHelp.hidden = !controlsHelp.hidden;
  });
  document.getElementById('closeControlsHelp').addEventListener('click', () => {
    controlsHelp.hidden = true;
  });
  document.getElementById('streamFullscreenBtn').addEventListener('click', () => {
    const stage = document.getElementById('streamOverlay');
    if (!document.fullscreenElement) stage.requestFullscreen().catch(() => {});
    else document.exitFullscreen().catch(() => {});
  });
  streamQualitySelect.addEventListener('change', () => {
    streamQualityBadge.textContent = streamQualitySelect.value;
    updateTelemetry();
  });
  canvas.addEventListener('mousemove', handlePointerMove);
  canvas.addEventListener('click', handleCanvasClick);

  return { open, close };
})();
