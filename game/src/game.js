// Gugu Aurora Patrol — flight model, combat, cargo, penguin rescue, storm-gate
// slalom, loop-the-loop + barrel roll, photo passes, thermals/wind, radar,
// ice-runway landing finale, daily-seed endless aurora mode, progression,
// menus, input, and screenshot/test hooks (window.__gugu).
// v3: Canyon Rescue Run (numbered slalom gates IN ORDER, wall near-miss
// bonuses, ledge rescues) + Solstice Night Ferry (rotating lighthouse-beam
// photo passes, lit ferry, ferry-deck landing finale).
'use strict';
(() => {
  const W = 1280, H = 720, HORIZON = H * 0.565;
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const overlay = $('overlay'), hud = $('hud');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const fmt = (n) => Math.round(n).toLocaleString('en-US');

  // ---------- save / progression ----------
  let save = { gold: 0, unlocked: 1, stars: {}, plane: 'cub', owned: ['cub'],
               upgrades: { engine: 0, armor: 0, magnet: 0, winch: 0 }, medals: [], bestEndless: 0,
               contracts: [] }; // Royal Mail stamps earned (hamlet ids), persisted
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = Object.assign(save, JSON.parse(raw)); } catch {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };
  const planeDef = () => PLANES.find((p) => p.id === save.plane) || PLANES[0];

  // Daily seed for endless mode (same sky for every pilot that day).
  function dailySeed() {
    const d = new Date();
    const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    let h = 2166136261;
    for (const c of key) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return { key, seed: h >>> 0 };
  }
  let rngState = 123456789;
  const rng = () => { rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0; return rngState / 4294967296; };
  const rand = (a, b) => a + rng() * (b - a);

  // ---------- state ----------
  const S = {
    mode: 'title', prevMode: 'title', t: 0, dist: 0, mission: MISSIONS[3], endless: false, seedKey: '',
    plane: null, score: 0, combo: 1, comboT: 0, timer: 0, counts: null, objectives: null,
    entities: [], crates: [], tracers: [], particles: [], floaters: [],
    cargoStock: 6, carrying: 0, festival: 0, photos: 0, rolls: 0, loops: 0,
    gateChain: 0, gateChainT: 0, bestChain: 0, landing: false, landingBonus: 0,
    nextSlalom: 1, slalomQueue: [], nearMiss: 0, nearMissT: 0, wallCd: 0,
    beamPhotos: 0, ferryDeck: false, ferrySpawnT: 0,
    wind: 0, windT: 0, spawnT: 0, hamletIdx: 0, countdown: 0, bannerT: 0, flashT: 0,
    rollT: 0, rollCd: 0, loopT: 0, loopCd: 0, photoCd: 0, fireCd: 0, invulnT: 0, thermalCd: 0,
    result: null, view: 'chase', cockpitInset: false, mouse: { x: W / 2, y: H / 2, down: false, active: false },
  };
  const keys = {};
  let lastTs = 0, menuT = 0;

  function freshPlane() {
    const def = planeDef();
    const maxHull = 80 + def.armor * 6 + save.upgrades.armor * 12;
    return { x: 0, y: 0.52, vx: 0, vy: 0, bank: 0, hull: maxHull, maxHull,
             boost: 100, throttle: 0.55, hdg: 47 };
  }
  S.plane = freshPlane();
  S.counts = { rings: 0, drones: 0, fish: 0, cargo: 0, rescue: 0, gates: 0, slalom: 0, ferry: 0 };
  S.objectives = { rings: 7, drones: 8, fish: 10, cargo: 3, rescue: 3, gates: 5, slalom: 0, ferry: 0 };

  function banner(text, secs = 1.6) {
    const b = $('banner'); b.textContent = text; b.classList.add('show'); S.bannerT = secs;
  }
  function floater(x, y, text, color = '#ffe9a8', size = 30) {
    S.floaters.push({ x, y, text, color, size, t: 0 });
  }
  function burst(x, y, color, n = 16, speed = 190) {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, v = speed * (0.3 + rng());
      S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: 0.5 + rng() * 0.6, color, r: 2 + rng() * 4 });
    }
  }
  function addScore(base, x, y, labelText) {
    const pts = Math.round(base * S.combo);
    S.score += pts; S.combo = Math.min(8, S.combo + 0.25); S.comboT = 4;
    if (x !== undefined) floater(x, y, `+${fmt(pts)}${labelText ? ' ' + labelText : ''}`);
    return pts;
  }
  function breakCombo(why) {
    if (S.combo > 1.01 && why) floater(W / 2, 210, why, '#ff8fab', 26);
    S.combo = 1; S.comboT = 0;
  }

  // ---------- spawning ----------
  function spawn(kind, z = 950, x = null, y = null) {
    const m = S.mission;
    const e = { kind, z, x: x ?? rand(-0.92, 0.92), y: y ?? 0.5, done: false, seed: Math.floor(rng() * 997) };
    if (kind === 'ring') e.y = y ?? rand(0.28, 0.8);
    if (kind === 'gate') { e.y = y ?? rand(0.3, 0.62); }
    if (kind === 'drone') { e.y = y ?? rand(0.3, 0.78); e.hp = m.droneHp; e.maxHp = m.droneHp; e.fireT = rand(1.2, 3); e.elite = S.mission.id >= 6 && rng() < 0.3; if (e.elite) { e.hp += 2; e.maxHp += 2; } }
    if (kind === 'fish') e.y = y ?? rand(0.2, 0.82);
    if (kind === 'pad' || kind === 'rescuePad' || kind === 'floe' || kind === 'spire' || kind === 'hamlet'
        || kind === 'lighthouse' || kind === 'ferry' || kind === 'ferryLand') e.y = 0;
    if (kind === 'slalom') { e.y = y ?? rand(0.32, 0.66); e.num = e.num ?? S.nextSlalom; }
    if (kind === 'floe' && S.mission.id === 9) { e.ledge = true; if (x === null) e.x = (rng() < 0.5 ? -1 : 1) * rand(0.68, 0.92); }
    if (kind === 'lighthouse' && x === null) e.x = (rng() < 0.5 ? -1 : 1) * rand(0.62, 0.95);
    if (kind === 'ferry') e.x = x ?? rand(-0.25, 0.25);
    if (kind === 'ferryLand') { e.x = 0; e.y = 0.3; }
    if (kind === 'hamlet') { e.hamletId = S.hamletIdx % HAMLETS.length; const h = HAMLETS[e.hamletId]; e.name = h[0]; e.shore = h[1]; S.hamletIdx++; e.x = x ?? (rng() < 0.5 ? rand(-0.95, -0.55) : rand(0.55, 0.95)); }
    if (kind === 'land') { e.x = 0; e.y = 0.3; }
    S.entities.push(e);
    return e;
  }
  const alive = (kind) => S.entities.filter((e) => e.kind === kind && !e.done).length;
  const need = (kind) => S.endless ? 99 : Math.max(0, S.objectives[kind] - S.counts[kind]);

  function spawnLogic(dt) {
    S.spawnT -= dt;
    if (S.spawnT > 0) return;
    S.spawnT = 0.85;
    if (S.landing) {
      if (S.mission.id === 10) { if (!alive('ferryLand')) spawn('ferryLand'); }
      else if (!alive('land')) spawn('land');
      return;
    }
    // v3 signature systems first: keep the numbered slalom course / lighthouses coming.
    if (S.mission.slalom > 0 && S.counts.slalom < S.objectives.slalom && alive('slalom') < 3 && S.slalomQueue.length) {
      const num = S.slalomQueue.shift();
      const e = spawn('slalom', 950, clamp(rand(-0.72, 0.72), -0.8, 0.8)); e.num = num;
      S.spawnT = 1.15; return;
    }
    if (S.mission.ferry > 0 && alive('lighthouse') < 2 && rng() < 0.75) { spawn('lighthouse'); S.spawnT = 1.4; return; }
    if (S.mission.id === 10 && !alive('ferry') && rng() < 0.5) { spawn('ferry', 900); }
    // Priority: whatever the objectives still need, so a mission is always finishable.
    const wants = [];
    if (need('rings') > alive('ring')) wants.push('ring', 'ring');
    if (need('drones') > alive('drone')) wants.push('drone', 'drone');
    if (need('fish') > alive('fish')) wants.push('fish', 'fish');
    if (need('cargo') > alive('pad')) wants.push('pad');
    if (need('gates') > alive('gate')) wants.push('gate', 'gate');
    if (need('rescue') > 0) wants.push(S.carrying ? 'rescuePad' : 'floe');
    if (wants.length && rng() < 0.82) { spawn(wants[Math.floor(rng() * wants.length)]); }
    else {
      const pool = ['fish', 'ring', 'thermal', 'hamlet', 'drone', 'gate'];
      spawn(pool[Math.floor(rng() * pool.length)]);
    }
    if (rng() < S.mission.spires * 0.55) spawn('spire');
    if (rng() < 0.16) spawn('thermal');
    if (rng() < 0.13) spawn('hamlet');
  }

  // ---------- mission flow ----------
  function startMission(id, endless = false) {
    Sound.unlock();
    S.endless = endless;
    if (endless) {
      const d = dailySeed(); S.seedKey = d.key; rngState = d.seed;
      S.mission = { ...MISSIONS[3], id: 0, name: 'Endless Aurora', sub: 'Daily seed ' + d.key,
                    rings: 999, drones: 999, fish: 999, cargo: 999, rescue: 999, gates: 999, slalom: 0, ferry: 0,
                    timeSec: 0, reward: 0, stars: [0, 0, 0] };
    } else {
      rngState = (Date.now() % 2147483647) || 987654321;
      S.mission = MISSIONS.find((m) => m.id === id) || MISSIONS[0];
    }
    S.plane = freshPlane();
    S.score = 0; S.combo = 1; S.comboT = 0; S.dist = 0;
    S.timer = endless ? 0 : S.mission.timeSec;
    S.counts = { rings: 0, drones: 0, fish: 0, cargo: 0, rescue: 0, gates: 0, slalom: 0, ferry: 0 };
    S.objectives = { rings: S.mission.rings, drones: S.mission.drones, fish: S.mission.fish,
                     cargo: S.mission.cargo, rescue: S.mission.rescue, gates: S.mission.gates,
                     slalom: S.mission.slalom || 0, ferry: S.mission.ferry || 0 };
    S.nextSlalom = 1;
    S.slalomQueue = Array.from({ length: S.objectives.slalom }, (_, i) => i + 1);
    S.nearMiss = 0; S.nearMissT = 0; S.wallCd = 0; S.beamPhotos = 0; S.ferryDeck = false;
    S.entities = []; S.crates = []; S.tracers = []; S.particles = []; S.floaters = [];
    S.cargoStock = 6; S.carrying = 0; S.festival = 0; S.photos = 0; S.rolls = 0; S.loops = 0;
    S.gateChain = 0; S.gateChainT = 0; S.bestChain = 0;
    S.landing = false; S.landingBonus = 0; S.wind = 0; S.windT = 2; S.spawnT = 0;
    S.rollT = S.loopT = S.rollCd = S.loopCd = S.photoCd = S.fireCd = S.invulnT = 0;
    S.result = null; S.mode = 'flight'; S.countdown = 1.05; S.view = 'chase'; S.cockpitInset = false;
    // Opening tableau: ring + gate + hamlet already on the horizon.
    if (S.mission.id === 9) {
      // Numbered slalom 1-2-3 already strung down the canyon + a ledge rescue.
      [620, 800, 980].forEach((z, i) => { const e = spawn('slalom', z, [-0.25, 0.35, -0.1][i], [0.5, 0.42, 0.58][i]); e.num = S.slalomQueue.shift(); });
      spawn('floe', 760, 0.82); spawn('ring', 520, 0.15, 0.62); spawn('drone', 880, -0.4, 0.66);
    } else if (S.mission.id === 10) {
      spawn('lighthouse', 700, -0.8); spawn('ferry', 860, 0.05);
      spawn('ring', 560, 0.1, 0.58); spawn('hamlet', 820, 0.85); spawn('drone', 900, 0.4, 0.64);
    } else {
      spawn('ring', 620, 0.1, 0.55); spawn('gate', 880, -0.2, 0.45);
      spawn('hamlet', 760, 0.78); spawn('fish', 480, -0.3, 0.5); spawn('drone', 840, 0.35, 0.6);
    }
    overlay.innerHTML = ''; hud.classList.remove('hidden');
    banner(endless ? '🌌 ENDLESS AURORA' : `MISSION ${S.mission.id} — ${S.mission.name.toUpperCase()}`, 1.5);
    Sound.count(false); Sound.engine(true, 0.5);
    updateHud();
    return snapshot();
  }
  function objectivesDone() {
    return ['rings', 'drones', 'fish', 'cargo', 'rescue', 'gates', 'slalom', 'ferry'].every((k) => S.counts[k] >= S.objectives[k]);
  }
  function maybeComplete() {
    if (S.endless || S.landing || S.mode !== 'flight') return;
    if (objectivesDone()) startLanding();
  }
  function startLanding() {
    if (S.landing) return;
    S.landing = true; S.timer = Math.max(S.timer, 38);
    S.entities = S.entities.filter((e) => e.kind === 'hamlet' || e.kind === 'thermal');
    if (S.mission.id === 10) {
      spawn('ferryLand', 900);
      banner('⛴️ OBJECTIVES DONE — LAND ON THE FERRY DECK!', 2.4);
    } else {
      spawn('land', 900);
      banner('🛬 OBJECTIVES DONE — LAND ON THE ICE RUNWAY!', 2.4);
    }
    Sound.festival();
    return snapshot();
  }
  function earnedMedals() {
    const c = S.counts, o = S.objectives, out = [];
    const has = (id, ok) => { if (ok) out.push(id); };
    has('festival', S.festival >= 3); has('photo', S.photos >= 3);
    has('loop', S.loops >= 2); has('roll', S.rolls >= 2);
    has('rescue', !S.endless && c.rescue >= o.rescue);
    has('slalom', S.bestChain >= 4);
    has('cargo', !S.endless && c.cargo >= o.cargo);
    has('rings', !S.endless && c.rings >= o.rings);
    has('drones', !S.endless && c.drones >= o.drones);
    has('landing', S.landingBonus >= 1400);
    has('canyon', S.nearMiss >= 3);
    has('beam', S.beamPhotos >= 3);
    has('ferrydeck', S.ferryDeck);
    return out;
  }
  function endMission(won, reason = '') {
    if (S.mode !== 'flight' && S.mode !== 'paused') return snapshot();
    Sound.engine(false);
    const m = S.mission;
    let stars = 0, goldEarned = 0;
    if (won && !S.endless) {
      stars = S.score >= m.stars[2] ? 3 : S.score >= m.stars[1] ? 2 : S.score >= m.stars[0] ? 1 : 1;
      goldEarned = m.reward + stars * 120 + Math.floor(S.score / 60);
      save.gold += goldEarned;
      save.stars[m.id] = Math.max(save.stars[m.id] || 0, stars);
      save.unlocked = Math.max(save.unlocked, Math.min(MISSIONS.length, m.id + 1));
    }
    if (S.endless) {
      goldEarned = Math.floor(S.score / 80); save.gold += goldEarned;
      save.bestEndless = Math.max(save.bestEndless, S.score);
    }
    const medals = earnedMedals();
    medals.forEach((id) => { if (!save.medals.includes(id)) save.medals.push(id); });
    persist();
    S.result = { won, reason, stars, goldEarned, medals, score: S.score, endless: S.endless };
    S.mode = won ? 'victory' : 'defeat';
    won ? Sound.win() : Sound.lose();
    showResults();
    return snapshot();
  }
  function damage(n, why) {
    if (S.mode !== 'flight' || S.invulnT > 0 || S.rollT > 0 || S.loopT > 0) return;
    S.plane.hull -= n; S.invulnT = 0.55; breakCombo('💥 COMBO LOST');
    $('vignette').classList.add('hurt');
    setTimeout(() => $('vignette').classList.remove('hurt'), 220);
    floater(W / 2, 250, `-${n} HULL ${why || ''}`, '#ff6b6b', 30);
    Sound.hurt();
    if (S.plane.hull <= 0) { S.plane.hull = 0; burst(W / 2, 430, '#ff7b54', 42, 300); Sound.boom(); endMission(false, 'Hull destroyed — the patrol plane went down over the fjord.'); }
  }

  // ---------- Royal Mail contracts + cockpit view ----------
  function earnContract(hamletId, how) {
    if (hamletId === undefined || hamletId === null) return false;
    if (!Array.isArray(save.contracts)) save.contracts = [];
    if (save.contracts.includes(hamletId)) return false;
    save.contracts.push(hamletId); persist();
    const c = CONTRACTS[hamletId];
    addScore(300, W / 2, 318, '📮 MAIL STAMP!');
    banner(`📮 ROYAL MAIL STAMP — ${c.hamlet.toUpperCase()} (${save.contracts.length}/12)`, 2.1);
    burst(W / 2, 330, '#ffcf56', 30, 240); Sound.festival();
    return true;
  }
  function toggleView() {
    if (S.mode !== 'flight') return snapshot();
    S.view = S.view === 'cockpit' ? 'chase' : 'cockpit';
    banner(S.view === 'cockpit' ? '🕹 COCKPIT VIEW — LIT INSTRUMENTS!' : '✈️ CHASE VIEW', 1.3);
    Sound.click();
    return snapshot();
  }
  const cockpitInfo = () => {
    const pl = S.plane;
    return { bank: pl.bank, pitch: clamp((pl.y - 0.5) * 0.9 + pl.vy * 0.35, -0.6, 0.6),
      alt: Math.round(180 + pl.y * 980), spd: Math.round(190 + pl.throttle * 190 + planeDef().speed * 7),
      hdg: Math.round(((pl.hdg % 360) + 360) % 360), wind: S.wind,
      hullFrac: pl.hull / pl.maxHull, boost: Math.round(pl.boost), carrying: S.carrying > 0,
      contracts: (save.contracts || []).length, t: S.t, def: planeDef() };
  };

  // ---------- pilot actions ----------
  const nearEnt = (kinds, zMin, zMax, dxMax) => S.entities
    .filter((e) => kinds.includes(e.kind) && !e.done && e.z >= zMin && e.z <= zMax && Math.abs(e.x - S.plane.x) <= dxMax)
    .sort((a, b) => a.z - b.z)[0];

  function dropCargo() {
    if (S.mode !== 'flight') return snapshot();
    if (S.cargoStock <= 0) { banner('📦 CARGO EMPTY — RESTOCK INBOUND', 1.2); S.cargoStock = 4; return snapshot(); }
    S.cargoStock--;
    const pad = nearEnt(['pad'], 40, 460, 0.58);
    S.crates.push({ x: S.plane.x, y: S.plane.y, z: 60, t: 0, pad: pad || null });
    Sound.cargo();
    floater(W / 2, 300, pad ? '📦 CARGO AWAY — ON TARGET!' : '📦 CARGO AWAY', '#a7f36d', 28);
    if (S.cargoStock <= 0 && need('cargo') > 0) setTimeout(() => { if (S.mode === 'flight') { S.cargoStock = Math.max(S.cargoStock, 4); banner('📦 CARGO RESTOCKED', 1.1); } }, 2500);
    return snapshot();
  }
  function rescueAction() {
    if (S.mode !== 'flight') return snapshot();
    if (S.carrying > 0) {
      const pad = nearEnt(['rescuePad', 'hamlet'], 30, 480, 0.62);
      if (pad) {
        pad.done = pad.kind === 'rescuePad' ? true : pad.done;
        S.carrying--; S.counts.rescue++;
        const pts = addScore(650 + save.upgrades.winch * 90, W / 2, 270, '🐧 RESCUED!');
        banner(`🐧 PENGUIN DELIVERED! +${fmt(pts)}`, 1.7);
        burst(W / 2, 380, '#80ffdb', 26, 230); Sound.deliver();
        if (pad.kind === 'hamlet') earnContract(pad.hamletId, 'rescue');
        maybeComplete();
      } else banner('🐧 FIND A TEAL RESCUE PAD OR HAMLET — THEN B', 1.5);
    } else {
      const floe = nearEnt(['floe'], 25, 400, 0.58);
      if (floe && S.plane.y < 0.46) scoop(floe);
      else if (floe) banner('🐧 TOO HIGH — DIVE LOW OVER THE FLOE, THEN B', 1.5);
      else banner('🐧 NO FLOE IN RANGE — LOOK FOR “HELP!”', 1.4);
    }
    return snapshot();
  }
  function scoop(floe) {
    floe.done = true; S.carrying++;
    addScore(300, W / 2, 280, '🐧 SCOOPED!');
    banner('🐧 PENGUIN ABOARD! DELIVER TO A RESCUE PAD / HAMLET (B)', 1.9);
    burst(W / 2, 430, '#ffd6e8', 22, 200); Sound.rescue();
  }
  function barrelRoll() {
    if (S.mode !== 'flight' || S.rollCd > 0 || S.loopT > 0) return snapshot();
    S.rollT = 0.72; S.rollCd = 2.6; S.rolls++;
    addScore(260, W / 2, 250, '🌀 BARREL ROLL!');
    banner('🌀 BARREL ROLL — FORMATION ROLLS!', 1.2); Sound.roll();
    return snapshot();
  }
  function loopLoop() {
    if (S.mode !== 'flight' || S.loopCd > 0 || S.rollT > 0) return snapshot();
    S.loopT = 1.18; S.loopCd = 4.2; S.loops++;
    const pts = addScore(520, W / 2, 240, '➰ LOOP-THE-LOOP!');
    banner(`➰ LOOP-THE-LOOP! WINGMEN LOOP TOO +${fmt(pts)}`, 1.6);
    burst(W / 2, 360, '#c77dff', 30, 260); Sound.loop();
    return snapshot();
  }
  // Lighthouse beam: phase cycles 0..1; aligned (beam sweeping across the
  // flight path) near phase 0.5. A test hook can lock a lighthouse aligned.
  const beamPhase = (e) => e.beamLock !== undefined ? e.beamLock : ((S.t * 0.22 + e.seed * 0.137) % 1);
  const beamAligned = (e) => Math.abs(beamPhase(e) - 0.5) < 0.17;
  function photoPass() {
    if (S.mode !== 'flight' || S.photoCd > 0) return snapshot();
    S.photoCd = 1.4;
    // Solstice Night Ferry: photo only counts inside the rotating beam.
    const lhAll = S.entities.filter((e) => e.kind === 'lighthouse' && !e.done && e.z >= 60 && e.z <= 820);
    const lh = lhAll.find((e) => beamAligned(e)) || lhAll.sort((a, b) => a.z - b.z)[0];
    if (lh) {
      S.flashT = 0.22; Sound.photo();
      if (beamAligned(lh)) {
        S.photos++; S.beamPhotos++;
        if (S.objectives.ferry > 0) S.counts.ferry = Math.min(S.objectives.ferry, S.counts.ferry + 1);
        const pts = addScore(720, W / 2, 255, '🔦 BEAM PHOTO!');
        banner(`🔦 LIGHTHOUSE BEAM PHOTO ${S.beamPhotos}/${Math.max(3, S.objectives.ferry)} +${fmt(pts)}`, 1.8);
        burst(W / 2, 300, '#ffe9a8', 30, 240); Sound.festival();
        maybeComplete();
      } else {
        S.photoCd = 0.55;
        banner('🔦 BEAM MISSED YOU — WAIT FOR THE SWEEP, THEN V!', 1.5);
      }
      return snapshot();
    }
    const ham = nearEnt(['hamlet'], 60, 760, 1.15);
    S.flashT = 0.22; Sound.photo();
    if (ham) {
      S.photos++;
      const pts = addScore(420, W / 2, 255, '📸 PHOTO PASS!');
      banner(`📸 ${ham.name.toUpperCase()} — PHOTO PASS +${fmt(pts)}`, 1.7);
      earnContract(ham.hamletId, 'photo');
    } else banner('📸 NO HAMLET IN FRAME — AIM AT THE LANTERNS', 1.3);
    return snapshot();
  }
  function fire() {
    if (S.fireCd > 0) return;
    const def = planeDef();
    S.fireCd = Math.max(0.11, 0.3 - def.fire * 0.018);
    Sound.shoot();
    const targets = S.entities.filter((e) => e.kind === 'drone' && !e.done && e.z < 720 && Math.abs(e.x - S.plane.x) < 0.85)
      .sort((a, b) => (Math.abs(a.x - S.plane.x) + a.z / 1400) - (Math.abs(b.x - S.plane.x) + b.z / 1400));
    const px = W / 2 + S.plane.x * 210, py = 545 - S.plane.y * 300;
    if (!targets.length) {
      S.tracers.push({ x1: px - 70, y1: py + 8, x2: S.mouse.x, y2: S.mouse.y, t: 0, color: '#ffe9a8' });
      S.tracers.push({ x1: px + 70, y1: py + 8, x2: S.mouse.x, y2: S.mouse.y, t: 0, color: '#ffe9a8' });
      return;
    }
    const d = targets[0], p = proj(d);
    // Lead + wingmen add aimed fire: damage scales with aircraft fire stat.
    d.hp -= def.fire >= 8 ? 2 : 1;
    S.tracers.push({ x1: px - 78, y1: py + 6, x2: p.x, y2: p.y, t: 0, color: '#ffe9a8' });
    S.tracers.push({ x1: px + 78, y1: py + 6, x2: p.x, y2: p.y, t: 0, color: '#ffe9a8' });
    S.tracers.push({ x1: px - 268, y1: py + 44, x2: p.x, y2: p.y, t: 0, color: '#80ffdb' });
    S.tracers.push({ x1: px + 268, y1: py + 44, x2: p.x, y2: p.y, t: 0, color: '#80ffdb' });
    burst(p.x, p.y, '#ffb703', 7, 150); Sound.hit();
    if (d.hp <= 0) {
      d.done = true; S.counts.drones++;
      addScore(d.elite ? 750 : 450, p.x, p.y - 40, '🛸 SPLASHED!');
      burst(p.x, p.y, '#ff7b54', 34, 280); burst(p.x, p.y, '#c77dff', 18, 200);
      Sound.boom(); maybeComplete();
    }
  }

  // ---------- projection ----------
  function proj(e) {
    const p = Math.pow(clamp(1 - e.z / 1050, 0, 1), 1.9);
    const nearY = 545 - e.y * 300;
    return {
      p,
      x: W / 2 + ((e.x - S.plane.x) * 460 + S.plane.x * 210) * p,
      y: HORIZON + (nearY - HORIZON) * p,
      s: 0.12 + p * 1.08,
    };
  }
  const planeScreen = () => ({ x: W / 2 + S.plane.x * 210, y: 545 - S.plane.y * 300 });

  // ---------- update ----------
  function update(dt) {
    S.t += dt; menuT += dt;
    if (S.bannerT > 0) { S.bannerT -= dt; if (S.bannerT <= 0) $('banner').classList.remove('show'); }
    S.flashT = Math.max(0, S.flashT - dt);
    // particles / floaters / tracers always animate (menus too)
    S.particles = S.particles.filter((p) => (p.t += dt) < p.life);
    S.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; });
    S.floaters = S.floaters.filter((f) => (f.t += dt) < 1.35);
    S.tracers = S.tracers.filter((t) => (t.t += dt) < 0.13);
    if (S.mode !== 'flight') return;

    const pl = S.plane, def = planeDef();
    if (S.countdown > 0) {
      const before = Math.ceil(S.countdown);
      S.countdown -= dt;
      if (Math.ceil(S.countdown) !== before && S.countdown > 0) Sound.count(false);
      if (S.countdown <= 0) { banner('✈️ GO! GOOD HUNTING, PATROL!', 1.1); Sound.count(true); }
      S.dist += dt * 0.6; updateHud(); return;
    }
    // timers
    if (S.endless) S.timer += dt; else S.timer -= dt;
    S.comboT -= dt; if (S.comboT <= 0) S.combo = 1;
    S.gateChainT -= dt; if (S.gateChainT <= 0) S.gateChain = 0;
    ['rollCd', 'loopCd', 'photoCd', 'fireCd', 'invulnT', 'thermalCd'].forEach((k) => S[k] = Math.max(0, S[k] - dt));
    if (S.rollT > 0) S.rollT -= dt;
    if (S.loopT > 0) S.loopT -= dt;
    if (!S.endless && S.timer <= 0) {
      if (S.landing) { S.landingBonus = 350; S.score += 350; banner('🛬 ROUGH LANDING — BUT HOME!', 1.6); endMission(true, 'Ran the clock out on final approach and thumped onto the ice.'); }
      else endMission(false, 'Time expired — Baron Blizzard\'s drones slipped away into the aurora.');
      return;
    }
    // wind gusts
    S.windT -= dt;
    if (S.windT <= 0) { S.windT = rand(2.4, 4.5); S.wind = rand(-1, 1) * S.mission.wind; }
    // steering: keys + mouse
    const handling = 0.75 + def.handling * 0.09;
    let ax = 0, ay = 0;
    if (keys.ArrowLeft || keys.KeyA) ax -= 1;
    if (keys.ArrowRight || keys.KeyD) ax += 1;
    if (keys.ArrowUp || keys.KeyW) ay += 1;
    if (keys.ArrowDown || keys.KeyS) ay -= 1;
    if (S.mouse.active && !ax && !ay) {
      ax = clamp((S.mouse.x - W / 2) / 330, -1, 1);
      ay = clamp((H * 0.52 - S.mouse.y) / 260, -1, 1);
      if (Math.abs(ax) < 0.08) ax = 0;
      if (Math.abs(ay) < 0.08) ay = 0;
    }
    pl.vx = lerp(pl.vx, ax * handling, 1 - Math.pow(0.0015, dt));
    pl.vy = lerp(pl.vy, ay * handling * 0.72, 1 - Math.pow(0.0015, dt));
    pl.x = clamp(pl.x + (pl.vx + S.wind * 0.012) * dt, -1.08, 1.08);
    pl.y = clamp(pl.y + pl.vy * dt, 0.1, 0.92);
    pl.bank = lerp(pl.bank, clamp(pl.vx, -1, 1) * 0.62, 1 - Math.pow(0.002, dt));
    // Canyon wall near-miss: skim either wall (not into it) for bonuses.
    S.wallCd = Math.max(0, S.wallCd - dt);
    if (S.mission.id === 9 && !S.landing) {
      const axAbs = Math.abs(pl.x);
      if (axAbs >= 1.04 && pl.y < 0.8 && S.wallCd <= 0) {
        S.wallCd = 1.6; S.nearMissT = 0; damage(10, 'CANYON WALL');
        banner('🏜️ WALL SCRAPE! PULL BACK TO THE RIVER!', 1.4);
      } else if (axAbs > 0.8 && axAbs < 1.04 && pl.y < 0.8) {
        S.nearMissT += dt;
        if (S.nearMissT >= 1.1) {
          S.nearMissT = 0; S.nearMiss++;
          const pts = addScore(340 + S.nearMiss * 60, W / 2 + (pl.x > 0 ? 330 : -330), 330, '🏜️ WALL NEAR-MISS!');
          banner(`🏜️ WALL NEAR-MISS ×${S.nearMiss} +${fmt(pts)}`, 1.3);
          burst(planeScreen().x + (pl.x > 0 ? 150 : -150), planeScreen().y, '#ffb703', 18, 200);
          Sound.gate(2 + S.nearMiss);
        }
      } else S.nearMissT = Math.max(0, S.nearMissT - dt * 1.6);
    }
    pl.hdg = (47 + pl.x * 38 + S.dist * 0.7) % 360;
    if (keys.KeyQ) pl.throttle = clamp(pl.throttle - dt * 0.7, 0.15, 1);
    if (keys.KeyE) pl.throttle = clamp(pl.throttle + dt * 0.7, 0.15, 1);
    const boosting = (keys.ShiftLeft || keys.ShiftRight) && pl.boost > 1;
    if (boosting) pl.boost = Math.max(0, pl.boost - dt * 34);
    else pl.boost = Math.min(100, pl.boost + dt * (7 + save.upgrades.engine * 1.6));
    if (keys.Space || S.mouse.down) fire();
    const speed = 92 + pl.throttle * 58 + def.speed * 3.4 + save.upgrades.engine * 3 + (boosting ? 62 : 0)
                + (S.endless ? Math.min(46, S.timer * 0.16) : 0);
    S.dist += dt * speed / 42;
    Sound.engine(true, 0.3 + pl.throttle * 0.55 + (boosting ? 0.3 : 0));
    spawnLogic(dt);

    // entities stream toward the camera; resolve as they cross the plane
    for (const e of S.entities) {
      const prevZ = e.z;
      e.z -= dt * speed * (e.kind === 'drone' ? 0.82 : 1);
      if (e.kind === 'drone' && !e.done && e.z < 620 && e.z > 90) {
        e.fireT -= dt * (S.endless ? 1 + S.timer / 240 : 1);
        if (e.fireT <= 0) {
          e.fireT = S.mission.droneFire * rand(0.8, 1.3);
          const p = proj(e), ps = planeScreen();
          S.tracers.push({ x1: p.x, y1: p.y, x2: ps.x + rand(-70, 70), y2: ps.y + rand(-26, 26), t: 0, color: '#ff3355', enemy: true });
          if (Math.abs(e.x - pl.x) < 0.42 && rng() < 0.62) damage(e.elite ? 9 : 6, 'DRONE FIRE');
        }
      }
      if (!e.done && prevZ > 46 && e.z <= 46) resolveCrossing(e);
    }
    S.entities = S.entities.filter((e) => e.z > -70 && !(e.done && e.z < 30));
    // cargo crates fall to their pad
    for (const c of S.crates) {
      c.t += dt; c.z += dt * 30; c.y = Math.max(0, c.y - dt * 0.62);
      if (c.y <= 0.02 && !c.landed) {
        c.landed = true;
        if (c.pad && !c.pad.done) {
          c.pad.done = true; S.counts.cargo++;
          addScore(560, W / 2, 300, '📦 DELIVERED!');
          banner('📦 CARGO DELIVERED TO THE PAD!', 1.5);
          burst(W / 2, 500, '#a7f36d', 24, 210); Sound.cargoHit();
          const nearHam = S.entities.filter((e) => e.kind === 'hamlet' && Math.abs(e.x - c.pad.x) < 0.75)
            .sort((a, b) => Math.abs(a.x - c.pad.x) - Math.abs(b.x - c.pad.x))[0];
          if (nearHam) earnContract(nearHam.hamletId, 'cargo');
          maybeComplete();
        } else { floater(W / 2, 470, '📦 crate splashed in the fjord', '#9fd8e8', 24); breakCombo(''); }
      }
    }
    S.crates = S.crates.filter((c) => c.t < 1.6);
    updateHud();
  }

  function resolveCrossing(e) {
    const pl = S.plane, dx = Math.abs(e.x - pl.x), dy = Math.abs(e.y - pl.y);
    const ps = planeScreen();
    switch (e.kind) {
      case 'ring':
        if (dx < 0.34 && dy < 0.3) { e.done = true; S.counts.rings++; addScore(420, ps.x, ps.y - 90, '⭕ RING!'); burst(ps.x, ps.y - 40, '#ffb703', 22, 220); Sound.ring(); maybeComplete(); }
        else if (!S.landing) { breakCombo('⭕ RING MISSED'); }
        break;
      case 'gate':
        if (dx < 0.36 && dy < 0.34) {
          e.done = true; S.counts.gates++; S.gateChain++; S.gateChainT = 9;
          S.bestChain = Math.max(S.bestChain, S.gateChain);
          const bonus = 3 + S.gateChain;
          if (!S.endless) S.timer += bonus;
          const pts = addScore(380 + S.gateChain * 130, ps.x, ps.y - 100, `⛩ GATE CHAIN ×${S.gateChain}`);
          banner(`⛩ STORM GATE ×${S.gateChain} — +${bonus}s +${fmt(pts)}`, 1.5);
          burst(ps.x, ps.y - 50, '#c77dff', 28, 250); Sound.gate(S.gateChain); maybeComplete();
        } else { if (S.gateChain > 1) floater(W / 2, 225, '⛩ GATE CHAIN BROKEN', '#e0aaff', 26); S.gateChain = 0; }
        break;
      case 'fish': {
        const rad = 0.3 + save.upgrades.magnet * 0.055;
        if (dx < rad && dy < rad) { e.done = true; S.counts.fish++; addScore(190 + save.upgrades.magnet * 28, ps.x, ps.y - 80, '🐟'); burst(ps.x, ps.y - 30, '#ffb703', 13, 160); Sound.fish(); maybeComplete(); }
        break;
      }
      case 'floe':
        if (!e.done && S.carrying === 0 && dx < 0.34 + save.upgrades.winch * 0.04 && pl.y < 0.42) scoop(e);
        break;
      case 'hamlet':
        if (dx < 0.92) {
          S.festival++;
          addScore(330, W / 2, 245, `🏮 ${e.name}`);
          banner(`🏮 ${e.name.toUpperCase()} · ${e.shore.toUpperCase()} — FESTIVAL BONUS! (V = PHOTO)`, 1.8);
          Sound.festival();
          if (S.carrying > 0) rescueAction();
        }
        break;
      case 'rescuePad':
        if (S.carrying > 0 && dx < 0.4) rescueAction();
        break;
      case 'thermal':
        if (dx < 0.32 && S.thermalCd <= 0) {
          S.thermalCd = 2.5; pl.y = clamp(pl.y + 0.13, 0.1, 0.92); pl.boost = Math.min(100, pl.boost + 38);
          addScore(210, ps.x, ps.y - 95, '🌪 THERMAL LIFT!'); Sound.thermal();
        }
        break;
      case 'spire':
        if (dx < 0.17 && pl.y < 0.5) damage(13, 'ICE SPIRE');
        break;
      case 'drone':
        if (dx < 0.24 && dy < 0.24) { e.done = true; burst(ps.x, ps.y, '#ff7b54', 30, 270); damage(15, 'COLLISION'); }
        break;
      case 'slalom': {
        const threaded = dx < 0.36 && dy < 0.34;
        if (threaded && e.num === S.nextSlalom) {
          e.done = true; S.counts.slalom++; S.nextSlalom++;
          const pts = addScore(460 + e.num * 70, ps.x, ps.y - 105, `🏁 GATE ${e.num}!`);
          banner(e.num >= S.objectives.slalom
            ? `🏁 SLALOM COURSE COMPLETE — ALL ${S.objectives.slalom} GATES IN ORDER! +${fmt(pts)}`
            : `🏁 GATE ${e.num} ✓ — NEXT: GATE ${S.nextSlalom} (GOLD) +${fmt(pts)}`, 1.6);
          burst(ps.x, ps.y - 50, '#ffb703', 30, 260); Sound.gate(e.num); maybeComplete();
        } else if (threaded) {
          // Out of order: no credit, gate re-queues behind the course.
          e.done = true; e.wrong = true;
          if (!S.slalomQueue.includes(e.num) && e.num >= S.nextSlalom) S.slalomQueue.push(e.num);
          floater(W / 2, 235, `🏁 GATE ${e.num} OUT OF ORDER — NO CREDIT! NEXT IS ${S.nextSlalom}`, '#ff8fab', 27);
          breakCombo(''); Sound.denied();
        } else {
          // Missed entirely: re-queue so the course stays finishable.
          if (!S.slalomQueue.includes(e.num) && e.num >= S.nextSlalom) S.slalomQueue.push(e.num);
          if (e.num === S.nextSlalom) { floater(W / 2, 235, `🏁 GATE ${e.num} MISSED — IT COMES AROUND AGAIN`, '#ffd6e8', 26); breakCombo(''); }
        }
        break;
      }
      case 'ferryLand': {
        const centred = 1 - clamp(dx / 0.42, 0, 1);
        if (dx < 0.42 && pl.y < 0.52) {
          S.ferryDeck = true;
          S.landingBonus = Math.round(850 + centred * 1350 + (pl.y < 0.36 ? 300 : 0));
          S.score += S.landingBonus;
          banner(`⛴️ FERRY-DECK TOUCHDOWN! +${fmt(S.landingBonus)}`, 2);
          burst(W / 2, 520, '#ffe9a8', 44, 290); Sound.win();
          setTimeout(() => { if (S.mode === 'flight') endMission(true, 'Beam photos taken and the crown is home on the Solstice ferry deck.'); }, 650);
          e.done = true;
        } else {
          banner('⛴️ MISSED THE DECK — GO AROUND, LOWER + CENTRED!', 1.9);
          spawn('ferryLand', 920); e.done = true; Sound.denied();
        }
        break;
      }
      case 'land': {
        const centred = 1 - clamp(dx / 0.42, 0, 1);
        if (dx < 0.42 && pl.y < 0.52) {
          S.landingBonus = Math.round(650 + centred * 1150 + (pl.y < 0.36 ? 250 : 0));
          S.score += S.landingBonus;
          banner(`🛬 TOUCHDOWN! LANDING BONUS +${fmt(S.landingBonus)}`, 2);
          burst(W / 2, 520, '#ffe9a8', 40, 280); Sound.win();
          setTimeout(() => { if (S.mode === 'flight') endMission(true, 'Objectives complete and the crown is home on the ice runway.'); }, 650);
          S.mode = 'flight'; S.countdown = 0; e.done = true;
        } else {
          banner('🛬 MISSED THE GATE — GO AROUND, LOWER + CENTRED!', 1.9);
          spawn('land', 920); e.done = true; Sound.denied();
        }
        break;
      }
    }
  }

  // ---------- HUD ----------
  const objChip = (id, icon, label, count, total) => {
    const el = $(id);
    el.innerHTML = `${icon} ${label} <b>${count}/${S.endless ? '∞' : total}</b>`;
    el.classList.toggle('done', !S.endless && count >= total);
  };
  function nearestHint() {
    if (S.landing) return S.mission.id === 10
      ? 'NEXT: ⛴️ FERRY DECK ahead — fly LOW + CENTRED onto the lit deck pad!'
      : 'NEXT: 🛬 LAND gate ahead — fly LOW + CENTRED through it!';
    if (S.mission.slalom > 0 && S.counts.slalom < S.objectives.slalom)
      return `NEXT: 🏁 GOLD gate ${S.nextSlalom} IN ORDER · skim wall = near-miss`;
    if (S.mission.ferry > 0 && S.counts.ferry < S.objectives.ferry) {
      const lh = nearEnt(['lighthouse'], 40, 900, 9);
      return lh && beamAligned(lh) ? 'NEXT: 🔦 BEAM ON YOU — press V for the lighthouse photo!'
        : 'NEXT: 🔦 Lighthouse ahead — photo (V) ONLY while its beam sweeps across you';
    }
    if (S.carrying > 0) return 'NEXT: 🐧 Penguin aboard! Deliver to a TEAL rescue pad or hamlet — press B';
    const floe = nearEnt(['floe'], 40, 900, 9);
    if (floe && need('rescue') > 0) return 'NEXT: 🐧 Stranded penguin on a floe — fly LOW over it + B to scoop';
    const pad = nearEnt(['pad'], 40, 700, 9);
    if (pad && need('cargo') > 0) return 'NEXT: 📦 Green cargo pad ahead — line up + press C to drop';
    const gate = nearEnt(['gate'], 40, 700, 9);
    if (gate && need('gates') > 0) return 'NEXT: ⛩ Storm gate ahead — thread the arch to chain +seconds';
    const ham = nearEnt(['hamlet'], 60, 760, 9);
    if (ham && !(save.contracts || []).includes(ham.hamletId))
      return `NEXT: 📮 ${ham.name} — photo-pass (V) for its Royal Mail stamp!`;
    return 'NEXT: WASD/mouse steer · Space fire · K cockpit · F roll · G loop · C cargo · B rescue · V photo';
  }
  function updateHud() {
    const pl = S.plane, m = S.mission;
    $('hud-mission-name').textContent = S.endless
      ? `🌌 ENDLESS AURORA · DAILY SEED ${S.seedKey}`
      : `MISSION ${m.id} · ${m.name.toUpperCase()}`;
    objChip('obj-rings', '⭕', 'RINGS', S.counts.rings, S.objectives.rings);
    objChip('obj-drones', '🛸', 'DRONES', S.counts.drones, S.objectives.drones);
    objChip('obj-fish', '🐟', 'FISH', S.counts.fish, S.objectives.fish);
    objChip('obj-cargo', '📦', 'CARGO', S.counts.cargo, S.objectives.cargo);
    objChip('obj-rescue', '🐧', 'RESCUE', S.counts.rescue, S.objectives.rescue);
    objChip('obj-gates', '⛩️', 'GATES', S.counts.gates, S.objectives.gates);
    $('obj-festival').innerHTML = `🏮 <b>${S.festival}</b> 📸 <b>${S.photos}</b> ➰ <b>${S.loops}</b>`;
    const spec = $('obj-special');
    if (S.mission.slalom > 0) {
      spec.classList.remove('hidden');
      spec.innerHTML = `🏁 SLALOM <b>${S.counts.slalom}/${S.objectives.slalom}</b> · NEXT <b>${Math.min(S.nextSlalom, S.objectives.slalom)}</b> · 🏜️ <b>${S.nearMiss}</b>`;
      spec.classList.toggle('done', S.counts.slalom >= S.objectives.slalom);
    } else if (S.mission.ferry > 0) {
      spec.classList.remove('hidden');
      spec.innerHTML = `🔦 BEAM PHOTOS <b>${S.counts.ferry}/${S.objectives.ferry}</b>`;
      spec.classList.toggle('done', S.counts.ferry >= S.objectives.ferry);
    } else spec.classList.add('hidden');
    $('obj-landing').classList.toggle('hidden', !S.landing);
    const alt = Math.round(180 + pl.y * 980), spd = Math.round(190 + pl.throttle * 190 + planeDef().speed * 7);
    $('alt-value').textContent = alt; $('alt-fill').style.height = `${pl.y * 100}%`;
    $('spd-value').textContent = spd; $('spd-fill').style.height = `${clamp((spd - 180) / 320, 0, 1) * 100}%`;
    const hdg = Math.round(((pl.hdg % 360) + 360) % 360);
    $('hud-hdg').textContent = `HDG ${String(hdg).padStart(3, '0')}°`;
    $('wind-value').textContent = S.thermalCd > 1.6 ? '🌪 THERMAL!' :
      `WIND ${S.wind > 0.4 ? '→' : S.wind < -0.4 ? '←' : '·'} ${Math.abs(Math.round(S.wind * 3))} KT`;
    const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(hdg / 45) % 8;
    $('compass-strip').textContent = [-2, -1, 0, 1, 2].map((o) => points[(idx + o + 8) % 8]).join(' · ');
    $('score-value').textContent = fmt(S.score);
    $('combo-value').textContent = `COMBO ×${S.combo.toFixed(2).replace(/\.?0+$/, '')}${S.gateChain > 1 ? ` · ⛩×${S.gateChain}` : ''}`;
    $('hull-fill').style.width = `${clamp(pl.hull / pl.maxHull * 100, 0, 100)}%`;
    $('hull-fill').style.background = pl.hull / pl.maxHull < 0.3 ? '#ff3355' : '';
    $('hull-value').textContent = Math.ceil(pl.hull);
    $('boost-fill').style.width = `${pl.boost}%`;
    $('boost-value').textContent = pl.boost > 25 ? 'READY' : 'LOW';
    $('aboard-value').textContent = S.carrying ? '🐧 ABOARD!' : '🐧 —';
    $('cargo-stock').textContent = `📦×${S.cargoStock}`;
    const tsec = Math.max(0, Math.ceil(S.timer));
    $('timer-value').textContent = `${Math.floor(tsec / 60)}:${String(tsec % 60).padStart(2, '0')}`;
    $('timer-value').classList.toggle('low', !S.endless && S.timer < 20);
    $('timer-label').textContent = S.endless ? 'ENDLESS TIME' : S.landing ? 'LANDING TIME' : 'MISSION TIME';
    $('gold-value').textContent = `🪙 ${fmt(save.gold)}`;
    $('hint-bar').textContent = S.countdown > 0 ? `✈️ ${Math.ceil(S.countdown)}… ${S.mission.desc}` : nearestHint();
    drawRadar();
  }
  function drawRadar() {
    const rc = $('radar-cv'), r = rc.getContext('2d');
    const w = rc.width, h = rc.height;
    r.clearRect(0, 0, w, h);
    r.fillStyle = 'rgba(4,30,34,.9)'; r.fillRect(0, 0, w, h);
    r.strokeStyle = 'rgba(128,255,219,.4)'; r.lineWidth = 1;
    for (let i = 1; i < 4; i++) { r.beginPath(); r.moveTo(w * i / 4, 0); r.lineTo(w * i / 4, h); r.stroke(); }
    const sweep = (S.t * 90) % w;
    r.fillStyle = 'rgba(128,255,219,.18)'; r.fillRect(sweep, 0, 16, h);
    const cols = { ring: '#ffb703', drone: '#ff3355', fish: '#ffd166', pad: '#2ecc71', rescuePad: '#2ec4b6',
                   floe: '#ffd6e8', gate: '#c77dff', hamlet: '#ff8fab', land: '#ffffff', thermal: '#80ffdb', spire: '#9fd8e8',
                   slalom: '#ffb703', lighthouse: '#ffe9a8', ferry: '#7fb6d9', ferryLand: '#2eff8f' };
    let next = null;
    for (const e of S.entities) {
      if (e.done || e.z < 0 || e.z > 1000) continue;
      const x = w / 2 + e.x * (w / 2 - 8), y = h - 6 - (e.z / 1000) * (h - 12);
      r.fillStyle = cols[e.kind] || '#fff';
      r.beginPath(); r.arc(x, y, e.kind === 'land' || e.kind === 'gate' ? 4.4 : 3.4, 0, Math.PI * 2); r.fill();
      if (!next && e.z > 50) next = e;
    }
    // own ship + wingmen
    r.fillStyle = '#fff';
    const sx = w / 2 + S.plane.x * (w / 2 - 8);
    r.beginPath(); r.moveTo(sx, h - 13); r.lineTo(sx - 6, h - 2); r.lineTo(sx + 6, h - 2); r.closePath(); r.fill();
    r.fillStyle = '#80ffdb';
    r.beginPath(); r.arc(sx - 13, h - 5, 2.6, 0, Math.PI * 2); r.arc(sx + 13, h - 5, 2.6, 0, Math.PI * 2); r.fill();
    const names = { ring: '⭕ NEXT RING', drone: '🛸 DRONE AHEAD', fish: '🐟 FISH', pad: '📦 CARGO PAD — C',
      rescuePad: '🐧 RESCUE PAD — B', floe: '🐧 FLOE — LOW + B', gate: '⛩ STORM GATE', hamlet: '🏮 HAMLET — V',
      land: '🛬 LAND GATE', thermal: '🌪 THERMAL', spire: '⚠ SPIRE',
      slalom: `🏁 GATE ${S.nextSlalom} NEXT`, lighthouse: '🔦 LIGHTHOUSE — V IN BEAM',
      ferry: '⛴️ NIGHT FERRY', ferryLand: '⛴️ FERRY DECK' };
    $('radar-next').textContent = S.landing ? (S.mission.id === 10 ? '⛴️ FERRY DECK' : '🛬 LAND GATE') : (next ? names[next.kind] || 'PATROL' : 'CLEAR SKIES');
  }

  // ---------- render ----------
  function render() {
    const pal = S.mission.pal;
    const inFlight = ['flight', 'paused', 'victory', 'defeat'].includes(S.mode);
    Art.sky(ctx, W, H, pal, S.t, S.mission.weather);
    Art.terrain(ctx, W, H, pal, S.t, S.dist + menuT * (inFlight ? 0 : 0.55), S.plane.x, S.mission.id || 4);
    if (!inFlight) { renderMenuScene(pal); drawFx(); return; }

    if (S.mission.id === 8) Art.paperCranes(ctx, W, S.t);
    // Entities far -> near
    const sorted = [...S.entities].sort((a, b) => b.z - a.z);
    for (const e of sorted) {
      const p = proj(e);
      if (p.x < -260 || p.x > W + 260) continue;
      switch (e.kind) {
        case 'ring': Art.ring(ctx, p.x, p.y, 16 + p.p * 96, S.t, e.done); break;
        case 'gate': Art.stormGate(ctx, p.x, p.y, 18 + p.p * 104, S.t, S.gateChain, e.done); break;
        case 'land': Art.landGate(ctx, p.x, p.y, 20 + p.p * 118, S.t); break;
        case 'drone': if (!e.done) Art.drone(ctx, p.x, p.y, p.s * 0.95, S.t, e.hp, e.maxHp, e.elite); break;
        case 'fish': if (!e.done) Art.fish(ctx, p.x, p.y, p.s, S.t); break;
        case 'pad': Art.pad(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, p.s, S.t, 'cargo'); break;
        case 'rescuePad': Art.pad(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, p.s, S.t, 'rescue'); break;
        case 'thermal': Art.thermal(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, p.s, S.t); break;
        case 'spire': Art.spire(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, p.s, S.mission.id === 5 || S.mission.id === 7); break;
        case 'hamlet': Art.hamlet(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, p.s * 0.92, S.t, e.name, e.shore, e.seed); break;
        case 'floe':
          if (e.ledge) Art.ledge(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, p.s, S.t, e.done);
          else Art.floe(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, p.s, S.t, e.done);
          break;
        case 'slalom': {
          const state = e.done ? (e.wrong ? 'wrong' : 'done') : e.num === S.nextSlalom ? 'next' : 'upcoming';
          Art.slalomGate(ctx, p.x, p.y, 20 + p.p * 112, S.t, e.num, state);
          break;
        }
        case 'lighthouse': Art.lighthouse(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, p.s * 1.05, S.t, beamPhase(e), beamAligned(e)); break;
        case 'ferry': Art.ferry(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, p.s * 0.95, S.t, false); break;
        case 'ferryLand': Art.ferry(ctx, p.x, HORIZON + (668 - HORIZON) * p.p, Math.max(p.s, 0.55), S.t, true); break;
      }
    }
    for (const c of S.crates) {
      const p = proj({ x: c.x, y: c.y, z: Math.max(30, c.z) });
      Art.crate(ctx, p.x, p.y, 0.75, S.t);
    }
    // tracers
    for (const t of S.tracers) {
      ctx.strokeStyle = t.color; ctx.lineWidth = t.enemy ? 3.4 : 4.2; ctx.globalAlpha = 1 - t.t / 0.13;
      ctx.beginPath(); ctx.moveTo(t.x1, t.y1); ctx.lineTo(t.x2, t.y2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (S.view === 'cockpit') { drawWingmenOnly(); Art.cockpit(ctx, W, H, cockpitInfo()); }
    else { drawFormation(); if (S.cockpitInset) Art.cockpitInset(ctx, 14, 148, cockpitInfo()); }
    drawFx();
    if (S.countdown > 0) Art.label(ctx, String(Math.ceil(S.countdown)), W / 2, 300, 110, '#ffe9a8');
    if (S.flashT > 0) { // photo-pass frame
      ctx.fillStyle = `rgba(255,255,255,${S.flashT * 1.7})`; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 7;
      [[70, 90, 1, 1], [W - 70, 90, -1, 1], [70, H - 90, 1, -1], [W - 70, H - 90, -1, -1]].forEach(([x, y, sx, sy]) => {
        ctx.beginPath(); ctx.moveTo(x + sx * 74, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * 74); ctx.stroke();
      });
      Art.label(ctx, '📸 PHOTO PASS', W / 2, 128, 36, '#fff');
    }
  }
  function drawWingmenOnly() {
    const ps = planeScreen(), def = planeDef();
    Art.plane(ctx, Math.max(95, ps.x - 398), ps.y - 60 + Math.sin(S.t * 3.1) * 7, 0.5, def, S.plane.bank * 0.85, 0,
      { t: S.t, scarf: '#2ec4b6', crown: false, name: '🐧 PEBBLE' });
    Art.plane(ctx, Math.min(W - 95, ps.x + 398), ps.y - 60 + Math.cos(S.t * 2.7) * 7, 0.5, def, S.plane.bank * 0.85, 0,
      { t: S.t, scarf: '#ff5d8f', crown: false, name: '🐧 NIXIE' });
    ctx.strokeStyle = 'rgba(255,233,168,.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(S.mouse.x, S.mouse.y, 17, 0, Math.PI * 2); ctx.stroke();
  }
  function drawFormation() {
    const ps = planeScreen(), def = planeDef();
    const bob = Math.sin(S.t * 2.6) * 5;
    // loop-the-loop: whole formation pitches over; scaleY flips through inverted
    let loopY = 0, loopScaleY = 1;
    if (S.loopT > 0) {
      const ph = 1 - S.loopT / 1.18;               // 0..1
      loopY = -Math.sin(ph * Math.PI) * 128;
      loopScaleY = Math.cos(ph * Math.PI * 2);
      // loop trail ring
      ctx.strokeStyle = 'rgba(199,125,255,.65)'; ctx.lineWidth = 6; ctx.setLineDash([18, 14]);
      ctx.beginPath(); ctx.arc(ps.x, ps.y - 62, 118, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      Art.label(ctx, '➰ LOOP-THE-LOOP!', ps.x, ps.y - 205, 34, '#e0aaff');
    }
    const rollAngle = S.rollT > 0 ? (1 - S.rollT / 0.72) * Math.PI * 2 : 0;
    if (S.rollT > 0) Art.label(ctx, '🌀 BARREL ROLL!', ps.x, ps.y - 150, 32, '#80ffdb');
    const invuln = S.invulnT > 0 && Math.sin(S.t * 26) > 0 || S.rollT > 0 || S.loopT > 0;
    // wingmen first (behind lead), labelled, looping/rolling in formation
    const wm = [
      { dx: -262, dy: 64 + Math.sin(S.t * 3.1) * 7, name: '🐧 PEBBLE', scarf: '#2ec4b6' },
      { dx: 262, dy: 64 + Math.cos(S.t * 2.7) * 7, name: '🐧 NIXIE', scarf: '#ff5d8f' },
    ];
    for (const w of wm) {
      const wx = ps.x + w.dx, wy = ps.y + w.dy + loopY * 0.92;
      Art.plane(ctx, wx, wy, 0.74, def, S.plane.bank * 0.85, rollAngle,
        { t: S.t, scarf: w.scarf, crown: false, name: w.name, loopScaleY, invuln: S.loopT > 0 || S.rollT > 0 });
    }
    // exhaust / boost flames
    if (keys.ShiftLeft || keys.ShiftRight) {
      ctx.fillStyle = 'rgba(255,150,60,.8)';
      ctx.beginPath(); ctx.moveTo(ps.x - 17, ps.y + loopY + 52); ctx.lineTo(ps.x, ps.y + loopY + 112 + Math.sin(S.t * 40) * 14);
      ctx.lineTo(ps.x + 17, ps.y + loopY + 52); ctx.closePath(); ctx.fill();
    }
    Art.plane(ctx, ps.x, ps.y + bob * 0.4 + loopY, 1.24, def, S.plane.bank, rollAngle,
      { t: S.t, crown: true, carrying: S.carrying > 0, loopScaleY, invuln });
    // aim reticle
    ctx.strokeStyle = 'rgba(255,233,168,.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(S.mouse.x, S.mouse.y, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(S.mouse.x - 26, S.mouse.y); ctx.lineTo(S.mouse.x - 8, S.mouse.y);
    ctx.moveTo(S.mouse.x + 8, S.mouse.y); ctx.lineTo(S.mouse.x + 26, S.mouse.y);
    ctx.moveTo(S.mouse.x, S.mouse.y - 26); ctx.lineTo(S.mouse.x, S.mouse.y - 8);
    ctx.moveTo(S.mouse.x, S.mouse.y + 8); ctx.lineTo(S.mouse.x, S.mouse.y + 26); ctx.stroke();
  }
  function renderMenuScene(pal) {
    // Living backdrop behind menus: hamlet, ring, gate, floe, formation flypast.
    Art.hamlet(ctx, 250, 652, 0.95, S.t, 'Aurora Lantern Cove', 'Penguin Bay', 7);
    Art.hamlet(ctx, 1055, 640, 0.8, S.t, 'Crownlight Village', "King's Shore", 19);
    Art.ring(ctx, 640, 300, 86, S.t, false);
    Art.stormGate(ctx, 905, 330, 74, S.t, 3, false);
    Art.floe(ctx, 430, 660, 0.85, S.t, false);
    Art.pad(ctx, 830, 668, 0.8, S.t, 'rescue');
    Art.thermal(ctx, 150, 640, 0.8, S.t);
    Art.drone(ctx, 1020, 215, 0.72, S.t, 3, 3, true);
    Art.fish(ctx, 360, 250, 0.85, S.t);
    const def = planeDef(), bob = Math.sin(S.t * 2.4) * 7;
    const loopPh = (S.t % 9) / 9;
    const looping = loopPh > 0.62 && loopPh < 0.86;
    const ph = looping ? (loopPh - 0.62) / 0.24 : 0;
    const ly = looping ? -Math.sin(ph * Math.PI) * 105 : 0;
    const lsy = looping ? Math.cos(ph * Math.PI * 2) : 1;
    Art.plane(ctx, 368, 468 + bob + ly * 0.9, 0.6, def, 0.14, 0, { t: S.t, scarf: '#2ec4b6', crown: false, name: '🐧 PEBBLE', loopScaleY: lsy });
    Art.plane(ctx, 912, 468 - bob + ly * 0.9, 0.6, def, -0.14, 0, { t: S.t, scarf: '#ff5d8f', crown: false, name: '🐧 NIXIE', loopScaleY: lsy });
    Art.plane(ctx, 640, 428 + bob + ly, 1.0, def, Math.sin(S.t * 0.9) * 0.16, 0,
      { t: S.t, crown: true, carrying: true, loopScaleY: lsy });
    if (looping) Art.label(ctx, '➰ LOOP-THE-LOOP!', 640, 238, 32, '#e0aaff');
  }
  function drawFx() {
    for (const p of S.particles) {
      ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const f of S.floaters) Art.label(ctx, f.text, f.x, f.y - f.t * 62, f.size, f.color);
  }

  // ---------- menus ----------
  const medalLine = () => save.medals.length
    ? MEDALS.filter((m) => save.medals.includes(m.id)).map((m) => `${m.icon} ${m.name}`).join(' · ')
    : 'No medals yet — loops, rescues and storm gates earn them!';
  function setScreen(html) { overlay.innerHTML = html; hud.classList.add('hidden'); }
  function showTitle() {
    S.mode = 'title'; S.mission = MISSIONS[3]; Sound.engine(false);
    const d = dailySeed();
    setScreen(`<div class="screen">
      <h1 class="game-title">GUGU<br><span class="aurora">AURORA PATROL</span></h1>
      <div class="tagline">10 patrols · 72 objective quotas · numbered canyon slalom · lighthouse-beam photos · ferry-deck landing · 12 Royal Mail contracts · 13 medals</div>
      <div class="sub">Baron Blizzard's drones raid the fjords and strand penguins on cracking floes.
      Thread rings, drop cargo, scoop the stranded home, chain storm gates for time,
      photo-pass twelve named shores with Pebble &amp; Nixie on your wings — thread the numbered
      canyon slalom in order, catch the lighthouse beam, and land on the night ferry deck.</div>
      <div class="btn-row">
        <button class="big-btn" id="btn-fly">✈️ FLY — MISSION MAP</button>
        <button class="big-btn purple" id="btn-endless">🌌 ENDLESS AURORA · ${d.key}</button>
        <button class="big-btn alt" id="btn-hangar">🛩️ ROYAL HANGAR</button>
        <button class="big-btn alt" id="btn-how">❓ HOW TO PLAY</button>
      </div>
      <div class="pilot-log">🪙 ${fmt(save.gold)} gold · ⭐ ${Object.values(save.stars).reduce((a, b) => a + b, 0)}/30 ·
        📮 Royal Mail ${(save.contracts || []).length}/12 stamps · 🌌 Endless best ${fmt(save.bestEndless)}<br>🏅 ${medalLine()}</div>
    </div>`);
    $('btn-fly').onclick = () => { Sound.click(); showMissions(); };
    $('btn-endless').onclick = () => { Sound.click(); startMission(0, true); };
    $('btn-hangar').onclick = () => { Sound.click(); showHangar(); };
    $('btn-how').onclick = () => { Sound.click(); showHelp('title'); };
    return snapshot();
  }
  function showMissions() {
    S.mode = 'missions'; Sound.engine(false);
    const cards = MISSIONS.map((m) => {
      const locked = m.id > save.unlocked, st = save.stars[m.id] || 0;
      return `<button class="mission-card" data-mission="${m.id}" ${locked ? 'disabled' : ''}>
        <div class="m-num"><span class="m-big">${m.id}</span> MISSION ${m.id} · ${m.terrain.toUpperCase()} · ${m.weather.toUpperCase()}</div>
        <div class="m-name">${locked ? '🔒 ' : ''}${m.name}</div>
        <div class="m-sub">${m.sub}</div>
        <div class="m-meta">⭕ ${m.rings} · 🛸 ${m.drones} · 🐟 ${m.fish} · 📦 ${m.cargo} · 🐧 ${m.rescue} · ⛩️ ${m.gates}${m.slalom ? ` · 🏁 ${m.slalom} numbered` : ''}${m.ferry ? ` · 🔦 ${m.ferry} beam` : ''}<br>
        ⏱ ${Math.floor(m.timeSec / 60)}:${String(m.timeSec % 60).padStart(2, '0')} · 🪙 ${m.reward} · 💨 wind ${m.wind}</div>
        <div class="m-stars">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</div>
      </button>`;
    }).join('');
    setScreen(`<div class="screen solid">
      <h2>🗺️ PATROL MAP — 10 AURORA PATROLS</h2>
      <div class="sub">Rings + drones + fish + cargo + 🐧 rescues + ⛩ storm gates — plus 🏁 numbered canyon slalom (9) and 🔦 lighthouse-beam photos + ⛴️ ferry-deck landing (10).
      &nbsp;🪙 ${fmt(save.gold)} · 🏅 ${medalLine()}</div>
      <div class="mission-grid">${cards}</div>
      <div class="btn-row">
        <button class="big-btn purple" id="btn-endless2">🌌 ENDLESS AURORA (DAILY SEED)</button>
        <button class="big-btn alt" id="btn-hangar2">🛩️ HANGAR</button>
        <button class="big-btn alt" id="btn-back">⬅ TITLE</button>
      </div></div>`);
    overlay.querySelectorAll('.mission-card').forEach((b) => {
      b.onclick = () => { Sound.click(); startMission(Number(b.dataset.mission)); };
    });
    $('btn-endless2').onclick = () => startMission(0, true);
    $('btn-hangar2').onclick = () => showHangar();
    $('btn-back').onclick = () => showTitle();
    return snapshot();
  }
  function showHangar() {
    S.mode = 'hangar'; Sound.engine(false);
    const stat = (label, v) => `<div class="stat"><span>${label}</span><div class="bar"><div style="width:${v * 10}%"></div></div><b>${v}</b></div>`;
    const planes = PLANES.map((p) => {
      const owned = save.owned.includes(p.id), selected = save.plane === p.id;
      return `<div class="plane-card ${selected ? 'selected' : ''}">
        <div class="role">${p.role.toUpperCase()}</div><h3>${p.name}</h3><p>${p.desc}</p>
        ${stat('SPEED', p.speed)}${stat('HANDLING', p.handling)}${stat('ARMOR', p.armor)}${stat('FIRE', p.fire)}
        <button class="card-btn" data-plane="${p.id}" ${selected ? 'disabled' : ''}>
          ${selected ? '✓ SELECTED' : owned ? 'SELECT AIRCRAFT' : `🪙 BUY — ${fmt(p.price)} GOLD`}</button></div>`;
    }).join('');
    const ups = UPGRADES.map((u) => {
      const lvl = save.upgrades[u.id], maxed = lvl >= u.max;
      return `<div class="upgrade"><h4>${u.icon} ${u.name} <span class="pips">${'●'.repeat(lvl)}${'○'.repeat(u.max - lvl)}</span></h4>
        <p>${u.desc}</p>
        <button class="card-btn" data-upgrade="${u.id}" ${maxed || save.gold < upgradeCost(lvl) ? 'disabled' : ''}>
        ${maxed ? 'MAX LEVEL' : `UPGRADE — 🪙 ${fmt(upgradeCost(lvl))}`}</button></div>`;
    }).join('');
    const stamps = CONTRACTS.map((c) => {
      const got = (save.contracts || []).includes(c.id);
      return `<div class="contract-stamp ${got ? 'earned' : 'locked'}">
        <div class="stamp-icon">${got ? '📮' : '✉️'}</div>
        <div class="stamp-name">${c.hamlet}</div>
        <div class="stamp-shore">${c.shore} · ${got ? '✓ STAMPED' : 'no stamp yet'}</div></div>`;
    }).join('');
    setScreen(`<div class="screen solid hangar-screen">
      <h2>🛩️ ROYAL HANGAR</h2>
      <div class="sub">3 aircraft · 20 upgrade levels · 12 Royal Mail contracts. &nbsp;🪙 <b>${fmt(save.gold)} gold</b></div>
      <div class="hangar-grid">${planes}</div>
      <div class="upgrade-row">${ups}</div>
      <div class="contracts-board">
        <div class="contracts-title">📮 ROYAL MAIL CONTRACTS — ${(save.contracts || []).length}/12 STAMPS
          <span>earn a stamp at a hamlet: 📸 photo pass (V) · 🐧 rescue delivery (B) · 📦 cargo drop (C)</span></div>
        <div class="contracts-grid">${stamps}</div>
      </div>
      <div class="btn-row"><button class="big-btn" id="btn-fly2">✈️ MISSION MAP</button>
      <button class="big-btn alt" id="btn-back2">⬅ TITLE</button></div></div>`);
    overlay.querySelectorAll('[data-plane]').forEach((b) => b.onclick = () => {
      const p = PLANES.find((x) => x.id === b.dataset.plane);
      if (!save.owned.includes(p.id)) {
        if (save.gold < p.price) { Sound.denied(); return; }
        save.gold -= p.price; save.owned.push(p.id); Sound.buy();
      } else Sound.click();
      save.plane = p.id; persist(); showHangar();
    });
    overlay.querySelectorAll('[data-upgrade]').forEach((b) => b.onclick = () => {
      const u = UPGRADES.find((x) => x.id === b.dataset.upgrade), lvl = save.upgrades[u.id];
      if (lvl >= u.max || save.gold < upgradeCost(lvl)) { Sound.denied(); return; }
      save.gold -= upgradeCost(lvl); save.upgrades[u.id]++; persist(); Sound.buy(); showHangar();
    });
    $('btn-fly2').onclick = () => showMissions();
    $('btn-back2').onclick = () => showTitle();
    return snapshot();
  }
  function showHelp(from = 'title') {
    S.prevMode = from === 'flight' ? 'flight' : S.mode;
    S.mode = 'help';
    setScreen(`<div class="screen solid">
      <h2>❓ HOW TO FLY THE AURORA PATROL</h2>
      <div class="tutorial-tip">Tutorial: steer with the mouse, thread the first ring, then follow the hint bar — it always names your next job.</div>
      <div class="help-grid">
        <div><kbd>W A S D</kbd> / <kbd>←↑↓→</kbd> pitch &amp; bank</div><div>🖱️ <b>Mouse</b> steers &amp; aims the reticle</div>
        <div><kbd>Space</kbd> / click — cannon (wingmen join in)</div><div><kbd>Shift</kbd> boost · <kbd>Q</kbd>/<kbd>E</kbd> throttle</div>
        <div><kbd>G</kbd> ➰ <b>loop-the-loop</b> — style + invulnerable</div><div><kbd>F</kbd> 🌀 barrel roll — formation rolls, invulnerable</div>
        <div><kbd>B</kbd> 🐧 <b>rescue</b>: low over a floe to scoop, again at a teal pad / hamlet to deliver</div>
        <div><kbd>C</kbd>/<kbd>X</kbd> 📦 drop cargo on a green pad</div>
        <div><kbd>V</kbd> 📸 photo pass over a lantern hamlet</div><div>⛩️ Thread <b>storm gates</b> to chain +seconds &amp; score</div>
        <div>🌪 Thermals lift + refill boost; 💨 crosswinds push you</div><div>🛬 Finish objectives, then fly the LAND gate low + centred</div>
        <div><kbd>K</kbd> 🕹 <b>cockpit view</b> — lit horizon + ALT/SPD/HDG dials (K again = chase view)</div>
        <div>📮 <b>Royal Mail contracts</b>: 12 hamlet stamps — earn by photo pass (V), rescue delivery (B) or cargo drop (C) at that hamlet; board in the hangar</div>
        <div>🏁 <b>Canyon slalom</b> (patrol 9): thread numbered gates <b>in order</b> — gold = next, out of order = no credit; skim either canyon wall for 🏜️ near-miss bonuses (touch it and you scrape!)</div>
        <div>🔦 <b>Lighthouse beam</b> (patrol 10): press <kbd>V</kbd> only while the rotating beam sweeps across you; finale = land low + centred on the ⛴️ <b>ferry deck</b></div>
        <div><kbd>P</kbd> pause · <kbd>H</kbd> help · <kbd>R</kbd> restart</div><div><kbd>M</kbd> mute · 🌌 Endless = daily-seed aurora run</div>
      </div>
      <div class="btn-row"><button class="big-btn" id="btn-close-help">✈️ BACK TO THE SKY</button></div></div>`);
    $('btn-close-help').onclick = () => closeHelp();
    return snapshot();
  }
  function closeHelp() {
    if (S.prevMode === 'flight' && S.result === null) {
      S.mode = 'flight'; overlay.innerHTML = ''; hud.classList.remove('hidden'); updateHud();
    } else if (S.prevMode === 'missions') showMissions();
    else if (S.prevMode === 'hangar') showHangar();
    else showTitle();
    return snapshot();
  }
  function showPause() {
    if (S.mode !== 'flight') return snapshot();
    S.mode = 'paused'; Sound.engine(false);
    overlay.innerHTML = `<div class="screen solid"><h2>⏸ PAUSED</h2>
      <div class="sub">${S.mission.name} · score ${fmt(S.score)} · hull ${Math.ceil(S.plane.hull)}</div>
      <div class="btn-row"><button class="big-btn" id="btn-resume">▶ RESUME</button>
      <button class="big-btn alt" id="btn-restart">↻ RESTART</button>
      <button class="big-btn alt" id="btn-quit">🗺️ MISSION MAP</button></div></div>`;
    $('btn-resume').onclick = () => resume();
    $('btn-restart').onclick = () => startMission(S.mission.id, S.endless);
    $('btn-quit').onclick = () => showMissions();
    return snapshot();
  }
  function resume() {
    if (S.mode !== 'paused') return snapshot();
    S.mode = 'flight'; overlay.innerHTML = ''; hud.classList.remove('hidden'); Sound.engine(true, 0.5);
    return snapshot();
  }
  function showResults() {
    const r = S.result, c = S.counts, o = S.objectives;
    const row = (icon, label, val) => `<tr><td>${icon} ${label}</td><td>${val}</td></tr>`;
    const medals = r.medals.map((id) => {
      const m = MEDALS.find((x) => x.id === id);
      return `<span class="medal">${m.icon} ${m.name}</span>`;
    }).join('') || '<span class="medal">No medals this patrol</span>';
    overlay.innerHTML = `<div class="screen">
      <h2>${r.won ? '🏆 MISSION COMPLETE!' : '💥 PATROL DOWN'}</h2>
      <div class="results">
        <div class="stars">${r.endless ? '🌌' : '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars)}</div>
        <div class="sub">${r.reason || (S.endless ? `Daily seed ${S.seedKey} · best ${fmt(save.bestEndless)}` : S.mission.name)}</div>
        <table>
          ${row('⭐', 'SCORE', fmt(r.score))}
          ${row('⭕', 'Rings threaded', `${c.rings}/${S.endless ? '∞' : o.rings}`)}
          ${row('🛸', 'Drones splashed', `${c.drones}/${S.endless ? '∞' : o.drones}`)}
          ${row('🐟', 'Fish gathered', `${c.fish}/${S.endless ? '∞' : o.fish}`)}
          ${row('📦', 'Cargo delivered', `${c.cargo}/${S.endless ? '∞' : o.cargo}`)}
          ${row('🐧', 'Penguins rescued', `${c.rescue}/${S.endless ? '∞' : o.rescue}`)}
          ${row('⛩️', 'Storm gates (best chain)', `${c.gates}/${S.endless ? '∞' : o.gates} · ×${S.bestChain}`)}
          ${row('➰', 'Loops / 🌀 rolls / 📸 photos / 🏮 hamlets', `${S.loops} / ${S.rolls} / ${S.photos} / ${S.festival}`)}
          ${o.slalom ? row('🏁', 'Numbered slalom gates (in order)', `${c.slalom}/${o.slalom} · 🏜️ wall near-misses ${S.nearMiss}`) : ''}
          ${o.ferry ? row('🔦', 'Lighthouse-beam photos', `${c.ferry}/${o.ferry}${S.ferryDeck ? ' · ⛴️ ferry-deck landing ✓' : ''}`) : ''}
          ${row('🛬', 'Landing bonus', fmt(S.landingBonus))}
          ${row('📮', 'Royal Mail stamps', `${(save.contracts || []).length}/12`)}
          ${row('🪙', 'Gold earned', `+${fmt(r.goldEarned)} (total ${fmt(save.gold)})`)}
        </table>
        <div class="medals">${medals}</div>
      </div>
      <div class="btn-row">
        ${r.won && !S.endless && S.mission.id < MISSIONS.length ? '<button class="big-btn" id="btn-next">▶ NEXT PATROL</button>' : ''}
        <button class="big-btn ${r.won ? 'alt' : ''}" id="btn-retry">↻ FLY AGAIN</button>
        <button class="big-btn alt" id="btn-map">🗺️ MISSION MAP</button>
        <button class="big-btn alt" id="btn-hangar3">🛩️ HANGAR</button>
      </div></div>`;
    hud.classList.add('hidden'); $('banner').classList.remove('show');
    const next = $('btn-next'); if (next) next.onclick = () => startMission(S.mission.id + 1);
    $('btn-retry').onclick = () => startMission(S.mission.id, S.endless);
    $('btn-map').onclick = () => showMissions();
    $('btn-hangar3').onclick = () => showHangar();
  }

  // ---------- input ----------
  window.addEventListener('keydown', (ev) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.code)) ev.preventDefault();
    if (ev.repeat) { keys[ev.code] = true; return; }
    keys[ev.code] = true; Sound.unlock();
    if (ev.code === 'KeyM') { $('btn-mute').textContent = Sound.toggleMute() ? '🔇' : '🔊'; }
    if (ev.code === 'KeyH') { S.mode === 'help' ? closeHelp() : showHelp(S.mode === 'flight' ? 'flight' : S.mode); }
    if (ev.code === 'KeyP' || ev.code === 'Escape') {
      if (S.mode === 'flight') showPause(); else if (S.mode === 'paused') resume();
      else if (S.mode === 'help') closeHelp();
    }
    if (S.mode !== 'flight') return;
    if (ev.code === 'KeyK') toggleView();
    if (ev.code === 'KeyF') barrelRoll();
    if (ev.code === 'KeyG') loopLoop();
    if (ev.code === 'KeyV') photoPass();
    if (ev.code === 'KeyC' || ev.code === 'KeyX') dropCargo();
    if (ev.code === 'KeyB') rescueAction();
    if (ev.code === 'KeyR') startMission(S.mission.id, S.endless);
  });
  window.addEventListener('keyup', (ev) => { keys[ev.code] = false; });
  cv.addEventListener('mousemove', (ev) => {
    const r = cv.getBoundingClientRect();
    S.mouse.x = (ev.clientX - r.left) * W / r.width;
    S.mouse.y = (ev.clientY - r.top) * H / r.height;
    S.mouse.active = true;
  });
  cv.addEventListener('mousedown', () => { S.mouse.down = true; Sound.unlock(); });
  window.addEventListener('mouseup', () => { S.mouse.down = false; });
  $('btn-help').onclick = () => { Sound.unlock(); S.mode === 'help' ? closeHelp() : showHelp(S.mode === 'flight' ? 'flight' : S.mode); };
  $('btn-pause').onclick = () => { if (S.mode === 'flight') showPause(); else if (S.mode === 'paused') resume(); };
  $('btn-mute').onclick = () => { Sound.unlock(); $('btn-mute').textContent = Sound.toggleMute() ? '🔇' : '🔊'; };

  // ---------- snapshot / screenshot hooks ----------
  function snapshot() {
    const pl = S.plane;
    return {
      mode: S.mode, mission: S.mission.id, missionName: S.mission.name, endless: S.endless, seedKey: S.seedKey,
      score: S.score, combo: S.combo, timer: Math.round(S.timer * 10) / 10,
      counts: { ...S.counts }, objectives: { ...S.objectives },
      hull: Math.ceil(pl.hull), maxHull: pl.maxHull, boost: Math.round(pl.boost),
      alt: Math.round(180 + pl.y * 980), spd: Math.round(190 + pl.throttle * 190 + planeDef().speed * 7),
      hdg: Math.round(((pl.hdg % 360) + 360) % 360), x: Math.round(pl.x * 100) / 100, y: Math.round(pl.y * 100) / 100,
      cargoStock: S.cargoStock, carrying: S.carrying, festival: S.festival, photos: S.photos,
      rolls: S.rolls, loops: S.loops, gateChain: S.gateChain, bestChain: S.bestChain,
      landing: S.landing, landingBonus: S.landingBonus, gold: save.gold, plane: save.plane,
      unlocked: save.unlocked, entities: S.entities.length, view: S.view,
      contracts: [...(save.contracts || [])], contractCount: (save.contracts || []).length,
      nextSlalom: S.nextSlalom, slalomQueue: [...S.slalomQueue], nearMiss: S.nearMiss,
      beamPhotos: S.beamPhotos, ferryDeck: S.ferryDeck,
      missionsTotal: MISSIONS.length,
      kinds: S.entities.reduce((a, e) => { a[e.kind] = (a[e.kind] || 0) + 1; return a; }, {}),
      result: S.result,
    };
  }
  function setupShot(name) {
    if (name === 'cover') {
      // Clean canyon cover: big chase aircraft, gold NEXT gate 4 ahead,
      // gate 5 behind it, ledge penguin, river + walls, big ALT/SPD/HDG.
      save.gold = Math.max(save.gold, 2450); save.plane = 'icewing';
      if (!save.owned.includes('icewing')) save.owned.push('icewing');
      save.contracts = [0, 1, 2, 4, 7, 8, 10];
      startMission(9); S.countdown = 0; S.cockpitInset = false;
      S.score = 14920; S.combo = 3.5; S.comboT = 99; S.timer = 118;
      S.counts = { rings: 3, drones: 4, fish: 6, cargo: 2, rescue: 2, gates: 2, slalom: 3, ferry: 0 };
      S.nextSlalom = 4; S.slalomQueue = [6, 7, 8]; S.nearMiss = 2;
      S.festival = 1; S.photos = 1; S.loops = 1; S.rolls = 1; S.carrying = 1; S.cargoStock = 4;
      S.plane.x = 0.1; S.plane.y = 0.5; S.plane.bank = -0.22;
      S.plane.hull = S.plane.maxHull - 10; S.plane.boost = 78;
      S.entities = [];
      const g4 = spawn('slalom', 340, -0.3, 0.6); g4.num = 4;
      const g5 = spawn('slalom', 680, 0.42, 0.46); g5.num = 5;
      spawn('floe', 175, 1.12);
      spawn('drone', 760, 0.55, 0.72);
      S.mouse.x = 760; S.mouse.y = 270;
      banner('🏁 GATE 4 NEXT!', 3);
      updateHud();
    } else if (name === 'missions') {
      save.gold = Math.max(save.gold, 2450); save.unlocked = 10;
      save.stars = { 1: 3, 2: 3, 3: 2, 4: 2, 5: 1, 6: 1, 7: 1, 8: 1, 9: 1 };
      save.contracts = [0, 1, 2, 4, 7, 8, 10];
      save.medals = ['festival', 'photo', 'loop', 'rescue', 'slalom', 'cargo', 'canyon'];
      showMissions();
    } else if (name === 'hangar') {
      save.gold = Math.max(save.gold, 2450); save.owned = ['cub', 'icewing', 'galaxy'];
      save.plane = 'icewing'; save.upgrades = { engine: 3, armor: 2, magnet: 2, winch: 3 };
      save.contracts = [0, 1, 2, 4, 7, 8, 10];
      showHangar();
    } else if (name === 'victory') {
      save.plane = 'icewing'; if (!save.owned.includes('icewing')) save.owned.push('icewing');
      startMission(10); S.countdown = 0;
      S.counts = { ...S.objectives }; S.score = 24180; S.combo = 4;
      S.festival = 4; S.photos = 5; S.loops = 3; S.rolls = 2; S.bestChain = 5; S.gateChain = 5;
      S.beamPhotos = 3; S.nearMiss = 0; S.ferryDeck = true;
      S.landing = true; S.landingBonus = 2350; S.plane.hull = S.plane.maxHull - 14;
      save.contracts = [0, 1, 2, 4, 7, 8, 10, 11];
      endMission(true, 'Beam photos taken and the crown is home on the Solstice ferry deck.');
    } else if (name === 'title') showTitle();
    render();
    return snapshot();
  }
  window.__gugu = {
    snapshot, setupShot, startMission, showTitle, showMissions, showHangar, showHelp, closeHelp,
    showPause, resume, dropCargo, rescueAction, barrelRoll, loopLoop, photoPass, startLanding, toggleView, earnContract,
    fire: () => { S.fireCd = 0; fire(); return snapshot(); },
    forceVictory() { S.score += 6000; S.landingBonus = Math.max(S.landingBonus, 1600); endMission(true, 'Objectives complete and the crown is home on the ice runway.'); return snapshot(); },
    forceDefeat() { S.plane.hull = 0; endMission(false, 'Hull destroyed — the patrol plane went down over the fjord.'); return snapshot(); },
    completeObjectives() { S.counts = { ...S.objectives }; maybeComplete(); return snapshot(); },
    spawnPad: (x = S.plane.x, z = 320) => { spawn('pad', z, x); return snapshot(); },
    spawnRescuePad: (x = S.plane.x, z = 320) => { spawn('rescuePad', z, x); return snapshot(); },
    spawnFloe: (x = S.plane.x, z = 320) => { spawn('floe', z, x); return snapshot(); },
    spawnGate: (x = S.plane.x, z = 320, y = S.plane.y) => { spawn('gate', z, x, y); return snapshot(); },
    spawnHamlet: (x = 0.7, z = 320) => { spawn('hamlet', z, x); return snapshot(); },
    spawnThermal: (x = S.plane.x, z = 140) => { spawn('thermal', z, x); return snapshot(); },
    spawnRing: (x = S.plane.x, z = 320, y = S.plane.y) => { spawn('ring', z, x, y); return snapshot(); },
    spawnDrone: (x = S.plane.x, z = 320, y = S.plane.y) => { spawn('drone', z, x, y); return snapshot(); },
    spawnSlalom: (num, x = S.plane.x, z = 320, y = S.plane.y) => { const e = spawn('slalom', z, x, y); e.num = num; return snapshot(); },
    spawnLighthouse: (x = -0.8, z = 420, aligned = true) => { S.entities.forEach((o) => { if (o.kind === 'lighthouse') o.beamLock = 0.05; }); const e = spawn('lighthouse', z, x); e.beamLock = aligned ? 0.5 : 0.05; return snapshot(); },
    spawnFerry: (x = 0, z = 500) => { spawn('ferry', z, x); return snapshot(); },
    setPlane: (x, y) => { S.plane.x = x; S.plane.y = y; return snapshot(); },
    setTimer: (s) => { S.timer = s; return snapshot(); },
    damage: (n) => { S.invulnT = 0; damage(n, 'TEST HIT'); return snapshot(); },
    giveGold: (n) => { save.gold += n; persist(); return snapshot(); },
    skipCountdown: () => { S.countdown = 0; return snapshot(); },
  };

  // ---------- main loop ----------
  function frame(ts) {
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    update(dt); render();
    requestAnimationFrame(frame);
  }
  showTitle();
  requestAnimationFrame(frame);
})();
