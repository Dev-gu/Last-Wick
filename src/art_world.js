'use strict';
/* =========================================================================
   ART (world) — floors, props, pickups, icons, chest.
   ========================================================================= */
const BIOMES = {
  gardens: { floor: '#1c1922', floor2: '#24202b', accent: '#3a4a33', fog: 'rgba(120,140,130,', dark: [10, 8, 14], props: ['tomb', 'tomb', 'tomb', 'cross', 'tree', 'statue', 'tomb'], breakables: ['urn', 'candelabra'] },
  stair: { floor: '#201b1c', floor2: '#2a2324', accent: '#4a3d33', fog: 'rgba(160,140,120,', dark: [12, 8, 8], props: ['bones', 'pillar', 'bones', 'skullpile', 'pillar'], breakables: ['urn', 'coffin', 'candelabra'] },
  mere: { floor: '#151d24', floor2: '#1b252d', accent: '#21414a', fog: 'rgba(110,160,180,', dark: [6, 10, 14], props: ['pillar', 'pew', 'pew', 'statue', 'pillar'], breakables: ['urn', 'candelabra'] },
  spire: { floor: '#22141a', floor2: '#2c1920', accent: '#5a1626', fog: 'rgba(170,110,120,', dark: [12, 6, 8], props: ['pipes', 'pillar', 'pipes', 'stand', 'pew'], breakables: ['candelabra', 'coffin'] },
  throne: { floor: '#120d15', floor2: '#1a121d', accent: '#4a0f1e', fog: 'rgba(150,60,80,', dark: [8, 4, 8], props: ['candles', 'thornpillar', 'candles', 'statue', 'thornpillar'], breakables: ['candelabra', 'coffin', 'urn'] },
};
const PROP_DEF = {
  tomb: { r: 22, h: 54 }, cross: { r: 14, h: 64 }, tree: { r: 20, h: 120 }, statue: { r: 26, h: 96 }, bones: { r: 24, h: 30 },
  pillar: { r: 32, h: 140 }, skullpile: { r: 26, h: 44 }, pew: { r: 30, h: 40 }, pipes: { r: 30, h: 150 }, stand: { r: 14, h: 60 },
  candles: { r: 22, h: 40, light: 1 }, thornpillar: { r: 30, h: 140 },
  urn: { r: 16, h: 34, hp: 1 }, candelabra: { r: 14, h: 60, hp: 1, light: 1 }, coffin: { r: 22, h: 40, hp: 1 },
};

const WorldArt = {
  // bake floor into chunk canvases (1024 px)
  bakeFloor(biome, w, h) {
    const B = BIOMES[biome], CH = 1024, chunks = [];
    const rnd = mulberry32(biome.length * 977 + w);
    for (let cy = 0; cy < Math.ceil(h / CH); cy++) for (let cx = 0; cx < Math.ceil(w / CH); cx++) {
      const cv = document.createElement('canvas'); cv.width = CH; cv.height = CH;
      chunks.push({ x: cx * CH, y: cy * CH, cv, ctx: cv.getContext('2d') });
    }
    for (const ch of chunks) {
      const c = ch.ctx; c.translate(-ch.x, -ch.y);
      c.fillStyle = B.floor; c.fillRect(ch.x, ch.y, CH, CH);
    }
    const draw = fn => { for (const ch of chunks) { ch.ctx.save(); fn(ch.ctx); ch.ctx.restore(); } };
    // tile / flagstone grid
    const tile = biome === 'gardens' ? 0 : biome === 'spire' || biome === 'nursery' ? 96 : 128;
    if (tile) draw(c => {
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 3;
      for (let y = 0; y < h; y += tile) for (let x = 0; x < w; x += tile) {
        const off = (Math.floor(y / tile) % 2) * tile / 2;
        c.strokeRect(x + off, y, tile, tile);
      }
    });
    // blotches
    const blot = [];
    for (let i = 0; i < w * h / 26000; i++) blot.push([rnd() * w, rnd() * h, 30 + rnd() * 140, rnd()]);
    draw(c => { for (const b of blot) { c.globalAlpha = 0.12 + b[3] * 0.14; c.fillStyle = b[3] > 0.6 ? B.accent : B.floor2; c.beginPath(); c.ellipse(b[0], b[1], b[2], b[2] * 0.6, b[3] * 3, 0, TAU); c.fill(); } c.globalAlpha = 1; });
    // biome decals
    const dec = [];
    for (let i = 0; i < w * h / 9000; i++) dec.push([rnd() * w, rnd() * h, rnd(), rnd()]);
    draw(c => {
      c.lineCap = 'round';
      for (const d of dec) {
        const [x, y, a, b] = d;
        if (biome === 'gardens') {
          if (a < 0.55) { c.strokeStyle = b < 0.5 ? '#2f3d2a' : '#3b4a30'; c.lineWidth = 3; c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(x + k * 4, y); c.lineTo(x + k * 4 + (k - 1.5) * 3, y - 8 - b * 8); } c.stroke(); }
          else if (a < 0.62) { c.fillStyle = '#7a1a2a'; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); c.fillStyle = '#2f3d2a'; c.fillRect(x - 1, y + 2, 2, 7); }
          else if (a < 0.7) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(x, y, 12, 7, 0, 0, TAU); c.fill(); }
        } else if (biome === 'stair') {
          if (a < 0.25) { c.fillStyle = '#4a4036'; c.beginPath(); c.ellipse(x, y, 7, 4, b * 3, 0, TAU); c.fill(); c.fillRect(x - 1, y - 6, 2, 12); }
          else if (a < 0.32) { c.fillStyle = '#5d5146'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); c.fillStyle = '#201b1c'; c.fillRect(x - 3, y - 1, 2, 2); c.fillRect(x + 1, y - 1, 2, 2); }
          else if (a < 0.45) { c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, y + 6); c.lineTo(x + 20, y + 2); c.stroke(); }
        } else if (biome === 'mere') {
          if (a < 0.22) { c.fillStyle = 'rgba(70,130,150,0.18)'; c.beginPath(); c.ellipse(x, y, 30 + b * 50, 14 + b * 20, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(140,200,220,0.15)'; c.lineWidth = 2; c.stroke(); }
          else if (a < 0.35) { c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 12, y - 4); c.lineTo(x + 18, y + 6); c.stroke(); }
        } else if (biome === 'spire') {
          if (a < 0.15) { c.fillStyle = 'rgba(239,228,207,0.25)'; c.save(); c.translate(x, y); c.rotate(b * 6); c.fillRect(-9, -12, 18, 24); c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(-7, -9 + k * 4); c.lineTo(7, -9 + k * 4); c.stroke(); } c.restore(); }
          else if (a < 0.3) { c.fillStyle = 'rgba(120,20,40,0.25)'; c.beginPath(); c.arc(x, y, 8 + b * 10, 0, TAU); c.fill(); }
        } else if (biome !== 'throne') bakeExtraDecals(biome, c, x, y, a, b);
        else {
          if (a < 0.3) { c.strokeStyle = 'rgba(160,20,50,0.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 20, y - 10 * b, x + 40, y + 6); c.stroke(); }
          else if (a < 0.38) { c.fillStyle = '#2a1e2e'; c.fillRect(x - 3, y - 8, 6, 12); c.fillStyle = '#0a070c'; c.fillRect(x - 1, y - 11, 2, 3); }
        }
      }
    });
    // border wall drawn into floor
    draw(c => {
      c.fillStyle = '#07050a'; c.fillRect(-200, -200, w + 400, 200); c.fillRect(-200, h, w + 400, 200); c.fillRect(-200, 0, 200, h); c.fillRect(w, 0, 200, h);
      c.strokeStyle = OUT; c.lineWidth = 10; c.strokeRect(0, 0, w, h);
    });
    return chunks;
  },
  // ground splat baked permanently into floor chunks
  splat(chunks, x, y, r, col) {
    for (const ch of chunks) {
      if (x + r < ch.x || x - r > ch.x + 1024 || y + r < ch.y || y - r > ch.y + 1024) continue;
      const c = ch.ctx; c.save(); c.globalAlpha = 0.5; c.fillStyle = col;
      c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, 0, TAU); c.fill();
      for (let i = 0; i < 5; i++) { const a = V(TAU), d = V(r * 0.6, r * 1.4); c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, V(2, r * 0.25), 0, TAU); c.fill(); }
      c.restore();
    }
  },
  shadow(c, x, y, rx) { c.fillStyle = 'rgba(0,0,0,0.38)'; c.beginPath(); c.ellipse(x, y, rx, rx * 0.38, 0, 0, TAU); c.fill(); },

  prop(c, p, t) {
    const k = p.kind; c.save(); c.translate(p.x, p.y);
    if (p.hit > 0) c.translate(Math.sin(t * 80) * 3 * p.hit, 0);
    WorldArt.shadow(c, 0, 2, PROP_DEF[k].r * 1.2);
    switch (k) {
      case 'tomb': {
        c.rotate(p.tilt);
        c.beginPath(); c.moveTo(-20, 0); c.lineTo(-20, -36); c.arc(0, -36, 20, Math.PI, 0); c.lineTo(20, 0); c.closePath(); fs(c, '#5d5868', 4);
        c.beginPath(); c.moveTo(-14, -2); c.lineTo(-14, -34); c.arc(0, -34, 14, Math.PI, 0); c.lineTo(14, -2); c.strokeStyle = '#47424f'; c.lineWidth = 3; c.stroke();
        line(c, 0, -46, 0, -24, OUT, 3); line(c, -6, -40, 6, -40, OUT, 3);
        c.fillStyle = '#3a4a33'; c.beginPath(); c.ellipse(-12, -2, 10, 5, 0, 0, TAU); c.fill();
        break;
      }
      case 'cross':
        line(c, 0, 0, 0, -60, OUT, 9); line(c, -18, -44, 18, -44, OUT, 9);
        line(c, 0, 0, 0, -60, '#4a4552', 4); line(c, -18, -44, 18, -44, '#4a4552', 4);
        circ(c, 0, -44, 6); fs(c, '#4a4552', 3); break;
      case 'tree': {
        c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-8, -50, -4, -80); c.lineTo(6, -80); c.quadraticCurveTo(10, -40, 16, 0); c.closePath(); fs(c, '#2c2530', 4);
        const br = (x1, y1, x2, y2, w) => { line(c, x1, y1, x2, y2, OUT, w + 5); line(c, x1, y1, x2, y2, '#2c2530', w); };
        br(0, -76, -40, -118, 6); br(0, -70, 36, -112, 6); br(-24, -100, -50, -104, 3); br(22, -98, 46, -128, 3); br(0, -80, 4, -124, 4);
        // hanging lantern
        line(c, 36, -112, 36, -92, OUT, 2); rrect(c, 31, -92, 10, 12, 2); fs(c, '#30283a', 2.5);
        break;
      }
      case 'statue':
        rrect(c, -24, -18, 48, 18, 4); fs(c, '#4e4a58', 4);
        c.beginPath(); c.moveTo(-14, -18); c.quadraticCurveTo(-20, -60, -6, -70); c.lineTo(6, -70); c.quadraticCurveTo(20, -60, 14, -18); c.closePath(); fs(c, '#6a6676', 4);
        for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 8, -60); c.quadraticCurveTo(sd * 40, -90, sd * 34, -40); c.quadraticCurveTo(sd * 24, -52, sd * 10, -46); fs(c, '#5d5969', 3.5); }
        circ(c, 0, -78, 10); fs(c, '#6a6676', 3.5);
        c.fillStyle = OUT; c.fillRect(-5, -80, 3, 2); c.fillRect(2, -80, 3, 2);
        c.fillStyle = P.crimson; c.fillRect(-4.5, -78, 1.6, 10); break;
      case 'bones':
        for (let i = 0; i < 5; i++) { const a = p.tilt * 10 + i * 1.3; c.save(); c.rotate(a); rrect(c, -18, -4 - i * 2, 36, 7, 3.5); fs(c, P.bone2, 3); circ(c, -18, -2 - i * 2, 4.5); fs(c, P.bone2, 2.5); circ(c, 18, -2 - i * 2, 4.5); fs(c, P.bone2, 2.5); c.restore(); }
        c.beginPath(); c.arc(4, -14, 10, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(5, -4); c.lineTo(-3, -4); c.closePath(); fs(c, P.bone, 3);
        c.fillStyle = OUT; circ(c, 0, -14, 2.6); c.fill(); circ(c, 8, -14, 2.6); c.fill(); break;
      case 'skullpile':
        for (const [x, y] of [[-14, -8], [0, -10], [14, -8], [-7, -24], [7, -24], [0, -38]]) {
          c.beginPath(); c.arc(x, y, 9, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(x + 5, y + 8); c.lineTo(x - 5, y + 8); c.closePath(); fs(c, P.bone2, 3);
          c.fillStyle = OUT; circ(c, x - 3.5, y, 2.4); c.fill(); circ(c, x + 3.5, y, 2.4); c.fill();
        }
        break;
      case 'pillar': case 'thornpillar': {
        const thorn = k === 'thornpillar';
        rrect(c, -34, -16, 68, 20, 5); fs(c, thorn ? '#2a2030' : '#4a4652', 4);
        rrect(c, -24, -126, 48, 112, 3); fs(c, thorn ? '#221a26' : '#5a5664', 4);
        for (let i = -1; i <= 1; i++) line(c, i * 12, -120, i * 12, -20, thorn ? '#1a121d' : '#4a4652', 3);
        rrect(c, -32, -140, 64, 18, 5); fs(c, thorn ? '#2a2030' : '#4a4652', 4);
        if (thorn) { c.strokeStyle = P.blood; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 6; i++) { c.moveTo(-26, -110 + i * 16); c.quadraticCurveTo(0, -120 + i * 16, 26, -104 + i * 16); } c.stroke();
          c.fillStyle = P.crimson; for (let i = 0; i < 8; i++) { circ(c, -18 + (i % 3) * 18, -108 + i * 12, 2.5); c.fill(); } }
        break;
      }
      case 'pew':
        rrect(c, -34, -36, 68, 14, 3); fs(c, '#3a2a22', 4);
        rrect(c, -34, -22, 68, 14, 3); fs(c, '#4a362a', 4);
        line(c, -28, -8, -28, 0, OUT, 6); line(c, 28, -8, 28, 0, OUT, 6); break;
      case 'pipes':
        for (let i = 0; i < 5; i++) { const x = -26 + i * 13, hh = 80 + Math.abs(2 - i) * -14 + 40; rrect(c, x - 6, -hh, 12, hh, 4); fs(c, i % 2 ? '#8a7a52' : '#a89463', 3.5); ell(c, x, -hh + 26, 4, 3); c.fillStyle = OUT; c.fill(); }
        rrect(c, -34, -12, 68, 14, 3); fs(c, '#3a2a22', 4); break;
      case 'stand':
        line(c, 0, 0, 0, -44, OUT, 6); line(c, -10, 0, 10, 0, OUT, 6);
        c.save(); c.translate(0, -50); c.rotate(-0.15); rrect(c, -18, -12, 36, 24, 2); fs(c, P.bone2, 3.5);
        for (let i = 0; i < 4; i++) line(c, -14, -6 + i * 4, 14, -6 + i * 4, '#5d5146', 1); c.restore(); break;
      case 'candles':
        for (const [x, hh] of [[-12, 30], [0, 40], [12, 24], [-4, 18], [8, 34]]) {
          rrect(c, x - 5, -hh, 10, hh, 3); fs(c, '#2a1e2e', 3);
          line(c, x, -hh, x, -hh - 5, OUT, 2);
        }
        break;
      case 'urn':
        c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-18, -18, -8, -28); c.lineTo(-8, -32); c.lineTo(8, -32); c.lineTo(8, -28); c.quadraticCurveTo(18, -18, 10, 0); c.closePath(); fs(c, '#6d5a78', 4);
        line(c, -13, -16, 13, -16, '#4d3e57', 3); c.fillStyle = P.gold; c.globalAlpha = 0.7; circ(c, 0, -18, 3); c.fill(); c.globalAlpha = 1; break;
      case 'candelabra':
        line(c, 0, 0, 0, -44, OUT, 7); line(c, 0, 0, 0, -44, P.gold2, 3);
        c.beginPath(); c.moveTo(-18, -44); c.quadraticCurveTo(0, -30, 18, -44); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.strokeStyle = P.gold2; c.lineWidth = 3; c.stroke();
        line(c, -10, 0, 10, 0, OUT, 6);
        for (const x of [-18, 0, 18]) { rrect(c, x - 3.5, -58 + (x === 0 ? -6 : 0), 7, 14, 2); fs(c, P.wax, 2.5); }
        break;
      case 'coffin':
        c.rotate(p.tilt * 0.5);
        c.beginPath(); c.moveTo(-10, -44); c.lineTo(10, -44); c.lineTo(18, -30); c.lineTo(12, 0); c.lineTo(-12, 0); c.lineTo(-18, -30); c.closePath(); fs(c, '#4a2e2a', 4);
        line(c, 0, -38, 0, -14, P.gold2, 3); line(c, -7, -30, 7, -30, P.gold2, 3); break;
    }
    c.restore();
  },
  // flames on lit props, drawn above darkness
  propFlames(c, p, t) {
    if (p.kind === 'candelabra') { for (const x of [-18, 0, 18]) { flameShape(c, p.x + x, p.y - 62 + (x === 0 ? -6 : 0), 6, t, x); c.fillStyle = P.flame; c.fill(); } }
    else if (p.kind === 'candles') { for (const [x, hh] of [[-12, 30], [0, 40], [12, 24], [8, 34]]) { flameShape(c, p.x + x, p.y - hh - 8, 5, t, x); c.fillStyle = '#ff5a78'; c.fill(); } }
    else if (p.kind === 'tree') { circ(c, p.x + 36, p.y - 86, 3.5 + Math.sin(t * 9) * 0.6); c.fillStyle = P.soul; c.fill(); }
  },

  /* ---------------------------- PICKUPS ---------------------------- */
  pickup(c, k, t, seed, val) {
    const bob = Math.sin(t * 5 + seed) * 3;
    switch (k) {
      case 'soul': {
        const big = val >= 25, mid = val >= 5, r = big ? 12 : mid ? 9 : 7;
        const col = big ? P.rose : mid ? '#c08bff' : P.soul, col2 = big ? P.crimson : mid ? '#7a4fc2' : P.soul2;
        c.save(); c.translate(0, bob);
        flameShape(c, 0, 0, r * 1.1, t * 0.6, seed); c.fillStyle = col2; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
        circ(c, 0, -r * 0.05, r * 0.62); c.fillStyle = col; c.fill();
        c.fillStyle = OUT; circ(c, -r * 0.25, -r * 0.1, r * 0.13); c.fill(); circ(c, r * 0.25, -r * 0.1, r * 0.13); c.fill();
        c.restore(); break;
      }
      case 'coin': {
        const sx = Math.abs(Math.cos(t * 4 + seed)) * 0.8 + 0.2;
        c.save(); c.translate(0, bob); c.scale(sx, 1);
        circ(c, 0, 0, val >= 10 ? 13 : 9); fs(c, P.gold, 3);
        circ(c, 0, 0, val >= 10 ? 8 : 5.5); c.strokeStyle = P.gold2; c.lineWidth = 2; c.stroke();
        c.fillStyle = P.gold2; c.fillRect(-1.5, -4, 3, 6);
        c.restore(); break;
      }
      case 'heart': {
        c.save(); c.translate(0, bob); const p = 1 + Math.sin(t * 8) * 0.06; c.scale(p, p);
        c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-18, 0, -14, -16, 0, -8); c.bezierCurveTo(14, -16, 18, 0, 0, 12); fs(c, P.crimson, 3);
        c.fillStyle = P.wax; rrect(c, 4, 0, 3, 8, 1.5); c.fill(); ell(c, -5, -6, 3, 2, -0.5); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fill();
        c.restore(); break;
      }
      case 'magnet': {
        c.save(); c.translate(0, bob);
        c.beginPath(); c.arc(0, -2, 13, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(7, 11); c.lineTo(-7, 11); c.closePath(); fs(c, '#2c3550', 3);
        c.fillStyle = P.soul; circ(c, -5, -2, 3.5); c.fill(); circ(c, 5, -2, 3.5); c.fill();
        c.strokeStyle = P.soul; c.lineWidth = 2; c.beginPath(); c.arc(0, -2, 19, t * 3, t * 3 + 2); c.stroke(); c.beginPath(); c.arc(0, -2, 19, t * 3 + 3.1, t * 3 + 5.1); c.stroke();
        c.restore(); break;
      }
      case 'bomb': {
        c.save(); c.translate(0, bob);
        rrect(c, -9, -6, 18, 20, 5); fs(c, '#d9d2e3', 3);
        flameShape(c, 0, -10, 9, t, seed); c.fillStyle = P.flame; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke();
        flameShape(c, 0, -8, 5, t, seed + 1); c.fillStyle = P.flame2; c.fill();
        c.restore(); break;
      }
      case 'freeze': {
        c.save(); c.translate(0, bob); c.rotate(Math.sin(t * 2) * 0.2);
        rrect(c, -11, -15, 22, 4, 2); fs(c, P.gold2, 2.5); rrect(c, -11, 11, 22, 4, 2); fs(c, P.gold2, 2.5);
        c.beginPath(); c.moveTo(-8, -11); c.lineTo(8, -11); c.lineTo(1.5, 0); c.lineTo(8, 11); c.lineTo(-8, 11); c.lineTo(-1.5, 0); c.closePath(); fs(c, '#bfe9ff', 2.5);
        c.fillStyle = P.soul2; c.beginPath(); c.moveTo(-5, 10); c.lineTo(5, 10); c.lineTo(0, 4); c.fill();
        c.restore(); break;
      }
      case 'chest': {
        c.save(); c.translate(0, bob * 0.5);
        c.beginPath(); c.moveTo(-14, -26); c.lineTo(14, -26); c.lineTo(24, -10); c.lineTo(16, 18); c.lineTo(-16, 18); c.lineTo(-24, -10); c.closePath(); fs(c, '#3a1a2a', 4);
        c.beginPath(); c.moveTo(-14, -26); c.lineTo(14, -26); c.lineTo(24, -10); c.lineTo(-24, -10); c.closePath(); fs(c, '#5a2a40', 3);
        line(c, 0, -22, 0, 14, P.gold, 4); line(c, -10, -2, 10, -2, P.gold, 4);
        circ(c, 0, -2, 4); fs(c, P.gold, 2);
        c.restore(); break;
      }
    }
  },
};

/* ------------------------------ ICONS ------------------------------ */
// drawn centered, ~ size s (diameter)
const Icons = {
  ember(c, s, t) { c.save(); c.scale(s / 48, s / 48); c.rotate(-0.8); flameShape(c, 0, 4, 14, t || 0, 0); c.fillStyle = P.flame; c.fill(); c.lineWidth = 3; c.strokeStyle = OUT; c.stroke(); flameShape(c, 0, 6, 8, t || 0, 1); c.fillStyle = P.flame2; c.fill(); c.restore(); },
  moths(c, s) { c.save(); c.scale(s / 48, s / 48); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(sd * 18, -22, sd * 26, -4, sd * 18, 6); c.closePath(); fs(c, P.lilac, 3); c.beginPath(); c.moveTo(0, 2); c.bezierCurveTo(sd * 14, 6, sd * 14, 18, sd * 6, 14); c.closePath(); fs(c, P.fog, 3); } ell(c, 0, 2, 4, 10); fs(c, '#d8d0c4', 3); c.restore(); },
  scythe(c, s) { c.save(); c.scale(s / 48, s / 48); line(c, -14, 18, 10, -16, OUT, 7); line(c, -14, 18, 10, -16, P.rust, 3); c.beginPath(); c.moveTo(8, -18); c.quadraticCurveTo(-10, -26, -22, -8); c.quadraticCurveTo(-8, -16, 10, -12); c.closePath(); fs(c, '#c9ced8', 3); c.restore(); },
  wail(c, s) { c.save(); c.scale(s / 48, s / 48); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 8 + i * 7, -0.9, 0.9); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = P.ghost; c.lineWidth = 3; c.stroke(); } ell(c, -12, 0, 6, 9); fs(c, '#f6f1f4', 3); circ(c, -12, 2, 2.5); c.fillStyle = OUT; c.fill(); c.restore(); },
  hexcandle(c, s, t) { c.save(); c.scale(s / 48, s / 48); rrect(c, -7, -6, 14, 24, 3); fs(c, '#3a2a48', 3); c.strokeStyle = '#c08bff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-4, 4); c.lineTo(4, 12); c.moveTo(4, 4); c.lineTo(-4, 12); c.stroke(); flameShape(c, 0, -12, 8, t || 0, 2); c.fillStyle = '#c08bff'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke(); c.restore(); },
  thorns(c, s) { c.save(); c.scale(s / 48, s / 48); c.beginPath(); c.moveTo(-20, 14); c.lineTo(-8, -4); c.lineTo(-2, 8); c.lineTo(8, -12); c.lineTo(20, -2); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke(); c.strokeStyle = P.crimson; c.lineWidth = 4; c.stroke(); for (const [x, y] of [[-8, -4], [8, -12], [-2, 8]]) { circ(c, x, y, 4); fs(c, P.rose, 2); } c.restore(); },
  crows(c, s) { c.save(); c.scale(s / 48, s / 48); c.beginPath(); c.moveTo(-22, -4); c.quadraticCurveTo(-8, -18, 0, -2); c.quadraticCurveTo(8, -18, 22, -4); c.quadraticCurveTo(8, -6, 4, 8); c.lineTo(-4, 8); c.quadraticCurveTo(-8, -6, -22, -4); fs(c, '#221c2a', 3); circ(c, 0, 0, 2); c.fillStyle = P.danger; c.fill(); c.restore(); },
  needles(c, s) { c.save(); c.scale(s / 48, s / 48); for (const x of [-12, 0, 12]) { c.beginPath(); c.moveTo(x - 3, -18 + Math.abs(x) * 0.4); c.lineTo(x, 18 - Math.abs(x) * 0.4); c.lineTo(x + 3, -18 + Math.abs(x) * 0.4); c.closePath(); fs(c, '#c9ced8', 2.5); } c.restore(); },
  ichor(c, s) { c.save(); c.scale(s / 48, s / 48); ell(c, 0, 6, 20, 11); fs(c, P.blood, 3); ell(c, -4, 4, 9, 4); c.fillStyle = P.crimson; c.fill(); c.beginPath(); c.moveTo(4, -20); c.quadraticCurveTo(12, -6, 4, -2); c.quadraticCurveTo(-4, -6, 4, -20); fs(c, P.crimson, 2.5); c.restore(); },
  bell(c, s) { c.save(); c.scale(s / 48, s / 48); c.beginPath(); c.moveTo(-8, -14); c.quadraticCurveTo(-10, 2, -18, 12); c.lineTo(18, 12); c.quadraticCurveTo(10, 2, 8, -14); c.quadraticCurveTo(0, -22, -8, -14); fs(c, P.gold, 3); circ(c, 0, 16, 4); fs(c, P.gold2, 2.5); c.restore(); },
  // relics
  heart(c, s) { c.save(); c.scale(s / 48, s / 48); c.beginPath(); c.moveTo(0, 16); c.bezierCurveTo(-24, 0, -18, -20, 0, -9); c.bezierCurveTo(18, -20, 24, 0, 0, 16); fs(c, P.crimson, 3); c.beginPath(); c.moveTo(2, -8); c.lineTo(-3, 0); c.lineTo(3, 4); c.lineTo(-1, 12); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke(); c.restore(); },
  wings(c, s) { c.save(); c.scale(s / 48, s / 48); for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 2, 6); c.quadraticCurveTo(sd * 10, -20, sd * 24, -14); c.quadraticCurveTo(sd * 20, -6, sd * 22, 0); c.quadraticCurveTo(sd * 16, 0, sd * 18, 8); c.quadraticCurveTo(sd * 10, 6, sd * 2, 6); fs(c, P.wax, 3); } c.restore(); },
  dust(c, s) { c.save(); c.scale(s / 48, s / 48); c.beginPath(); c.moveTo(-10, -16); c.lineTo(10, -16); c.lineTo(8, -10); c.quadraticCurveTo(18, 4, 10, 16); c.lineTo(-10, 16); c.quadraticCurveTo(-18, 4, -8, -10); c.closePath(); fs(c, '#6d5a78', 3); c.fillStyle = P.soul; for (let i = 0; i < 4; i++) { circ(c, -8 + i * 5, -22 - (i % 2) * 4, 2); c.fill(); } c.restore(); },
  blackcandle(c, s, t) { c.save(); c.scale(s / 48, s / 48); rrect(c, -7, -8, 14, 26, 3); fs(c, '#1a1420', 3); flameShape(c, 0, -14, 8, t || 0, 4); c.fillStyle = '#b06bff'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = OUT; c.stroke(); c.restore(); },
  watch(c, s) { c.save(); c.scale(s / 48, s / 48); circ(c, 0, 2, 17); fs(c, P.gold, 3); circ(c, 0, 2, 12); fs(c, P.bone, 2); line(c, 0, 2, 0, -7, OUT, 2.5); line(c, 0, 2, 6, 5, OUT, 2.5); circ(c, 0, -17, 4); fs(c, P.gold, 2.5); line(c, -8, -4, 6, 10, OUT, 1.5); c.restore(); },
  veil(c, s) { c.save(); c.scale(s / 48, s / 48); c.beginPath(); c.moveTo(-14, -16); c.quadraticCurveTo(0, -24, 14, -16); c.quadraticCurveTo(18, 6, 12, 18); c.lineTo(-12, 18); c.quadraticCurveTo(-18, 6, -14, -16); fs(c, '#2a2034', 3); c.globalAlpha = 0.5; c.strokeStyle = P.lilac; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, -4 + i * 7, 10, 0.3, Math.PI - 0.3); c.stroke(); } c.globalAlpha = 1; c.restore(); },
  eyes(c, s) { c.save(); c.scale(s / 48, s / 48); for (const [x, y, r] of [[-9, -6, 7], [9, -6, 7], [0, 9, 8]]) { circ(c, x, y, r); fs(c, P.bone, 2.5); circ(c, x, y, r * 0.45); c.fillStyle = P.crimson; c.fill(); circ(c, x, y, r * 0.2); c.fillStyle = OUT; c.fill(); } c.restore(); },
  moon(c, s) { c.save(); c.scale(s / 48, s / 48); c.beginPath(); c.arc(0, 0, 17, 0.6, TAU - 0.6); c.quadraticCurveTo(4, 0, 14, 9.6); fs(c, '#d8e6ff', 3); c.restore(); },
  tooth(c, s) { c.save(); c.scale(s / 48, s / 48); c.beginPath(); c.moveTo(-12, -14); c.quadraticCurveTo(0, -22, 12, -14); c.quadraticCurveTo(14, 0, 6, 18); c.lineTo(2, 4); c.lineTo(-2, 4); c.lineTo(-6, 18); c.quadraticCurveTo(-14, 0, -12, -14); fs(c, P.bone, 3); c.fillStyle = P.crimson; rrect(c, 4, 6, 3, 12, 1.5); c.fill(); c.restore(); },
  nail(c, s) { c.save(); c.scale(s / 48, s / 48); c.rotate(0.6); rrect(c, -3, -14, 6, 32, 2); fs(c, '#8a8f99', 3); rrect(c, -9, -18, 18, 6, 2); fs(c, '#8a8f99', 3); c.fillStyle = P.rust; ell(c, 0, 4, 3, 5); c.fill(); c.restore(); },
  foot(c, s) { c.save(); c.scale(s / 48, s / 48); ell(c, 0, 4, 10, 14); fs(c, '#a89a80', 3); for (let i = 0; i < 3; i++) { circ(c, -7 + i * 7, -12, 4); fs(c, '#a89a80', 2.5); } line(c, 0, 18, 0, 24, OUT, 3); c.restore(); },
  sandglass(c, s) { c.save(); c.scale(s / 48, s / 48); WorldArt.pickup(c, 'freeze', 0, 0, 0); c.restore(); },
  lens(c, s, t) { c.save(); c.scale(s / 48, s / 48);
    c.globalAlpha = 0.35; c.beginPath(); c.moveTo(6, -6); c.lineTo(24, -16); c.lineTo(24, 4); c.closePath(); c.fillStyle = P.flame2; c.fill(); c.globalAlpha = 1;
    line(c, -2, -20, -2, -14, OUT, 3); rrect(c, -14, -14, 24, 28, 5); fs(c, '#4a3a2c', 3); circ(c, -2, 0, 9); fs(c, P.flame2, 3); circ(c, -5, -3, 3); c.fillStyle = '#fff'; c.fill();
    rrect(c, -16, 13, 28, 6, 3); fs(c, P.gold2, 2.5); c.restore(); },
  coin(c, s) { c.save(); c.scale(s / 26, s / 26); circ(c, 0, 0, 10); fs(c, P.gold, 3); circ(c, 0, 0, 6); c.strokeStyle = P.gold2; c.lineWidth = 2; c.stroke(); c.restore(); },
  skull(c, s) { c.save(); c.scale(s / 26, s / 26); c.beginPath(); c.arc(0, -1, 10, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(5, 9); c.lineTo(-5, 9); c.closePath(); fs(c, P.bone, 2.5); c.fillStyle = OUT; circ(c, -3.5, -1, 2.6); c.fill(); circ(c, 3.5, -1, 2.6); c.fill(); c.restore(); },
  lock(c, s) { c.save(); c.scale(s / 48, s / 48); c.beginPath(); c.arc(0, -6, 10, Math.PI, 0); c.strokeStyle = OUT; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#8a8f99'; c.lineWidth = 4; c.stroke(); rrect(c, -14, -6, 28, 22, 4); fs(c, '#6a6f79', 3); circ(c, 0, 4, 3); c.fillStyle = OUT; c.fill(); c.restore(); },
  heal(c, s) { Icons.heart(c, s); },
  reroll(c, s) { c.save(); c.scale(s / 48, s / 48); for (const sd of [0, Math.PI]) { c.save(); c.rotate(sd); c.beginPath(); c.arc(0, 0, 14, 0.2, 2.6); c.strokeStyle = OUT; c.lineWidth = 7; c.stroke(); c.strokeStyle = P.soul; c.lineWidth = 3.5; c.stroke(); c.beginPath(); c.moveTo(-14, 4); c.lineTo(-18, -4); c.lineTo(-8, -2); c.closePath(); fs(c, P.soul, 2); c.restore(); } c.restore(); },
  maxhp(c, s) { Icons.heart(c, s); c.save(); c.scale(s / 48, s / 48); line(c, 10, -16, 22, -16, OUT, 6); line(c, 16, -22, 16, -10, OUT, 6); line(c, 10, -16, 22, -16, P.gold, 3); line(c, 16, -22, 16, -10, P.gold, 3); c.restore(); },
};
