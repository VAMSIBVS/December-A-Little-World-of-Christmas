import * as THREE from 'three';

interface TexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

let cachedWood: TexturePair | null = null;
let cachedSnow: TexturePair | null = null;
let cachedStone: TexturePair | null = null;
let cachedFloor: TexturePair | null = null;
let cachedWindowGlow: THREE.CanvasTexture | null = null;
let cachedRug: THREE.CanvasTexture | null = null;
let cachedSoftGlow: THREE.CanvasTexture | null = null;
let cachedMoon: THREE.CanvasTexture | null = null;
let cachedSantaSilhouette: THREE.CanvasTexture | null = null;
let cachedWeatheredPlanks: TexturePair | null = null;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function getWoodTextures(): TexturePair {
  if (cachedWood) return cachedWood;

  const [cColor, ctxC] = makeCanvas(512, 512);
  const [cBump, ctxB] = makeCanvas(512, 512);

  ctxC.fillStyle = '#3e2618';
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, 512, 512);

  // Rounded Scandinavian hand-hewn timber logs with cylindrical highlight + deep shadow crevice
  const plankCount = 8;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const toneOffset = ((p * 37) % 14) - 7;
    const baseR = 86 + toneOffset;
    const baseG = 54 + Math.floor(toneOffset * 0.7);
    const baseB = 34 + Math.floor(toneOffset * 0.5);

    const logGrad = ctxC.createLinearGradient(0, y0, 0, y0 + plankH);
    logGrad.addColorStop(0.0, '#1e1109');
    logGrad.addColorStop(0.14, `rgb(${baseR - 14}, ${baseG - 10}, ${baseB - 7})`);
    logGrad.addColorStop(0.42, `rgb(${baseR + 14}, ${baseG + 10}, ${baseB + 6})`);
    logGrad.addColorStop(0.78, `rgb(${baseR - 8}, ${baseG - 6}, ${baseB - 4})`);
    logGrad.addColorStop(0.95, '#1d1008');
    logGrad.addColorStop(1.0, '#140a05');
    ctxC.fillStyle = logGrad;
    ctxC.fillRect(0, y0, 512, plankH);

    // Matching rounded profile in bump map
    const bumpGrad = ctxB.createLinearGradient(0, y0, 0, y0 + plankH);
    bumpGrad.addColorStop(0.0, '#181818');
    bumpGrad.addColorStop(0.18, '#a0a0a0');
    bumpGrad.addColorStop(0.5, '#ededed');
    bumpGrad.addColorStop(0.84, '#929292');
    bumpGrad.addColorStop(1.0, '#181818');
    ctxB.fillStyle = bumpGrad;
    ctxB.fillRect(0, y0, 512, plankH);

    // Organic horizontal wood grain streaks & subtle knots
    for (let g = 0; g < 20; g++) {
      const gy = y0 + 6 + (g / 20) * (plankH - 12);
      const alpha = 0.05 + ((g * 19 + p * 7) % 10) * 0.008;
      ctxC.fillStyle = g % 2 === 0 ? `rgba(26, 14, 7, ${alpha})` : `rgba(148, 108, 72, ${alpha * 0.6})`;
      ctxC.fillRect(0, gy, 512, 1.4);
      ctxB.fillStyle = g % 2 === 0 ? 'rgba(65,65,65,0.2)' : 'rgba(200,200,200,0.16)';
      ctxB.fillRect(0, gy, 512, 1.4);
    }

    // Subtle knot oval
    const kx = ((p * 173 + 85) % 410) + 50;
    const ky = y0 + plankH * 0.52;
    ctxC.fillStyle = 'rgba(28, 14, 7, 0.32)';
    ctxC.beginPath();
    ctxC.ellipse(kx, ky, 14, 5.5, 0.05, 0, Math.PI * 2);
    ctxC.fill();
  }

  cachedWood = {
    map: finalizeTexture(cColor, true, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
  };
  return cachedWood;
}

export function getSnowTextures(): TexturePair {
  if (cachedSnow) return cachedSnow;

  const [cColor, ctxC] = makeCanvas(256, 256);
  const [cBump, ctxB] = makeCanvas(256, 256);

  ctxC.fillStyle = '#e7effa';
  ctxC.fillRect(0, 0, 256, 256);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, 256, 256);

  // Soft diagonal wind-drifted snow waves (smooth ellipses, no blocky squares)
  for (let i = 0; i < 42; i++) {
    const x = (i * 61) % 256;
    const y = (i * 97) % 256;
    const rx = 28 + (i % 5) * 10;
    const ry = 10 + (i % 3) * 4;
    const isRidge = i % 2 === 0;

    const grad = ctxC.createRadialGradient(x, y, 1, x, y, rx);
    grad.addColorStop(0, isRidge ? 'rgba(255, 255, 255, 0.34)' : 'rgba(176, 200, 232, 0.24)');
    grad.addColorStop(1, 'rgba(231, 239, 250, 0)');
    ctxC.fillStyle = grad;
    ctxC.beginPath();
    ctxC.ellipse(x, y, rx, ry, -0.35, 0, Math.PI * 2);
    ctxC.fill();

    const bGrad = ctxB.createRadialGradient(x, y, 1, x, y, rx);
    bGrad.addColorStop(0, isRidge ? 'rgba(205, 205, 205, 0.3)' : 'rgba(85, 85, 85, 0.28)');
    bGrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
    ctxB.fillStyle = bGrad;
    ctxB.beginPath();
    ctxB.ellipse(x, y, rx, ry, -0.35, 0, Math.PI * 2);
    ctxB.fill();
  }

  // Fine crystalline moonlight glints
  for (let i = 0; i < 360; i++) {
    const x = (i * 89 + 17) % 256;
    const y = (i * 151 + 43) % 256;
    ctxC.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctxC.beginPath();
    ctxC.arc(x, y, 1.0, 0, Math.PI * 2);
    ctxC.fill();
  }

  cachedSnow = {
    map: finalizeTexture(cColor, true, 12, 12),
    bumpMap: finalizeTexture(cBump, false, 12, 12),
  };
  return cachedSnow;
}

export function getStoneTextures(): TexturePair {
  if (cachedStone) return cachedStone;

  const [cColor, ctxC] = makeCanvas(256, 256);
  const [cBump, ctxB] = makeCanvas(256, 256);

  // Deep recessed mortar base
  ctxC.fillStyle = '#232832';
  ctxC.fillRect(0, 0, 256, 256);
  ctxB.fillStyle = '#262626';
  ctxB.fillRect(0, 0, 256, 256);

  // Irregular rounded riverstones with radial highlight & frost dusting
  const rows = 7;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 4 + (r % 2);
    const colW = 256 / cols;
    const offset = (r % 2) * (colW * 0.45);
    for (let c = -1; c <= cols; c++) {
      const cx = c * colW + offset + colW * 0.5;
      const cy = r * rowH + rowH * 0.5;
      const rx = colW * (0.4 + ((r * 7 + c * 11) % 5) * 0.02);
      const ry = rowH * (0.38 + ((r * 13 + c * 5) % 4) * 0.025);
      const tilt = (((r * 19 + c * 23) % 10) - 5) * 0.04;

      const shade = 74 + ((r * 17 + c * 29) % 38);
      const warm = (r + c) % 3 === 0 ? 11 : 2;
      const stoneGrad = ctxC.createRadialGradient(cx - rx * 0.25, cy - ry * 0.25, 2, cx, cy, rx * 1.15);
      stoneGrad.addColorStop(0, `rgb(${shade + warm + 22}, ${shade + 22}, ${shade + 26})`);
      stoneGrad.addColorStop(0.75, `rgb(${shade + warm}, ${shade + 2}, ${shade + 8})`);
      stoneGrad.addColorStop(1, `rgb(${shade - 18}, ${shade - 16}, ${shade - 10})`);

      ctxC.fillStyle = stoneGrad;
      ctxC.beginPath();
      ctxC.ellipse(cx, cy, rx, ry, tilt, 0, Math.PI * 2);
      ctxC.fill();

      const bGrad = ctxB.createRadialGradient(cx, cy, 2, cx, cy, rx);
      bGrad.addColorStop(0, '#e2e2e2');
      bGrad.addColorStop(0.85, '#969696');
      bGrad.addColorStop(1, '#323232');
      ctxB.fillStyle = bGrad;
      ctxB.beginPath();
      ctxB.ellipse(cx, cy, rx, ry, tilt, 0, Math.PI * 2);
      ctxB.fill();
    }
  }

  cachedStone = {
    map: finalizeTexture(cColor, true, 1, 2),
    bumpMap: finalizeTexture(cBump, false, 1, 2),
  };
  return cachedStone;
}

export function getFloorTextures(): TexturePair {
  if (cachedFloor) return cachedFloor;

  const [cColor, ctxC] = makeCanvas(512, 512);
  const [cBump, ctxB] = makeCanvas(512, 512);

  ctxC.fillStyle = '#5a3a24';
  ctxC.fillRect(0, 0, 512, 512);
  ctxB.fillStyle = '#909090';
  ctxB.fillRect(0, 0, 512, 512);

  const planks = 10;
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    const d = ((i * 23) % 14) - 7;
    ctxC.fillStyle = `rgb(${94 + d}, ${61 + d}, ${38 + Math.floor(d * 0.5)})`;
    ctxC.fillRect(x, 0, pw - 2, 512);
    ctxC.fillStyle = '#2d1a0e';
    ctxC.fillRect(x + pw - 2, 0, 2, 512);
    ctxB.fillStyle = '#2a2a2a';
    ctxB.fillRect(x + pw - 2, 0, 2, 512);
  }

  cachedFloor = {
    map: finalizeTexture(cColor, true, 3, 3),
    bumpMap: finalizeTexture(cBump, false, 3, 3),
  };
  return cachedFloor;
}

export function getWindowGlowTexture(): THREE.CanvasTexture {
  if (cachedWindowGlow) return cachedWindowGlow;

  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 145, 16, 128, 128, 160);
  grad.addColorStop(0, '#fff2c9');
  grad.addColorStop(0.35, '#ffbe6b');
  grad.addColorStop(0.75, '#d6782a');
  grad.addColorStop(1, '#7a3812');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const spots = [
    [76, 175, 22, 'rgba(255,244,204,0.35)'],
    [182, 162, 18, 'rgba(255,222,148,0.3)'],
    [118, 92, 26, 'rgba(255,230,170,0.22)'],
  ] as const;
  for (const [sx, sy, sr, col] of spots) {
    const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  cachedWindowGlow = finalizeTexture(canvas, true);
  return cachedWindowGlow;
}

export function getSoftGlowTexture(): THREE.CanvasTexture {
  if (cachedSoftGlow) return cachedSoftGlow;
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 232, 176, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 182, 92, 0.55)');
  grad.addColorStop(0.65, 'rgba(255, 140, 52, 0.16)');
  grad.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  cachedSoftGlow = new THREE.CanvasTexture(canvas);
  cachedSoftGlow.colorSpace = THREE.SRGBColorSpace;
  cachedSoftGlow.needsUpdate = true;
  return cachedSoftGlow;
}

export function getRugTexture(): THREE.CanvasTexture {
  if (cachedRug) return cachedRug;
  const [canvas, ctx] = makeCanvas(256, 256);

  ctx.fillStyle = '#6f2226';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#e7d8c1';
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, 224, 224);

  ctx.strokeStyle = '#c89a4b';
  ctx.lineWidth = 4;
  ctx.strokeRect(30, 30, 196, 196);

  ctx.strokeStyle = 'rgba(231, 216, 193, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 56; y <= 200; y += 36) {
    for (let x = 56; x <= 200; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x + 10, y);
      ctx.lineTo(x, y + 10);
      ctx.lineTo(x - 10, y);
      ctx.closePath();
      ctx.stroke();
    }
  }

  cachedRug = finalizeTexture(canvas, true);
  return cachedRug;
}

export interface CountdownCanvasDrawer {
  texture: THREE.CanvasTexture;
  draw: (days: number, hours: number, mins: number, secs: number, isChristmas: boolean) => void;
}

export function createCountdownCanvas(): CountdownCanvasDrawer {
  const w = 512;
  const h = 420;
  const [canvas, ctx] = makeCanvas(w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  let lastKey = '';

  const draw = (days: number, hours: number, mins: number, secs: number, isChristmas: boolean) => {
    const key = isChristmas ? 'xmas' : `${days}-${hours}-${mins}-${secs}`;
    if (key === lastKey) return;
    lastKey = key;

    // Warm dark timber signboard background
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#2a1b12');
    grad.addColorStop(1, '#160d08');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Carved gold frame & corner rivets (generous inner margin so text never touches border)
    ctx.strokeStyle = '#c89b54';
    ctx.lineWidth = 5;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(230, 190, 120, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(27, 27, w - 54, h - 54);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Header
    ctx.fillStyle = '#e6be78';
    ctx.font = '600 22px Georgia, serif';
    ctx.fillText(isChristmas ? 'MERRY CHRISTMAS' : 'UNTIL CHRISTMAS', w / 2, 62, w - 84);

    // Divider line
    ctx.strokeStyle = 'rgba(230, 190, 120, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(96, 88);
    ctx.lineTo(w - 96, 88);
    ctx.stroke();

    const pad = (n: number) => String(n).padStart(2, '0');

    if (isChristmas) {
      ctx.fillStyle = '#fff5e1';
      ctx.font = '600 42px Georgia, serif';
      ctx.fillText('DECEMBER 25', w / 2, 210, w - 96);
      ctx.fillStyle = '#e6be78';
      ctx.font = 'italic 22px Georgia, serif';
      ctx.fillText('Peace & Joy Tonight', w / 2, 268, w - 96);
    } else {
      const rows = [
        { num: pad(days), label: days === 1 ? 'DAY' : 'DAYS', y: 142 },
        { num: pad(hours), label: hours === 1 ? 'HOUR' : 'HOURS', y: 204 },
        { num: pad(mins), label: mins === 1 ? 'MINUTE' : 'MINUTES', y: 266 },
        { num: pad(secs), label: secs === 1 ? 'SECOND' : 'SECONDS', y: 328 },
      ];

      for (const row of rows) {
        // Two-column balanced alignment centered around the board midline
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fff5e1';
        ctx.font = '600 38px Georgia, serif';
        ctx.fillText(row.num, w / 2 - 14, row.y, 130);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#d9b478';
        ctx.font = '500 21px Georgia, serif';
        ctx.fillText(row.label, w / 2 + 10, row.y + 2, 160);
      }
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(245, 239, 230, 0.58)';
    ctx.font = 'italic 16px Georgia, serif';
    ctx.fillText('Click sign to view full countdown', w / 2, 376, w - 90);

    texture.needsUpdate = true;
  };

  draw(0, 0, 0, 0, false);
  return { texture, draw };
}

function seededUnit(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Realistic full-moon texture inspired by lunar photography:
 * cool-silver highlands, basalt maria basins, Tycho/Copernicus ejecta rays, and subtle craters.
 */
export function getMoonTexture(): THREE.CanvasTexture {
  if (cachedMoon) return cachedMoon;

  const size = 512;
  const half = size * 0.5;
  const [canvas, ctx] = makeCanvas(size, size);
  const rng = seededUnit(19690720);

  // Highland pale lunar base
  const baseGrad = ctx.createRadialGradient(half * 0.92, half * 0.88, 30, half, half, half);
  baseGrad.addColorStop(0, '#eaeff6');
  baseGrad.addColorStop(0.55, '#dde3ec');
  baseGrad.addColorStop(0.86, '#c4ccd8');
  baseGrad.addColorStop(1, '#aeb7c6');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Clip all lunar surface detail cleanly inside circular disc
  ctx.save();
  ctx.beginPath();
  ctx.arc(half, half, half - 2, 0, Math.PI * 2);
  ctx.clip();

  // Subtle highland/regolith variation
  for (let i = 0; i < 180; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * half * 0.96;
    const x = half + Math.cos(angle) * dist;
    const y = half + Math.sin(angle) * dist;
    const rad = 14 + rng() * 34;
    const light = rng() > 0.45;
    const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
    g.addColorStop(0, light ? 'rgba(244,248,255,0.09)' : 'rgba(130,140,158,0.08)');
    g.addColorStop(1, 'rgba(200,210,225,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lunar Maria (soft feathered organic basalt basins)
  const maria: [number, number, number, number, number, number][] = [
    [-0.22, -0.32, 114, 88, -0.25, 0.34],
    [-0.44, 0.02, 118, 148, 0.22, 0.31],
    [-0.36, -0.14, 76, 70, 0.1, 0.26],
    [0.18, -0.34, 84, 72, 0.18, 0.32],
    [0.29, -0.02, 88, 76, -0.32, 0.30],
    [0.14, -0.14, 52, 42, 0.1, 0.26],
    [0.52, -0.24, 42, 34, 0.15, 0.34],
    [0.44, 0.24, 62, 74, 0.28, 0.28],
    [0.16, 0.22, 56, 48, -0.18, 0.26],
    [-0.26, 0.36, 88, 68, -0.24, 0.25],
    [-0.50, 0.32, 54, 48, 0.12, 0.24],
    [-0.08, -0.60, 92, 30, -0.06, 0.29],
  ];

  for (const [nx, ny, rx, ry, rot, dark] of maria) {
    const mx = half + nx * half * 0.85;
    const my = half + ny * half * 0.85;
    for (let lobe = 0; lobe < 5; lobe++) {
      const lx = mx + (rng() - 0.5) * rx * 0.44;
      const ly = my + (rng() - 0.5) * ry * 0.44;
      const lrx = rx * (0.62 + rng() * 0.42);
      const lry = ry * (0.62 + rng() * 0.42);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot + (rng() - 0.5) * 0.5);
      const g = ctx.createRadialGradient(0, 0, lrx * 0.04, 0, 0, Math.max(lrx, lry));
      g.addColorStop(0, `rgba(76, 86, 104, ${dark * 0.48})`);
      g.addColorStop(0.5, `rgba(92, 102, 120, ${dark * 0.32})`);
      g.addColorStop(0.82, `rgba(118, 128, 145, ${dark * 0.11})`);
      g.addColorStop(1, 'rgba(130, 140, 158, 0)');
      ctx.fillStyle = g;
      ctx.scale(1, lry / lrx);
      ctx.beginPath();
      ctx.arc(0, 0, lrx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Bright Ray Craters (Tycho & Copernicus) with subtle radial ejecta streaks
  const rayCraters: [number, number, number, number][] = [
    [half + 0.18 * half * 0.85, half + 0.56 * half * 0.85, 10, 130], // Tycho
    [half - 0.30 * half * 0.85, half + 0.04 * half * 0.85, 8, 82], // Copernicus
    [half - 0.48 * half * 0.85, half - 0.02 * half * 0.85, 6, 52], // Kepler
  ];
  for (const [cx, cy, rCore, rayLen] of rayCraters) {
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, rayLen * 0.65);
    glow.addColorStop(0, 'rgba(246, 250, 255, 0.24)');
    glow.addColorStop(0.4, 'rgba(232, 240, 252, 0.08)');
    glow.addColorStop(1, 'rgba(220, 232, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, rayLen * 0.65, 0, Math.PI * 2);
    ctx.fill();

    for (let r = 0; r < 12; r++) {
      const ang = rng() * Math.PI * 2;
      const len = rayLen * (0.42 + rng() * 0.62);
      const rg = ctx.createLinearGradient(cx, cy, cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      rg.addColorStop(0, 'rgba(245, 249, 255, 0.16)');
      rg.addColorStop(0.55, 'rgba(235, 242, 252, 0.05)');
      rg.addColorStop(1, 'rgba(235, 242, 252, 0)');
      ctx.strokeStyle = rg;
      ctx.lineWidth = 1.4 + rng() * 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      ctx.stroke();
    }

    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, rCore * 0.7);
    core.addColorStop(0, 'rgba(248, 251, 255, 0.45)');
    core.addColorStop(1, 'rgba(248, 251, 255, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, rCore * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft feathered lunar impact craters (no hard bubble outlines)
  for (let i = 0; i < 48; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * half * 0.88;
    const x = half + Math.cos(angle) * dist;
    const y = half + Math.sin(angle) * dist;
    const rad = 4 + Math.pow(rng(), 2.3) * 18;

    const bowl = ctx.createRadialGradient(x - rad * 0.16, y - rad * 0.16, rad * 0.1, x, y, rad);
    bowl.addColorStop(0, 'rgba(78, 88, 106, 0.22)');
    bowl.addColorStop(0.68, 'rgba(98, 108, 126, 0.12)');
    bowl.addColorStop(0.88, 'rgba(232, 238, 246, 0.14)');
    bowl.addColorStop(1, 'rgba(200, 210, 224, 0)');
    ctx.fillStyle = bowl;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle natural lunar regolith grain
  for (let i = 0; i < 540; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * half * 0.96;
    const x = half + Math.cos(angle) * dist;
    const y = half + Math.sin(angle) * dist;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(244,248,255,0.08)' : 'rgba(66,76,94,0.09)';
    ctx.beginPath();
    ctx.arc(x, y, 0.8 + rng() * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedMoon = tex;
  return cachedMoon;
}

function drawLeapingReindeer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  stridePhase: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Subtle bounding tilt
  ctx.rotate(-0.14 + Math.sin(stridePhase) * 0.08);

  // Slender torso
  ctx.beginPath();
  ctx.moveTo(-18, 2);
  ctx.quadraticCurveTo(-4, -9, 15, -4);
  ctx.quadraticCurveTo(21, 1, 16, 7);
  ctx.quadraticCurveTo(0, 10, -15, 7);
  ctx.quadraticCurveTo(-20, 5, -18, 2);
  ctx.fill();

  // Short upturned tail
  ctx.beginPath();
  ctx.moveTo(-17, 1);
  ctx.quadraticCurveTo(-23, -4, -21, -7);
  ctx.lineTo(-16, 3);
  ctx.fill();

  // Arched neck & uplifted proud head/muzzle
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.quadraticCurveTo(18, -14, 21, -24);
  ctx.lineTo(26, -24);
  ctx.lineTo(24, -10);
  ctx.quadraticCurveTo(19, 1, 13, 6);
  ctx.closePath();
  ctx.fill();

  // Head & tapered snout facing +X
  ctx.beginPath();
  ctx.moveTo(19, -25);
  ctx.quadraticCurveTo(26, -29, 34, -24);
  ctx.quadraticCurveTo(35, -21, 29, -19);
  ctx.quadraticCurveTo(23, -18, 19, -21);
  ctx.closePath();
  ctx.fill();

  // Small ear
  ctx.beginPath();
  ctx.moveTo(20, -25);
  ctx.lineTo(16, -30);
  ctx.lineTo(22, -27);
  ctx.closePath();
  ctx.fill();

  // Branched antlers
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(22, -26);
  ctx.quadraticCurveTo(19, -37, 14, -44);
  ctx.moveTo(19, -34);
  ctx.lineTo(24, -39);
  ctx.moveTo(17, -38);
  ctx.lineTo(12, -40);
  ctx.moveTo(24, -26);
  ctx.quadraticCurveTo(25, -36, 22, -43);
  ctx.moveTo(24, -34);
  ctx.lineTo(28, -38);
  ctx.stroke();

  // Gracefully extended leaping forelegs & trailing hind legs
  const legLift = Math.sin(stridePhase) * 2.2;
  ctx.lineWidth = 2.6;
  // Foreleg 1 (raised bent)
  ctx.beginPath();
  ctx.moveTo(12, 4);
  ctx.lineTo(22, 11 - legLift);
  ctx.lineTo(19, 19 - legLift);
  ctx.stroke();

  // Foreleg 2 (reaching forward)
  ctx.beginPath();
  ctx.moveTo(14, 4);
  ctx.lineTo(27, 8 + legLift * 0.5);
  ctx.lineTo(31, 15 + legLift * 0.5);
  ctx.stroke();

  // Hind leg 1 (kicking back)
  ctx.beginPath();
  ctx.moveTo(-13, 5);
  ctx.lineTo(-24, 13 + legLift);
  ctx.lineTo(-32, 18 + legLift);
  ctx.stroke();

  // Hind leg 2 (trailing)
  ctx.beginPath();
  ctx.moveTo(-11, 6);
  ctx.lineTo(-20, 16 - legLift * 0.4);
  ctx.lineTo(-27, 22 - legLift * 0.4);
  ctx.stroke();

  ctx.restore();
}

/**
 * Pure dark ink silhouette of Santa's sleigh and 4 leaping reindeer inspired by classic moonlit Christmas imagery.
 */
export function getSantaSilhouetteTexture(): THREE.CanvasTexture {
  if (cachedSantaSilhouette) return cachedSantaSilhouette;

  const w = 512;
  const h = 192;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  const ink = '#060a12';
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- Sleigh Runner & Struts (left side, x: 34..148) ---
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(32, 148);
  ctx.bezierCurveTo(22, 148, 22, 134, 34, 135);
  ctx.moveTo(30, 148);
  ctx.lineTo(132, 138);
  ctx.bezierCurveTo(150, 136, 152, 114, 136, 116);
  ctx.stroke();

  // Runner struts
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(52, 145);
  ctx.lineTo(54, 128);
  ctx.moveTo(86, 142);
  ctx.lineTo(86, 126);
  ctx.moveTo(118, 139);
  ctx.lineTo(116, 122);
  ctx.stroke();

  // --- Ornate Scalloped Sleigh Body ---
  ctx.beginPath();
  ctx.moveTo(40, 129);
  ctx.bezierCurveTo(32, 110, 28, 92, 42, 86);
  ctx.quadraticCurveTo(54, 83, 62, 102);
  ctx.quadraticCurveTo(84, 105, 102, 102);
  ctx.quadraticCurveTo(114, 84, 128, 88);
  ctx.bezierCurveTo(142, 92, 136, 114, 124, 124);
  ctx.quadraticCurveTo(82, 133, 40, 129);
  ctx.closePath();
  ctx.fill();

  // Toy Sack nestled in back of sleigh
  ctx.beginPath();
  ctx.moveTo(46, 98);
  ctx.bezierCurveTo(40, 82, 52, 70, 66, 75);
  ctx.bezierCurveTo(78, 80, 74, 96, 68, 103);
  ctx.closePath();
  ctx.fill();

  // --- Santa Silhouette holding Reins ---
  // Torso & coat
  ctx.beginPath();
  ctx.moveTo(74, 106);
  ctx.quadraticCurveTo(72, 82, 86, 78);
  ctx.quadraticCurveTo(100, 78, 102, 104);
  ctx.closePath();
  ctx.fill();

  // Head & classic drooping pom-pom hat
  ctx.beginPath();
  ctx.arc(92, 72, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(85, 70);
  ctx.quadraticCurveTo(86, 56, 72, 60);
  ctx.quadraticCurveTo(80, 66, 97, 68);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(70, 61, 3.0, 0, Math.PI * 2);
  ctx.fill();

  // Extended arm gripping reins
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(96, 86);
  ctx.lineTo(116, 84);
  ctx.stroke();

  // --- 4 Leaping Antlered Reindeer (tighter & bolder silhouette so all 4 read sharply against the moon) ---
  drawLeapingReindeer(ctx, 198, 98, 1.02, 0.3);
  drawLeapingReindeer(ctx, 272, 90, 1.04, 1.8);
  drawLeapingReindeer(ctx, 346, 82, 1.06, 3.2);
  drawLeapingReindeer(ctx, 420, 74, 1.08, 4.7);

  // --- Delicate Curved Reins Connecting Sleigh to All Reindeer ---
  ctx.lineWidth = 1.6;
  const reinPairs: [number, number, number, number][] = [
    [116, 84, 214, 83],
    [116, 86, 198, 94],
    [214, 83, 288, 75],
    [288, 75, 362, 67],
    [362, 67, 438, 59],
  ];
  for (const [x1, y1, x2, y2] of reinPairs) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) * 0.5, Math.max(y1, y2) + 12, x2, y2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSantaSilhouette = tex;
  return cachedSantaSilhouette;
}

/**
 * Weathered cedar plank color & bump textures for the lakeside dock and floating timber raft.
 */
export function getWeatheredPlankTextures(): TexturePair {
  if (cachedWeatheredPlanks) return cachedWeatheredPlanks;

  const [cColor, ctxC] = makeCanvas(256, 256);
  const [cBump, ctxB] = makeCanvas(256, 256);
  const rng = seededUnit(9817);

  ctxC.fillStyle = '#33251c';
  ctxC.fillRect(0, 0, 256, 256);
  ctxB.fillStyle = '#707070';
  ctxB.fillRect(0, 0, 256, 256);

  const plankCount = 6;
  const ph = 256 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * ph;
    const tone = Math.floor((rng() - 0.5) * 16);
    const r = 82 + tone;
    const g = 61 + Math.floor(tone * 0.7);
    const b = 46 + Math.floor(tone * 0.5);

    const grad = ctxC.createLinearGradient(0, y0, 0, y0 + ph);
    grad.addColorStop(0, '#1e140e');
    grad.addColorStop(0.08, `rgb(${r - 12}, ${g - 10}, ${b - 8})`);
    grad.addColorStop(0.5, `rgb(${r + 8}, ${g + 7}, ${b + 5})`);
    grad.addColorStop(0.9, `rgb(${r - 10}, ${g - 8}, ${b - 6})`);
    grad.addColorStop(1, '#19100b');
    ctxC.fillStyle = grad;
    ctxC.fillRect(0, y0, 256, ph);

    const bGrad = ctxB.createLinearGradient(0, y0, 0, y0 + ph);
    bGrad.addColorStop(0, '#202020');
    bGrad.addColorStop(0.12, '#a8a8a8');
    bGrad.addColorStop(0.5, '#d6d6d6');
    bGrad.addColorStop(0.88, '#969696');
    bGrad.addColorStop(1, '#202020');
    ctxB.fillStyle = bGrad;
    ctxB.fillRect(0, y0, 256, ph);

    // Fine wood grain striations & frost seam dusting
    for (let s = 0; s < 14; s++) {
      const sy = y0 + 4 + (s / 14) * (ph - 8);
      ctxC.fillStyle = s % 2 === 0 ? 'rgba(24,14,8,0.12)' : 'rgba(175,165,155,0.08)';
      ctxC.fillRect(0, sy, 256, 1.2);
      ctxB.fillStyle = s % 2 === 0 ? 'rgba(65,65,65,0.2)' : 'rgba(200,200,200,0.15)';
      ctxB.fillRect(0, sy, 256, 1.1);
    }

    // Iron peg/nail heads near plank edges
    for (const nx of [20, 236]) {
      ctxC.fillStyle = 'rgba(22, 18, 18, 0.72)';
      ctxC.beginPath();
      ctxC.arc(nx, y0 + ph * 0.34, 2.0, 0, Math.PI * 2);
      ctxC.arc(nx, y0 + ph * 0.68, 2.0, 0, Math.PI * 2);
      ctxC.fill();
    }
  }

  cachedWeatheredPlanks = {
    map: finalizeTexture(cColor, true, 1, 1),
    bumpMap: finalizeTexture(cBump, false, 1, 1),
  };
  return cachedWeatheredPlanks;
}
