// Gugu Aurora Patrol — procedural canvas art. Aurora skies, parallax ridges,
// perspective terrain + ice runway, rings, storm gates, drones, spires, fish,
// cargo pads, thermals, lantern hamlets on named shores, rescue floes with
// stranded penguins, the LAND gate, and penguin-piloted aircraft with wingmen.
// No images: every pixel is drawn in code.
'use strict';
const Art = (() => {
  const TAU = Math.PI * 2;
  // Deterministic pseudo-random from an integer seed (stable scenery).
  const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // Label clamped inside the canvas so edge labels never clip off-screen.
  function labelIn(ctx, text, x, y, size, color = '#fff') {
    ctx.font = `1000 ${size}px "Segoe UI",system-ui,sans-serif`;
    const half = ctx.measureText(text).width / 2 + 8;
    label(ctx, text, Math.max(half, Math.min(ctx.canvas.width - half, x)), y, size, color);
  }
  function label(ctx, text, x, y, size, color = '#fff') {
    ctx.font = `1000 ${size}px "Segoe UI",system-ui,sans-serif`;
    ctx.textAlign = 'center'; ctx.lineWidth = Math.max(3, size / 6);
    ctx.strokeStyle = 'rgba(5,10,36,.85)'; ctx.strokeText(text, x, y);
    ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  function sky(ctx, W, H, pal, t, weather) {
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
    g.addColorStop(0, pal.skyTop); g.addColorStop(0.55, pal.skyMid); g.addColorStop(1, pal.skyBot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Stars (stronger on dark palettes)
    const dark = pal.aurora > 0.5 ? 150 : 45;
    for (let i = 0; i < dark; i++) {
      const x = rnd(i * 3 + 1) * W, y = rnd(i * 7 + 2) * H * 0.5;
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.4 + i));
      ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
    // Aurora ribbons
    if (pal.aurora > 0.05) {
      const cols = ['rgba(128,255,219,', 'rgba(76,201,240,', 'rgba(199,125,255,', 'rgba(255,143,171,'];
      for (let b = 0; b < 4; b++) {
        ctx.beginPath();
        for (let x = -40; x <= W + 40; x += 32) {
          const y = 66 + b * 36 + Math.sin(x * 0.004 + t * (0.5 + b * 0.13) + b * 1.7) * 30
                  + Math.sin(x * 0.011 - t * 0.8) * 12;
          x === -40 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        for (let x = W + 40; x >= -40; x -= 32) {
          const y = 118 + b * 36 + Math.sin(x * 0.004 + t * (0.5 + b * 0.13) + b * 1.7) * 30;
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        const ag = ctx.createLinearGradient(0, 20, 0, 250);
        ag.addColorStop(0, cols[b] + (0.52 * pal.aurora) + ')');
        ag.addColorStop(1, cols[b] + '0)');
        ctx.fillStyle = ag; ctx.fill();
      }
    }
    // Sun / moon with glow
    const sx = W * 0.78, sy = H * pal.sunY * 0.62;
    const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
    sg.addColorStop(0, pal.sun); sg.addColorStop(0.25, pal.sun + '88'); sg.addColorStop(1, 'transparent');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 130, 0, TAU); ctx.fill();
    ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, TAU); ctx.fill();
    if (pal.aurora > 0.5) { // moon craters
      ctx.fillStyle = 'rgba(120,140,190,.35)';
      [[-9, -6, 7], [10, 8, 5], [4, -13, 4]].forEach(([dx, dy, r]) => {
        ctx.beginPath(); ctx.arc(sx + dx, sy + dy, r, 0, TAU); ctx.fill();
      });
    }
    // Clouds
    ctx.fillStyle = 'rgba(255,255,255,.20)';
    for (let i = 0; i < 7; i++) {
      const cx = ((rnd(i * 13 + 5) * (W + 420) - t * (9 + i * 2)) % (W + 420) + W + 420) % (W + 420) - 210;
      const cy = 56 + rnd(i * 17 + 3) * 190, s = 0.7 + rnd(i * 19) * 1.1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 86 * s, 20 * s, 0, 0, TAU);
      ctx.ellipse(cx - 48 * s, cy + 7 * s, 52 * s, 15 * s, 0, 0, TAU);
      ctx.ellipse(cx + 52 * s, cy + 6 * s, 58 * s, 16 * s, 0, 0, TAU);
      ctx.fill();
    }
    if (weather === 'Blizzard' || weather === 'Light snow' || weather === 'Ashfall') {
      const n = weather === 'Blizzard' ? 210 : 95;
      ctx.fillStyle = weather === 'Ashfall' ? 'rgba(90,70,60,.75)' : 'rgba(255,255,255,.85)';
      for (let i = 0; i < n; i++) {
        const sp = weather === 'Blizzard' ? 340 : 150;
        const x = (rnd(i * 23 + 1) * W + t * (weather === 'Blizzard' ? 190 : 34) * (0.4 + rnd(i))) % W;
        const y = (rnd(i * 29 + 2) * H + t * sp * (0.5 + rnd(i * 3))) % H;
        ctx.beginPath(); ctx.arc(x, y, 1.4 + rnd(i * 5) * 2.4, 0, TAU); ctx.fill();
      }
    }
  }

  function ridge(ctx, W, horizon, base, amp, color, seed, scroll) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, horizon + 4);
    for (let x = 0; x <= W; x += 26) {
      const k = Math.floor((x + scroll) / 26);
      const y = base - (0.35 + rnd(seed + k) * 0.65) * amp - Math.sin((x + scroll) * 0.006 + seed) * amp * 0.22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, horizon + 4); ctx.closePath(); ctx.fill();
    // snow caps
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let x = 0; x <= W; x += 26) {
      const k = Math.floor((x + scroll) / 26), h = rnd(seed + k);
      if (h < 0.62) continue;
      const y = base - (0.35 + h * 0.65) * amp - Math.sin((x + scroll) * 0.006 + seed) * amp * 0.22;
      ctx.beginPath(); ctx.moveTo(x - 13, y + 15); ctx.lineTo(x, y); ctx.lineTo(x + 13, y + 15);
      ctx.lineTo(x + 4, y + 9); ctx.lineTo(x, y + 14); ctx.lineTo(x - 5, y + 9); ctx.closePath(); ctx.fill();
    }
  }

  // Perspective ground: horizon -> bottom, scrolling bands, fjord water sides,
  // centre ice runway with threshold + centreline, pines/rocks streaming past.
  function terrain(ctx, W, H, pal, t, dist, planeX, missionId) {
    const horizon = H * 0.565;
    if (missionId === 9) return canyonTerrain(ctx, W, H, pal, t, dist, planeX, horizon);
    if (missionId === 10) return nightSea(ctx, W, H, pal, t, dist, planeX, horizon);
    ridge(ctx, W, horizon, horizon + 6, 128, pal.far, 41, dist * 2.2);
    ridge(ctx, W, horizon, horizon + 10, 78, pal.near, 97, dist * 5.5);
    const g = ctx.createLinearGradient(0, horizon, 0, H);
    g.addColorStop(0, pal.ground2); g.addColorStop(0.35, pal.ground); g.addColorStop(1, pal.ground);
    ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
    const cx = W / 2 - planeX * 150;
    // scrolling transverse bands (speed sensation)
    for (let i = 0; i < 15; i++) {
      const p = ((i / 15) + (dist * 0.055) % (1 / 15) * 15 / 15) % 1;
      const y = horizon + Math.pow(p, 2.15) * (H - horizon);
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(0,20,50,.12)';
      ctx.fillRect(0, y, W, Math.max(1.5, p * p * 15));
    }
    // fjord water glitter at both shores
    ctx.fillStyle = 'rgba(76,201,240,.28)';
    ctx.beginPath(); ctx.moveTo(0, horizon); ctx.lineTo(cx - 430, horizon); ctx.lineTo(cx - 760, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W, horizon); ctx.lineTo(cx + 430, horizon); ctx.lineTo(cx + 760, H); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 46; i++) {
      const p = rnd(i * 31 + Math.floor(dist * 2));
      const y = horizon + Math.pow(rnd(i * 37 + 4), 1.7) * (H - horizon);
      const side = i % 2 ? 1 : -1;
      const x = cx + side * (470 + p * 520) + Math.sin(t * 3 + i) * 6;
      if (x > 0 && x < W) ctx.fillRect(x, y, 12 + p * 30, 2.4);
    }
    // ice runway strip down the middle
    const rwTop = 52, rwBot = 310;
    ctx.fillStyle = (missionId === 5 || missionId === 7) ? '#4a3a34' : '#d9edf7';
    ctx.beginPath();
    ctx.moveTo(cx - rwTop, horizon); ctx.lineTo(cx + rwTop, horizon);
    ctx.lineTo(cx + rwBot, H); ctx.lineTo(cx - rwBot, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - rwTop, horizon); ctx.lineTo(cx - rwBot, H);
    ctx.moveTo(cx + rwTop, horizon); ctx.lineTo(cx + rwBot, H); ctx.stroke();
    // centreline dashes + edge lights streaming toward camera
    for (let i = 0; i < 11; i++) {
      const p = ((i / 11) + (dist * 0.06) % 1) % 1;
      const y = horizon + Math.pow(p, 2.05) * (H - horizon);
      const wdt = 3 + p * p * 15, len = 5 + p * p * 42;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - wdt / 2, y, wdt, len);
      const edge = rwTop + (rwBot - rwTop) * Math.pow(p, 2.05);
      ctx.fillStyle = '#ffb703';
      ctx.beginPath(); ctx.arc(cx - edge, y + len / 2, 2 + p * 5, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + edge, y + len / 2, 2 + p * 5, 0, TAU); ctx.fill();
    }
    // pines / rocks at the shore lines
    for (let i = 0; i < 26; i++) {
      const seg = Math.floor(dist * 1.6) + i;
      const p = ((i / 26) + (dist * 0.0615) % 1) % 1;
      const y = horizon + Math.pow(p, 2.1) * (H - horizon);
      const side = rnd(seg * 3 + 1) > 0.5 ? 1 : -1;
      const x = cx + side * (150 + rnd(seg * 7 + 2) * 330) * (0.25 + p * 1.25);
      if (x < -40 || x > W + 40) continue;
      const s = 4 + p * p * 62;
      if (missionId === 5 || missionId === 7) {
        ctx.fillStyle = '#3d2a24';
        ctx.beginPath(); ctx.moveTo(x - s * .5, y); ctx.lineTo(x, y - s); ctx.lineTo(x + s * .5, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ff7b54'; ctx.beginPath(); ctx.arc(x, y - s * .72, s * .09, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = '#5a4030'; ctx.fillRect(x - s * .05, y - s * .22, s * .1, s * .22);
        ctx.fillStyle = missionId >= 4 ? '#123c33' : '#1d5c40';
        for (let k = 0; k < 3; k++) {
          const wdt = s * (0.62 - k * 0.15), yy = y - s * (0.18 + k * 0.27);
          ctx.beginPath(); ctx.moveTo(x - wdt / 2, yy); ctx.lineTo(x, yy - s * .42); ctx.lineTo(x + wdt / 2, yy); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.beginPath(); ctx.arc(x, y - s * 1.02, s * .09, 0, TAU); ctx.fill();
      }
    }
    return horizon;
  }

  function penguin(ctx, x, y, s, scarf = '#e63946', crown = false, wave = 0) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#17233b';
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 20, 0, 0, TAU); ctx.fill();          // body
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, 5, 9.5, 13.5, 0, 0, TAU); ctx.fill();      // belly
    ctx.fillStyle = '#17233b';
    ctx.beginPath(); ctx.arc(0, -19, 11, 0, TAU); ctx.fill();                  // head
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-4, -21, 3.4, 0, TAU); ctx.arc(4, -21, 3.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#101828';
    ctx.beginPath(); ctx.arc(-4, -21, 1.7, 0, TAU); ctx.arc(4, -21, 1.7, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.moveTo(-3.4, -16.5); ctx.lineTo(3.4, -16.5); ctx.lineTo(0, -12.6); ctx.closePath(); ctx.fill(); // beak
    ctx.fillStyle = scarf; ctx.fillRect(-10, -11, 20, 5.5);                    // scarf
    ctx.fillRect(6, -7, 5, 11 + Math.sin(wave) * 2);
    // flippers (one waves when wave != 0)
    ctx.fillStyle = '#17233b';
    ctx.save(); ctx.translate(-14, -4); ctx.rotate(0.5 + (wave ? Math.sin(wave * 9) * 0.75 - 0.9 : 0));
    ctx.beginPath(); ctx.ellipse(0, 8, 4.6, 11, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(14, -4); ctx.rotate(-0.5);
    ctx.beginPath(); ctx.ellipse(0, 8, 4.6, 11, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.ellipse(-6.5, 20, 6, 3, 0, 0, TAU); ctx.ellipse(6.5, 20, 6, 3, 0, 0, TAU); ctx.fill();
    if (crown) {
      ctx.fillStyle = '#ffcf56';
      ctx.beginPath();
      ctx.moveTo(-10, -27); ctx.lineTo(-10, -36); ctx.lineTo(-4.5, -30); ctx.lineTo(0, -39);
      ctx.lineTo(4.5, -30); ctx.lineTo(10, -36); ctx.lineTo(10, -27); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(0, -30.5, 2.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // Chase-view aircraft: big wings, tail, canopy with crowned penguin pilot,
  // spinning prop disc / jet glow, nav lights, rescue net when carrying.
  function plane(ctx, x, y, s, def, bank, rollAngle, opts = {}) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(bank + rollAngle);
    if (opts.loopScaleY !== undefined) ctx.scale(1, opts.loopScaleY);
    ctx.scale(s, s);
    // engine glow / prop blur
    const glow = ctx.createRadialGradient(0, 16, 2, 0, 16, 44);
    glow.addColorStop(0, 'rgba(255,207,86,.75)'); glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 16, 44, 0, TAU); ctx.fill();
    // main wing
    ctx.fillStyle = def.wing;
    ctx.beginPath();
    ctx.moveTo(-118, 16); ctx.lineTo(-26, -4); ctx.lineTo(26, -4); ctx.lineTo(118, 16);
    ctx.lineTo(104, 30); ctx.lineTo(24, 14); ctx.lineTo(-24, 14); ctx.lineTo(-104, 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.trim;
    ctx.fillRect(-118, 14, 26, 8); ctx.fillRect(92, 14, 26, 8);
    // nav lights
    ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(-114, 20, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2eff8f'; ctx.beginPath(); ctx.arc(114, 20, 5, 0, TAU); ctx.fill();
    // tailplane + fin
    ctx.fillStyle = def.wing;
    ctx.beginPath(); ctx.moveTo(-46, 44); ctx.lineTo(0, 34); ctx.lineTo(46, 44); ctx.lineTo(38, 54); ctx.lineTo(-38, 54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.body;
    ctx.beginPath(); ctx.moveTo(-7, 48); ctx.lineTo(0, 8); ctx.lineTo(7, 48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.trim; ctx.font = '1000 17px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('♛', 0, 34);
    // fuselage
    const fg = ctx.createLinearGradient(-24, 0, 24, 0);
    fg.addColorStop(0, def.body); fg.addColorStop(0.5, '#ffffff'); fg.addColorStop(0.52, def.body); fg.addColorStop(1, def.body);
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(0, 4, 27, 45, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = def.trim; ctx.fillRect(-25, 26, 50, 8);
    // canopy + pilot
    ctx.fillStyle = def.canopy;
    ctx.beginPath(); ctx.ellipse(0, -20, 17, 21, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; ctx.stroke();
    penguin(ctx, 0, -18, 0.62, opts.scarf || '#e63946', opts.crown !== false, 0);
    // nose + prop
    ctx.fillStyle = def.trim; ctx.beginPath(); ctx.arc(0, -46, 8, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(230,245,255,.55)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, -48, 40, 7, (opts.t || 0) * 0.0, 0, TAU); ctx.stroke();
    if (opts.carrying) { // rescue net with passenger under the belly
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-16, 40); ctx.lineTo(0, 66); ctx.lineTo(16, 40); ctx.stroke();
      penguin(ctx, 0, 58, 0.52, '#2ec4b6', false, (opts.t || 0) * 2);
    }
    if (opts.invuln) {
      ctx.strokeStyle = 'rgba(128,255,219,.8)'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(0, 4, 128, 62, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    if (opts.name) label(ctx, opts.name, x, y + 92 * s, Math.max(13, 19 * s), '#ffe9a8');
  }

  function ring(ctx, x, y, r, t, done) {
    if (r < 3) return;
    ctx.save(); ctx.translate(x, y);
    const pulse = 1 + Math.sin(t * 4) * 0.035; ctx.scale(pulse, pulse);
    ctx.lineWidth = Math.max(3, r * 0.13);
    ctx.strokeStyle = done ? 'rgba(46,204,113,.9)' : '#ffb703';
    ctx.shadowColor = done ? '#2ecc71' : '#ffb703'; ctx.shadowBlur = r * 0.35;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1.6, r * 0.045);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, TAU); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = t * 1.6 + i * TAU / 8;
      ctx.fillStyle = i % 2 ? '#fff' : '#ff8fab';
      ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(2, r * 0.07), 0, TAU); ctx.fill();
    }
    if (r > 26) label(ctx, done ? '✓' : '⭕', 0, r * 0.16, r * 0.44, '#fff');
    ctx.restore();
  }

  // Paired storm-gate pylons with a glowing slalom arch between them.
  function stormGate(ctx, x, y, r, t, chain, passed) {
    if (r < 4) return;
    ctx.save(); ctx.translate(x, y);
    const col = passed ? '#2ecc71' : '#c77dff';
    ctx.shadowColor = col; ctx.shadowBlur = r * 0.4;
    ctx.lineWidth = Math.max(3, r * 0.11); ctx.strokeStyle = col;
    ctx.beginPath(); ctx.arc(0, 0, r, Math.PI, TAU); ctx.stroke(); // arch
    ctx.shadowBlur = 0;
    [-1, 1].forEach((side) => {
      const px = side * r;
      const pg = ctx.createLinearGradient(px - r * .12, 0, px + r * .12, 0);
      pg.addColorStop(0, '#241547'); pg.addColorStop(0.5, col); pg.addColorStop(1, '#241547');
      ctx.fillStyle = pg;
      ctx.fillRect(px - r * 0.11, -r * 0.1, r * 0.22, r * 1.55);
      ctx.fillStyle = Math.sin(t * 7 + side) > 0 ? '#ffe9a8' : '#ff3355';
      ctx.beginPath(); ctx.arc(px, -r * 0.16, Math.max(2.5, r * 0.11), 0, TAU); ctx.fill();
      // lightning chevrons down the pylon
      ctx.fillStyle = '#fff';
      for (let k = 0; k < 3; k++) {
        const yy = r * (0.18 + k * 0.42);
        ctx.beginPath();
        ctx.moveTo(px + r * .07, yy); ctx.lineTo(px - r * .08, yy + r * .2); ctx.lineTo(px + r * .01, yy + r * .2);
        ctx.lineTo(px - r * .07, yy + r * .4); ctx.lineTo(px + r * .09, yy + r * .16); ctx.lineTo(px, yy + r * .16);
        ctx.closePath(); ctx.fill();
      }
    });
    if (r > 62) {
      label(ctx, passed ? '✓ GATE' : '⛩ STORM GATE', Math.max(-x + 120, Math.min(1280 - x - 120, 0)), -r - 12, Math.min(30, r * 0.34), passed ? '#a7f36d' : '#e0aaff');
      if (chain > 1 && !passed && r > 95) label(ctx, 'CHAIN ×' + chain, 0, r * 0.3, Math.min(26, r * 0.3), '#ffe9a8');
    }
    ctx.restore();
  }

  function drone(ctx, x, y, s, t, hp, maxHp, elite) {
    if (s < 0.04) return;
    ctx.save(); ctx.translate(x, y + Math.sin(t * 5 + x) * 4 * s); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,51,85,.28)';
    ctx.beginPath(); ctx.arc(0, 0, 52, 0, TAU); ctx.fill();
    // rotor arms
    ctx.strokeStyle = '#2b2d42'; ctx.lineWidth = 7;
    [[-42, -20], [42, -20], [-42, 20], [42, 20]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(dx, dy); ctx.stroke();
      ctx.fillStyle = 'rgba(220,240,255,.55)';
      ctx.beginPath(); ctx.ellipse(dx, dy, 19, 5.5, t * 9 + dx, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff3355'; ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, TAU); ctx.fill();
    });
    const bg = ctx.createRadialGradient(-8, -10, 4, 0, 0, 42);
    bg.addColorStop(0, elite ? '#7b2cbf' : '#5a189a'); bg.addColorStop(1, '#1c1033');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.ellipse(0, 0, 36, 27, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 3; ctx.stroke();
    // angry eye
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -2, 14, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff1744'; ctx.beginPath(); ctx.arc(Math.sin(t * 3) * 4, -2, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#20060d'; ctx.beginPath(); ctx.arc(Math.sin(t * 3) * 4, -2, 3.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#20060d'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(-15, -17); ctx.lineTo(-3, -11); ctx.moveTo(15, -17); ctx.lineTo(3, -11); ctx.stroke();
    ctx.fillStyle = '#ffcf56'; ctx.font = '1000 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(elite ? '👑' : '🌀', 0, 24);
    ctx.restore();
    if (s > 0.32 && maxHp > 1) { // hp pips
      for (let i = 0; i < maxHp; i++) {
        ctx.fillStyle = i < hp ? '#ff3355' : 'rgba(255,255,255,.3)';
        ctx.fillRect(x - maxHp * 9 + i * 18, y - 52 * s, 14, 6);
      }
    }
  }

  function fish(ctx, x, y, s, t) {
    if (s < 0.05) return;
    ctx.save(); ctx.translate(x, y + Math.sin(t * 4 + x * 0.05) * 6 * s);
    ctx.rotate(Math.sin(t * 4 + x * 0.05) * 0.14); ctx.scale(s, s);
    ctx.shadowColor = '#ffb703'; ctx.shadowBlur = 16;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 13, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-40, -15); ctx.lineTo(-40, 15); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.ellipse(2, 2, 15, 7, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(15, -4, 5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#10203c'; ctx.beginPath(); ctx.arc(16, -4, 2.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(6, 0, 10, -1.1, 1.1); ctx.stroke();
    ctx.restore();
  }

  function pad(ctx, x, y, s, t, kind) { // cargo / rescue delivery pad, ground ellipse
    if (s < 0.04) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s * 0.42);
    const col = kind === 'rescue' ? '#2ec4b6' : '#2ecc71';
    ctx.fillStyle = 'rgba(6,40,26,.85)';
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, TAU); ctx.fill();
    ctx.lineWidth = 9; ctx.strokeStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(0, 0, 68, 0, TAU); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.setLineDash([16, 12]); ctx.lineDashOffset = -t * 60;
    ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
    if (s > 0.3) labelIn(ctx, kind === 'rescue' ? '🐧 RESCUE PAD — B' : '📦 DROP PAD — C', x, y - 52 * s, Math.min(30, 34 * s), kind === 'rescue' ? '#80ffdb' : '#a7f36d');
    // approach strobes chasing toward the pad
    for (let i = 1; i <= 3; i++) {
      ctx.fillStyle = Math.sin(t * 9 - i * 1.6) > 0 ? '#ffe9a8' : 'rgba(255,233,168,.25)';
      ctx.beginPath(); ctx.arc(x, y + i * 26 * s, Math.max(2, 6 * s), 0, TAU); ctx.fill();
    }
  }

  function thermal(ctx, x, yBase, s, t) {
    if (s < 0.04) return;
    ctx.save(); ctx.translate(x, yBase);
    const wdt = 62 * s, hgt = 330 * s;
    const g = ctx.createLinearGradient(0, 0, 0, -hgt);
    g.addColorStop(0, 'rgba(128,255,219,.34)'); g.addColorStop(1, 'rgba(128,255,219,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-wdt, 0); ctx.lineTo(-wdt * 0.55, -hgt); ctx.lineTo(wdt * 0.55, -hgt); ctx.lineTo(wdt, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(220,255,246,.8)'; ctx.lineWidth = Math.max(1.6, 3 * s);
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 22; i++) {
        const p = i / 22, yy = -p * hgt;
        const xx = Math.sin(p * 9 - t * 5 + k * 2.1) * wdt * (1 - p * 0.42);
        i === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    if (s > 0.3) label(ctx, '🌪 THERMAL', Math.max(-x + 300, Math.min(1280 - x - 110, 0)), -hgt - 10, Math.min(26, 30 * s), '#80ffdb');
    ctx.restore();
  }

  function spire(ctx, x, yBase, s, volcanic) {
    if (s < 0.04) return;
    ctx.save(); ctx.translate(x, yBase); ctx.scale(s, s);
    const g = ctx.createLinearGradient(-34, 0, 34, 0);
    if (volcanic) { g.addColorStop(0, '#2e1a16'); g.addColorStop(0.5, '#6e4034'); g.addColorStop(1, '#241210'); }
    else { g.addColorStop(0, '#7fb6d9'); g.addColorStop(0.5, '#eaf6ff'); g.addColorStop(1, '#5b93bd'); }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-36, 0); ctx.lineTo(-15, -118); ctx.lineTo(-4, -196); ctx.lineTo(7, -150);
    ctx.lineTo(19, -104); ctx.lineTo(36, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-4, -196); ctx.lineTo(2, -60); ctx.stroke();
    ctx.fillStyle = volcanic ? '#ff7b54' : '#ffffff';
    ctx.beginPath(); ctx.arc(-4, -196, 6, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // Lantern hamlet: snow-roof houses, lit windows, lantern strings, strobes,
  // named shore sign. Ground-anchored at (x, yBase), scale s.
  function hamlet(ctx, x, yBase, s, t, name, shore, seed) {
    if (s < 0.03) return;
    ctx.save(); ctx.translate(x, yBase); ctx.scale(s, s);
    const wallCols = ['#8a4b3a', '#38618c', '#6a4c93', '#2a7f62', '#9c6644'];
    for (let i = 0; i < 6; i++) {
      const hx = -150 + i * 58 + (rnd(seed + i) - 0.5) * 16;
      const hh = 44 + rnd(seed + i * 3) * 34, hw = 46;
      ctx.fillStyle = wallCols[(seed + i) % wallCols.length];
      ctx.fillRect(hx - hw / 2, -hh, hw, hh);
      ctx.fillStyle = '#f4f9ff'; // snow roof
      ctx.beginPath(); ctx.moveTo(hx - hw / 2 - 7, -hh); ctx.lineTo(hx, -hh - 26); ctx.lineTo(hx + hw / 2 + 7, -hh); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a4030'; ctx.fillRect(hx + 9, -hh - 20, 8, 16); // chimney
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.beginPath(); ctx.arc(hx + 13 + Math.sin(t * 2 + i) * 3, -hh - 30 - (t * 14 + i * 9) % 26, 6, 0, TAU); ctx.fill();
      // lit windows
      for (let wy = 0; wy < 2; wy++) for (let wx = 0; wx < 2; wx++) {
        ctx.fillStyle = rnd(seed + i * 11 + wy * 3 + wx) > 0.25 ? '#ffd166' : '#26405e';
        ctx.fillRect(hx - 15 + wx * 19, -hh + 10 + wy * 20, 11, 13);
      }
      ctx.fillStyle = '#3a2a20'; ctx.fillRect(hx - 6, -20, 12, 20);
    }
    // lantern strings between poles
    const cols = ['#ff5d8f', '#ffb703', '#80ffdb', '#4cc9f0', '#c77dff', '#ff8fab'];
    for (let str = 0; str < 2; str++) {
      const y0 = -96 - str * 26;
      ctx.strokeStyle = 'rgba(20,20,40,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-185, y0);
      ctx.quadraticCurveTo(0, y0 + 34, 185, y0); ctx.stroke();
      for (let i = 0; i <= 12; i++) {
        const p = i / 12, lx = -185 + p * 370;
        const ly = y0 + Math.sin(p * Math.PI) * 26 + 8;
        const c = cols[(i + str * 2 + seed) % cols.length];
        ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 13;
        ctx.beginPath(); ctx.ellipse(lx, ly, 7.5, 9.5, 0, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffe9a8'; ctx.fillRect(lx - 2.5, ly - 12, 5, 3.5);
      }
    }
    // approach strobes
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = Math.sin(t * 10 - i * 1.7) > 0.2 ? '#ffffff' : 'rgba(255,255,255,.25)';
      ctx.beginPath(); ctx.arc(-150 + i * 100, -6, 5.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
    if (s > 0.34) {
      labelIn(ctx, '🏮 ' + name, x, yBase - 162 * s, Math.min(32, 36 * s), '#ffe9a8');
      labelIn(ctx, shore, x, yBase - 130 * s, Math.min(22, 24 * s), '#bfe9ff');
    }
  }

  // Stranded penguin on a cracking ice floe, waving for rescue.
  function floe(ctx, x, y, s, t, rescued) {
    if (s < 0.04) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s * 0.5);
    ctx.fillStyle = '#cfeaff';
    ctx.beginPath();
    const pts = [[-88, 6], [-58, -22], [-12, -32], [42, -26], [86, -4], [64, 22], [8, 30], [-52, 24]];
    pts.forEach(([px, py], i) => i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7fb6d9'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(70,130,180,.7)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-60, 4); ctx.lineTo(-18, -6); ctx.lineTo(24, 8); ctx.lineTo(62, -2); ctx.stroke();
    ctx.restore();
    if (!rescued) {
      penguin(ctx, x, y - 30 * s, Math.max(0.3, s * 0.95), '#ff5d8f', false, t);
      if (s > 0.3) {
        label(ctx, '🐧 HELP! — fly low + B', x, y - 104 * s, Math.min(30, 34 * s), '#ffd6e8');
        ctx.fillStyle = Math.sin(t * 8) > 0 ? '#ff5d8f' : '#fff';
        ctx.beginPath(); ctx.arc(x + 44 * s, y - 78 * s, Math.max(3, 7 * s), 0, TAU); ctx.fill();
      }
    }
  }

  function landGate(ctx, x, y, r, t) {
    if (r < 4) return;
    ctx.save(); ctx.translate(x, y);
    ctx.lineWidth = Math.max(4, r * 0.12); ctx.strokeStyle = '#ffffff';
    ctx.shadowColor = '#ffb703'; ctx.shadowBlur = r * 0.45;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = Math.max(2.5, r * 0.06);
    ctx.setLineDash([r * 0.22, r * 0.14]); ctx.lineDashOffset = -t * r * 1.4;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 10; i++) {
      const a = i * TAU / 10;
      ctx.fillStyle = Math.sin(t * 9 - i * 1.4) > 0 ? '#ffb703' : '#fff';
      ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(2.5, r * 0.075), 0, TAU); ctx.fill();
    }
    if (r > 26) {
      label(ctx, '🛬 LAND', 0, -r * 0.08, Math.min(44, r * 0.42), '#ffe9a8');
      label(ctx, 'LOW + CENTRED', 0, r * 0.34, Math.min(24, r * 0.24), '#fff');
    }
    ctx.restore();
  }

  function crate(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 3) * 0.1);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, -26, 30, Math.PI, TAU); ctx.stroke(); // parachute
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath(); ctx.arc(0, -26, 30, Math.PI, TAU); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a4030';
    ctx.beginPath(); ctx.moveTo(-29, -26); ctx.lineTo(-11, 2); ctx.moveTo(29, -26); ctx.lineTo(11, 2); ctx.moveTo(0, -56); ctx.lineTo(0, 2); ctx.stroke();
    ctx.fillStyle = '#b07d4f'; ctx.fillRect(-15, 2, 30, 26);
    ctx.strokeStyle = '#7a5228'; ctx.lineWidth = 3; ctx.strokeRect(-15, 2, 30, 26);
    ctx.beginPath(); ctx.moveTo(-15, 2); ctx.lineTo(15, 28); ctx.moveTo(15, 2); ctx.lineTo(-15, 28); ctx.stroke();
    ctx.font = '17px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🐟', 0, 21);
    ctx.restore();
  }



  // Canyon Rescue Run: stratified rock walls closing in left + right,
  // a turquoise river winding along the canyon floor far below.
  function canyonTerrain(ctx, W, H, pal, t, dist, planeX, horizon) {
    ridge(ctx, W, horizon, horizon + 4, 92, pal.far, 53, dist * 2);
    const cx = W / 2 - planeX * 130;
    // canyon floor
    const g = ctx.createLinearGradient(0, horizon, 0, H);
    g.addColorStop(0, '#7a5236'); g.addColorStop(1, '#a06844');
    ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
    // winding river on the floor
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const p = i / 24, y = horizon + Math.pow(p, 1.8) * (H - horizon);
      const x = cx + Math.sin(p * 5.2 - dist * 0.55) * (26 + p * 150);
      const wdt = 7 + p * p * 118;
      i === 0 ? ctx.moveTo(x - wdt, y) : ctx.lineTo(x - wdt, y);
    }
    for (let i = 24; i >= 0; i--) {
      const p = i / 24, y = horizon + Math.pow(p, 1.8) * (H - horizon);
      const x = cx + Math.sin(p * 5.2 - dist * 0.55) * (26 + p * 150);
      ctx.lineTo(x + 7 + p * p * 118, y);
    }
    ctx.closePath();
    const rg = ctx.createLinearGradient(0, horizon, 0, H);
    rg.addColorStop(0, '#3fa8c9'); rg.addColorStop(1, '#1f7fa8');
    ctx.fillStyle = rg; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.65)';
    for (let i = 0; i < 30; i++) {
      const p = rnd(i * 31 + Math.floor(dist * 2));
      const y = horizon + Math.pow(rnd(i * 37 + 4), 1.6) * (H - horizon);
      const x = cx + Math.sin(Math.pow((y - horizon) / (H - horizon), 0.55) * 5.2 - dist * 0.55) * 120 + (p - .5) * 150;
      if (x > 0 && x < W) ctx.fillRect(x, y, 14 + p * 34, 2.6);
    }
    // stratified walls: layered strata bands converging to the horizon gap
    const strata = ['#8a4b32', '#b06a3e', '#7a4030', '#c07f4a', '#93552f', '#a86238'];
    for (const side of [-1, 1]) {
      for (let band = 0; band < 6; band++) {
        const topIn = 118 + band * 30, botIn = 330 + band * 105;
        ctx.fillStyle = strata[band];
        ctx.beginPath();
        ctx.moveTo(side < 0 ? 0 : W, horizon - 150 + band * 44);
        // jagged inner cliff edge streaming past
        for (let i = 0; i <= 8; i++) {
          const p = i / 8;
          const seg = Math.floor(dist * 1.4) + i * 3 + band * 17;
          const jag = (rnd(seg) - .5) * 46 * p;
          const x = cx + side * (topIn + (botIn - topIn) * Math.pow(p, 1.7)) + jag;
          const y = horizon - 128 + band * 40 + Math.pow(p, 1.55) * (H - horizon + 128 - band * 40);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(side < 0 ? 0 : W, H);
        ctx.closePath(); ctx.fill();
      }
      // sunlit rim + shadowed ledges with tiny pines
      ctx.strokeStyle = 'rgba(255,217,160,.85)'; ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const p = i / 8;
        const x = cx + side * (118 + 212 * Math.pow(p, 1.7));
        const y = horizon - 128 + Math.pow(p, 1.55) * (H - horizon + 128);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const p = ((i / 9) + (dist * 0.05) % 1) % 1;
        const y = horizon + Math.pow(p, 1.9) * (H - horizon) - 30 * p;
        const x = cx + side * (170 + 300 * Math.pow(p, 1.7) + rnd(i * 7 + side) * 60);
        if (x < -30 || x > W + 30) continue;
        const sz = 5 + p * p * 44;
        ctx.fillStyle = '#1d5c40';
        ctx.beginPath(); ctx.moveTo(x - sz * .4, y); ctx.lineTo(x, y - sz); ctx.lineTo(x + sz * .4, y); ctx.closePath(); ctx.fill();
      }
    }
    return horizon;
  }

  // Solstice Night Ferry: moonlit sea, silver moon-path, dark headlands.
  function nightSea(ctx, W, H, pal, t, dist, planeX, horizon) {
    ridge(ctx, W, horizon, horizon + 4, 84, pal.far, 71, dist * 2);
    const cx = W / 2 - planeX * 130;
    const g = ctx.createLinearGradient(0, horizon, 0, H);
    g.addColorStop(0, '#16406e'); g.addColorStop(1, '#081f3a');
    ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
    // moon glitter path
    for (let i = 0; i < 70; i++) {
      const p = Math.pow(rnd(i * 41 + Math.floor(dist * 1.5)), 1.4);
      const y = horizon + p * (H - horizon);
      const spread = 26 + p * 230;
      const x = cx + 190 * (1 - p * .4) + (rnd(i * 43 + 2) - .5) * spread * 2 + Math.sin(t * 2.4 + i) * 5;
      ctx.fillStyle = `rgba(230,242,255,${0.25 + p * 0.6})`;
      ctx.fillRect(x, y, 10 + p * 42, 2.4);
    }
    // wave bands streaming past
    for (let i = 0; i < 13; i++) {
      const p = ((i / 13) + (dist * 0.05) % 1) % 1;
      const y = horizon + Math.pow(p, 2.1) * (H - horizon);
      ctx.fillStyle = i % 2 ? 'rgba(160,210,255,.10)' : 'rgba(0,10,30,.16)';
      ctx.fillRect(0, y, W, Math.max(1.5, p * p * 13));
    }
    // dark rocky headlands both sides
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#0a1730';
      ctx.beginPath();
      ctx.moveTo(side < 0 ? 0 : W, horizon - 26);
      for (let i = 0; i <= 7; i++) {
        const p = i / 7;
        const x = cx + side * (360 + 330 * Math.pow(p, 1.8)) + (rnd(i * 13 + side * 5) - .5) * 40 * p;
        const y = horizon - 20 + Math.pow(p, 1.6) * (H - horizon + 20);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(side < 0 ? 0 : W, H); ctx.closePath(); ctx.fill();
    }
    return horizon;
  }

  // Numbered slalom gate: gold + pulsing when it is the NEXT gate in order,
  // dim blue when upcoming, green tick when threaded, red X flash out of order.
  function slalomGate(ctx, x, y, r, t, num, state) {
    if (r < 4) return;
    ctx.save(); ctx.translate(x, y);
    const col = state === 'next' ? '#ffb703' : state === 'done' ? '#2ecc71' : state === 'wrong' ? '#ff3355' : '#4cc9f0';
    const pulse = state === 'next' ? 1 + Math.sin(t * 6) * 0.05 : 1;
    ctx.scale(pulse, pulse);
    ctx.globalAlpha = state === 'upcoming' ? 0.75 : 1;
    // paired poles down to the canyon floor / sea
    [-1, 1].forEach((side) => {
      const px = side * r * 0.92;
      const pg = ctx.createLinearGradient(px - r * .1, 0, px + r * .1, 0);
      pg.addColorStop(0, '#241a10'); pg.addColorStop(0.5, col); pg.addColorStop(1, '#241a10');
      ctx.fillStyle = pg;
      ctx.fillRect(px - r * 0.09, -r * 0.55, r * 0.18, r * 2.1);
      // chevron flags
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = k % 2 ? '#fff' : col;
        const yy = -r * 0.3 + k * r * 0.52;
        ctx.beginPath();
        ctx.moveTo(px, yy); ctx.lineTo(px - side * r * 0.34, yy + r * 0.16); ctx.lineTo(px, yy + r * 0.32);
        ctx.closePath(); ctx.fill();
      }
    });
    ctx.lineWidth = Math.max(4, r * 0.14); ctx.strokeStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = state === 'next' ? r * 0.55 : r * 0.22;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(2, r * 0.05);
    ctx.setLineDash([r * 0.2, r * 0.13]); ctx.lineDashOffset = -t * r * (state === 'next' ? 1.6 : 0.5);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    // big number disc
    ctx.fillStyle = state === 'next' ? '#ffb703' : 'rgba(8,18,44,.92)';
    ctx.beginPath(); ctx.arc(0, -r * 1.18, Math.max(13, r * 0.34), 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    label(ctx, state === 'done' ? '✓' : String(num), 0, -r * 1.18 + Math.max(13, r * 0.34) * 0.36,
      Math.max(20, r * 0.46), state === 'next' ? '#10203c' : '#fff');
    ctx.restore();
  }

  // Lighthouse on a rock: striped tower, rotating twin beams. beamPhase 0..1;
  // the beam sweeps across the flight path when phase is near 0.5 (aligned).
  function lighthouse(ctx, x, yBase, s, t, beamPhase, aligned) {
    if (s < 0.04) return;
    // beams first (behind tower), sweeping with phase
    const sweep = (beamPhase - 0.5) * 2;              // -1..1
    const lampY = yBase - 215 * s;
    for (const dir of [-1, 1]) {
      const ang = dir > 0 ? sweep * 0.5 : Math.PI + sweep * 0.5;
      const len = 560 * s;
      const ex = x + Math.cos(ang) * len, ey = lampY + Math.sin(ang) * len * 0.32 - 30 * s;
      const bg = ctx.createLinearGradient(x, lampY, ex, ey);
      bg.addColorStop(0, aligned ? 'rgba(255,240,180,.85)' : 'rgba(255,233,168,.5)');
      bg.addColorStop(1, 'rgba(255,233,168,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(x, lampY - 13 * s); ctx.lineTo(ex, ey - 52 * s); ctx.lineTo(ex, ey + 52 * s); ctx.lineTo(x, lampY + 13 * s);
      ctx.closePath(); ctx.fill();
    }
    ctx.save(); ctx.translate(x, yBase); ctx.scale(s, s);
    // rock
    ctx.fillStyle = '#16263f';
    ctx.beginPath(); ctx.moveTo(-95, 0); ctx.lineTo(-48, -52); ctx.lineTo(38, -60); ctx.lineTo(95, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath(); ctx.ellipse(0, -2, 88, 9, 0, 0, TAU); ctx.fill();
    // striped tower
    for (let i = 0; i < 5; i++) {
      const wdt = 46 - i * 4.5, yy = -52 - i * 31;
      ctx.fillStyle = i % 2 ? '#f4f1de' : '#e63946';
      ctx.beginPath();
      ctx.moveTo(-wdt / 2, yy); ctx.lineTo(wdt / 2, yy); ctx.lineTo((wdt - 4.5) / 2, yy - 31); ctx.lineTo(-(wdt - 4.5) / 2, yy - 31);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) ctx.fillRect(-6, -86 - i * 46, 12, 15);
    // gallery + lamp room
    ctx.fillStyle = '#10203c'; ctx.fillRect(-27, -216, 54, 10);
    const lg = ctx.createRadialGradient(0, -228, 3, 0, -228, 46);
    lg.addColorStop(0, '#fffbe8'); lg.addColorStop(0.35, 'rgba(255,233,168,.95)'); lg.addColorStop(1, 'transparent');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(0, -228, 46, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-14, -242, 28, 27);
    ctx.strokeStyle = '#10203c'; ctx.lineWidth = 3; ctx.strokeRect(-14, -242, 28, 27);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(-21, -242); ctx.lineTo(0, -266); ctx.lineTo(21, -242); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (s > 0.34) labelIn(ctx, aligned ? '🔦 BEAM ON YOU — V PHOTO!' : '🔦 LIGHTHOUSE', x, yBase - 292 * s, Math.min(30, 34 * s), aligned ? '#ffe9a8' : '#bfe9ff');
  }

  // Lit night ferry below: hull, lit decks, funnel, wake, deck landing pad.
  function ferry(ctx, x, y, s, t, landingPad) {
    if (s < 0.04) return;
    ctx.save(); ctx.translate(x, y + Math.sin(t * 1.6) * 3 * s); ctx.scale(s, s);
    // wake
    ctx.fillStyle = 'rgba(200,230,255,.35)';
    ctx.beginPath(); ctx.moveTo(-190, 26); ctx.lineTo(-330, 52); ctx.lineTo(-330, 30); ctx.lineTo(-185, 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(190, 26); ctx.lineTo(330, 52); ctx.lineTo(330, 30); ctx.lineTo(185, 12); ctx.closePath(); ctx.fill();
    // hull
    const hg = ctx.createLinearGradient(0, -30, 0, 40);
    hg.addColorStop(0, '#274b7a'); hg.addColorStop(1, '#0d2140');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(-215, -6); ctx.lineTo(215, -6); ctx.lineTo(178, 38); ctx.lineTo(-168, 38); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.fillRect(-215, -12, 430, 7);
    // portholes
    for (let i = 0; i < 13; i++) {
      ctx.fillStyle = i % 3 ? '#ffd166' : '#fff3c4';
      ctx.beginPath(); ctx.arc(-180 + i * 30, 14, 6, 0, TAU); ctx.fill();
    }
    // decks with lit windows
    const decks = [[-170, -52, 340, 42], [-132, -92, 264, 40], [-88, -126, 176, 34]];
    decks.forEach(([dx, dy, dw, dh], di) => {
      ctx.fillStyle = di === 2 ? '#e8f2fb' : '#d7e6f5';
      ctx.fillRect(dx, dy, dw, dh);
      ctx.fillStyle = '#ffb703'; ctx.fillRect(dx, dy, dw, 5);
      for (let i = 0; i < Math.floor(dw / 30); i++) {
        ctx.fillStyle = (i + di) % 4 ? '#ffd166' : '#7fb6d9';
        ctx.fillRect(dx + 12 + i * 30, dy + 13, 17, 15);
      }
    });
    // funnel + smoke, mast + flag
    ctx.fillStyle = '#e63946'; ctx.fillRect(96, -168, 34, 48);
    ctx.fillStyle = '#10203c'; ctx.fillRect(96, -168, 34, 11);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(113 + Math.sin(t * 2 + i) * 7 + i * 13, -182 - i * 17 - (t * 16) % 17, 9 + i * 4, 0, TAU); ctx.fill();
    }
    ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-150, -52); ctx.lineTo(-150, -158); ctx.stroke();
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.moveTo(-150, -158); ctx.lineTo(-112, -148 + Math.sin(t * 7) * 4); ctx.lineTo(-150, -138); ctx.closePath(); ctx.fill();
    ctx.fillStyle = Math.sin(t * 6) > 0 ? '#fff' : '#ffb703';
    ctx.beginPath(); ctx.arc(-150, -162, 6, 0, TAU); ctx.fill();
    // string lights along the top deck
    const cols = ['#ff5d8f', '#ffb703', '#80ffdb', '#4cc9f0', '#c77dff'];
    for (let i = 0; i <= 16; i++) {
      const lx = -168 + i * 21, ly = -58 + Math.sin(i / 16 * Math.PI) * 13;
      ctx.fillStyle = cols[i % cols.length]; ctx.shadowColor = cols[i % cols.length]; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(lx, ly, 4.6, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    }
    // deck landing pad (finale)
    if (landingPad) {
      ctx.save(); ctx.translate(-30, -140); ctx.scale(1, 0.34);
      ctx.fillStyle = 'rgba(6,40,26,.9)';
      ctx.beginPath(); ctx.arc(0, 0, 86, 0, TAU); ctx.fill();
      ctx.lineWidth = 10; ctx.strokeStyle = '#2eff8f'; ctx.shadowColor = '#2eff8f'; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.arc(0, 0, 78, 0, TAU); ctx.stroke(); ctx.shadowBlur = 0;
      ctx.restore();
      label(ctx, 'H', -30, -128, 34, '#a7f36d');
    }
    ctx.restore();
    if (s > 0.4) labelIn(ctx, landingPad ? '⛴️ LAND ON THE FERRY DECK!' : '⛴️ SOLSTICE NIGHT FERRY', x, y - 196 * s, Math.min(32, 36 * s), '#ffe9a8');
  }

  // Stranded penguin on a canyon rock ledge (mission 9 rescue).
  function ledge(ctx, x, y, s, t, rescued) {
    if (s < 0.04) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = '#93552f';
    ctx.beginPath();
    ctx.moveTo(-105, 16); ctx.lineTo(-70, -14); ctx.lineTo(66, -18); ctx.lineTo(108, 8); ctx.lineTo(72, 34); ctx.lineTo(-58, 36);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c07f4a';
    ctx.beginPath(); ctx.moveTo(-70, -14); ctx.lineTo(66, -18); ctx.lineTo(88, -4); ctx.lineTo(-48, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,32,20,.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-80, 12); ctx.lineTo(80, 6); ctx.moveTo(-52, 26); ctx.lineTo(58, 20); ctx.stroke();
    ctx.restore();
    if (!rescued) {
      penguin(ctx, x, y - 42 * s, Math.max(0.32, s * 1.0), '#ff5d8f', false, t);
      if (s > 0.3) labelIn(ctx, '🐧 HELP! — fly low + B', x, y - 118 * s, Math.min(30, 34 * s), '#ffd6e8');
    }
  }

  // Paper-crane flock for the Thermal Valley patrol.
  function paperCranes(ctx, W, t) {
    for (let i = 0; i < 14; i++) {
      const x = ((rnd(i * 7 + 3) * (W + 300) - t * (26 + i * 3)) % (W + 300) + W + 300) % (W + 300) - 150;
      const y = 120 + rnd(i * 11 + 5) * 240 + Math.sin(t * 2 + i * 1.7) * 14;
      const s = 0.7 + rnd(i * 13) * 0.9, flap = Math.sin(t * 6 + i * 2.3) * 0.55;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      ctx.fillStyle = i % 3 ? 'rgba(255,255,255,.92)' : 'rgba(255,214,232,.95)';
      ctx.strokeStyle = 'rgba(90,120,160,.6)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); // wings
      ctx.moveTo(0, 0); ctx.lineTo(-30, -12 - flap * 16); ctx.lineTo(-8, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, -12 - flap * 16); ctx.lineTo(8, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-16, 8); ctx.lineTo(0, -4); ctx.lineTo(18, 6); ctx.lineTo(2, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); // body
      ctx.beginPath(); ctx.moveTo(14, 2); ctx.lineTo(30, -10); ctx.lineTo(17, 8); ctx.closePath(); ctx.fill(); // neck/head
      ctx.restore();
    }
  }

  // Lit instrument dashboard: artificial horizon (banks/pitches with the
  // aircraft), ALT/SPD dials, HDG tape, warning lights. Used full-screen in
  // cockpit view and as a labelled inset on the chase-view cover.
  function horizonGauge(ctx, cx, cy, r, bank, pitch) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
    ctx.translate(cx, cy); ctx.rotate(-bank); ctx.translate(0, pitch * r * 0.9);
    ctx.fillStyle = '#2e7fc2'; ctx.fillRect(-r * 1.6, -r * 1.6, r * 3.2, r * 1.6);
    ctx.fillStyle = '#7a5230'; ctx.fillRect(-r * 1.6, 0, r * 3.2, r * 1.6);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-r * 1.6, 0); ctx.lineTo(r * 1.6, 0); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.85)';
    [-0.5, -0.25, 0.25, 0.5].forEach((f) => {
      ctx.beginPath(); ctx.moveTo(-r * 0.32, f * r); ctx.lineTo(r * 0.32, f * r); ctx.stroke();
    });
    ctx.restore();
    // fixed aircraft symbol + bezel
    ctx.strokeStyle = '#ffcf56'; ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.62, cy); ctx.lineTo(cx - r * 0.2, cy); ctx.lineTo(cx - r * 0.2, cy + r * 0.14);
    ctx.moveTo(cx + r * 0.62, cy); ctx.lineTo(cx + r * 0.2, cy); ctx.lineTo(cx + r * 0.2, cy + r * 0.14);
    ctx.stroke();
    ctx.fillStyle = '#ffcf56'; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0b1526'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(128,255,219,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, TAU); ctx.stroke();
  }
  function dial(ctx, cx, cy, r, frac, text, value, color) {
    ctx.fillStyle = '#0b1526'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(128,255,219,.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
      ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = i % 5 ? 2 : 3.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
      ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); ctx.stroke();
    }
    const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
    ctx.strokeStyle = color; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(na) * r * 0.74, cy + Math.sin(na) * r * 0.74); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, TAU); ctx.fill();
    label(ctx, text, cx, cy + r * 0.52, Math.max(13, r * 0.3), '#80ffdb');
    label(ctx, value, cx, cy - r * 0.34, Math.max(16, r * 0.42), '#fff');
  }
  function cockpit(ctx, W, H, info) {
    const { bank, pitch, alt, spd, hdg, wind, hullFrac, boost, carrying, contracts, t, def } = info;
    // canopy frame
    ctx.strokeStyle = 'rgba(10,18,38,.92)'; ctx.lineWidth = 46;
    ctx.beginPath(); ctx.arc(W / 2, H * 1.02, W * 0.62, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.strokeStyle = 'rgba(128,255,219,.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(W / 2, H * 1.02, W * 0.62 - 24, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = 'rgba(10,18,38,.92)';
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 430); ctx.lineTo(120, H); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W, H); ctx.lineTo(W, 430); ctx.lineTo(W - 120, H); ctx.closePath(); ctx.fill();
    // nose cone ahead, below the sight line
    const ng = ctx.createLinearGradient(W / 2 - 90, 0, W / 2 + 90, 0);
    ng.addColorStop(0, def.body); ng.addColorStop(0.5, '#ffffff'); ng.addColorStop(0.54, def.body); ng.addColorStop(1, def.body);
    ctx.fillStyle = ng;
    ctx.beginPath(); ctx.moveTo(W / 2 - 84, 525); ctx.quadraticCurveTo(W / 2, 428, W / 2 + 84, 525);
    ctx.lineTo(W / 2 + 58, 560); ctx.lineTo(W / 2 - 58, 560); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.trim; ctx.beginPath(); ctx.arc(W / 2, 462, 13, 0, TAU); ctx.fill();
    label(ctx, '♛', W / 2, 508, 30, def.trim);
    // dashboard
    const dg = ctx.createLinearGradient(0, 485, 0, H);
    dg.addColorStop(0, '#16263f'); dg.addColorStop(1, '#060d1c');
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.moveTo(90, H); ctx.lineTo(190, 512); ctx.quadraticCurveTo(W / 2, 468, W - 190, 512);
    ctx.lineTo(W - 90, H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(128,255,219,.55)'; ctx.lineWidth = 3; ctx.stroke();
    horizonGauge(ctx, W / 2, 592, 60, bank, pitch);
    dial(ctx, W / 2 - 208, 594, 52, alt / 1300, 'ALT FT', String(alt), '#80ffdb');
    dial(ctx, W / 2 + 208, 594, 52, (spd - 150) / 380, 'SPD KT', String(spd), '#ffb703');
    dial(ctx, W / 2 - 348, 578, 40, hdg / 360, 'HDG', String(hdg).padStart(3, '0') + '°', '#c77dff');
    dial(ctx, W / 2 + 348, 578, 40, boost / 100, 'BOOST', boost > 25 ? 'RDY' : 'LOW', '#ff7b54');
    // warning / status lights
    const lights = [
      ['HULL', hullFrac < 0.3 ? (Math.sin(t * 10) > 0 ? '#ff3355' : '#5c1220') : '#2eff8f'],
      ['MAIL ' + contracts + '/12', '#ffcf56'],
      [carrying ? '🐧 ABOARD' : 'NET EMPTY', carrying ? '#80ffdb' : '#3a5a74'],
      ['WIND ' + Math.abs(Math.round(wind * 3)) + 'KT', Math.abs(wind) > 3 ? '#ffb703' : '#2eff8f'],
    ];
    lights.forEach(([txt, col], i) => {
      const x = W / 2 - 330 + i * 220, y = 516;
      ctx.fillStyle = 'rgba(4,10,24,.9)'; rr(ctx, x - 92, y - 19, 184, 38, 10); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - 66, y, 8, 0, TAU); ctx.fill();
      label(ctx, txt, x + 14, y + 6, 19, '#eaf6ff');
    });
    label(ctx, '🕹 COCKPIT VIEW — K', 172, 172, 25, '#ffe9a8');
  }
  function cockpitInset(ctx, x, y, info) {
    const w = 302, h = 100;
    ctx.fillStyle = 'rgba(6,14,32,.92)'; rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 3; ctx.stroke();
    horizonGauge(ctx, x + 54, y + 60, 34, info.bank, info.pitch);
    label(ctx, '🕹 COCKPIT VIEW — K', x + w / 2 + 24, y + 27, 22, '#ffe9a8');
    ctx.textAlign = 'left';
    ctx.font = '1000 20px "Segoe UI",system-ui,sans-serif'; ctx.fillStyle = '#80ffdb';
    ctx.fillText('ALT ' + info.alt, x + 104, y + 58);
    ctx.fillStyle = '#ffb703';
    ctx.fillText('SPD ' + info.spd, x + 104, y + 84);
    ctx.fillStyle = '#c77dff';
    ctx.fillText('HDG ' + String(info.hdg).padStart(3, '0') + '°', x + 202, y + 58);
    ctx.fillStyle = '#ffcf56';
    ctx.fillText('📮 ' + info.contracts + '/12', x + 202, y + 84);
    ctx.textAlign = 'center';
  }

  return { sky, terrain, paperCranes, cockpit, cockpitInset, plane, penguin, ring, stormGate, slalomGate, lighthouse, ferry, ledge, drone, fish, pad, thermal, spire, hamlet, floe, landGate, crate, label, labelIn, rr, rnd };
})();
