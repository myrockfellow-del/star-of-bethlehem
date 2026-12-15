import * as THREE from 'three';

let cachedCorduroyBump: THREE.CanvasTexture | null = null;
let cachedDeepCorduroyBump: THREE.CanvasTexture | null = null;
let cachedPlushBump: THREE.CanvasTexture | null = null;
let cachedSherpaBump: THREE.CanvasTexture | null = null;
let cachedVelourBump: THREE.CanvasTexture | null = null;
let cachedShaggyFurPair: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let cachedVelvetBump: THREE.CanvasTexture | null = null;
let cachedCoverColor: THREE.CanvasTexture | null = null;
let cachedCoverFoil: THREE.CanvasTexture | null = null;
let cachedCoverRoughness: THREE.CanvasTexture | null = null;
let cachedInteriorBackdrop: THREE.CanvasTexture | null = null;
let cachedRinkColor: THREE.CanvasTexture | null = null;
let cachedRinkRoughness: THREE.CanvasTexture | null = null;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ribbed corduroy bump map for tree trunk, wooden fence, and Jellycat short legs */
export function getCorduroyBumpMap(): THREE.CanvasTexture {
  if (cachedCorduroyBump) return cachedCorduroyBump;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const stripes = 32;
  const stripeW = canvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    const grad = ctx.createLinearGradient(i * stripeW, 0, (i + 1) * stripeW, 0);
    grad.addColorStop(0, '#2a2a2a');
    grad.addColorStop(0.5, '#e8e8e8');
    grad.addColorStop(1, '#2a2a2a');
    ctx.fillStyle = grad;
    ctx.fillRect(i * stripeW, 0, stripeW, canvas.height);
  }

  // Subtle woven cross-grain
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let y = 0; y < canvas.height; y += 3) {
    ctx.fillRect(0, y, canvas.width, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedCorduroyBump = tex;
  return tex;
}

/** Soft plush / fleece micro-fuzz bump map for the Christmas tree and Amuseables characters */
export function getPlushBumpMap(): THREE.CanvasTexture {
  if (cachedPlushBump) return cachedPlushBump;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Soft fuzzy dabs
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 1 + Math.random() * 2.6;
    const v = Math.floor(90 + Math.random() * 140);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  cachedPlushBump = tex;
  return tex;
}

/** Fine linen/velvet paper bump map for the pop-up card exterior and oatmeal interior */
export function getVelvetPaperBumpMap(): THREE.CanvasTexture {
  if (cachedVelvetBump) return cachedVelvetBump;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, 0, 1, 256);
  }
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = Math.random() > 0.5 ? 210 : 50;
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedVelvetBump = tex;
  return tex;
}

/** Frosted ice skating rink roughness map with subtle skate swirls */
export function getRinkRoughnessMap(): THREE.CanvasTexture {
  if (cachedRinkRoughness) return cachedRinkRoughness;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#383838'; // ~0.22 base roughness
  ctx.fillRect(0, 0, 512, 512);

  // Subtle skate blade arcs
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const radius = 85 + Math.random() * 145;
    const start = Math.random() * Math.PI * 2;
    const len = 0.4 + Math.random() * 1.4;
    ctx.beginPath();
    ctx.arc(256, 256, radius, start, start + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  cachedRinkRoughness = tex;
  return tex;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** Royal Velvet Red cover texture with embossed Champagne Gold Foil typography, metalness & roughness maps */
export function getCardCoverTextures(): {
  map: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  if (cachedCoverColor && cachedCoverFoil && cachedCoverRoughness) {
    return {
      map: cachedCoverColor,
      metalnessMap: cachedCoverFoil,
      roughnessMap: cachedCoverRoughness,
    };
  }

  const w = 1024;
  const h = 1024;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = w;
  metalCanvas.height = h;
  const mctx = metalCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d')!;

  // Base royal velvet red gradient
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 80, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#962731');
  bg.addColorStop(0.65, '#7B1E26');
  bg.addColorStop(1, '#541017');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Non-metallic matte velvet default
  mctx.fillStyle = '#080808';
  mctx.fillRect(0, 0, w, h);
  rctx.fillStyle = '#dcdcdc'; // ~0.86 matte velvet roughness
  rctx.fillRect(0, 0, w, h);

  // Subtle fabric weave overlay
  ctx.fillStyle = 'rgba(255, 238, 220, 0.035)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  const drawFoilShape = (drawFn: (c: CanvasRenderingContext2D, mode: 'color' | 'metal' | 'rough') => void) => {
    ctx.save();
    drawFn(ctx, 'color');
    ctx.restore();

    mctx.save();
    drawFn(mctx, 'metal');
    mctx.restore();

    rctx.save();
    drawFn(rctx, 'rough');
    rctx.restore();
  };

  // Double gold stitched border frame
  drawFoilShape((c, mode) => {
    c.strokeStyle = mode === 'metal' ? '#ececec' : mode === 'rough' ? '#383838' : '#E5C158';
    c.lineWidth = 6;
    c.strokeRect(54, 54, w - 108, h - 108);

    c.setLineDash([14, 12]);
    c.lineWidth = 3;
    c.strokeStyle = mode === 'metal' ? '#dddddd' : mode === 'rough' ? '#424242' : '#F2D680';
    c.strokeRect(76, 76, w - 152, h - 152);
  });

  // Corner little foil stars
  const corners = [
    [118, 118],
    [w - 118, 118],
    [118, h - 118],
    [w - 118, h - 118],
  ];
  drawFoilShape((c, mode) => {
    c.fillStyle = mode === 'metal' ? '#f0f0f0' : mode === 'rough' ? '#303030' : '#E5C158';
    for (const [cx, cy] of corners) {
      drawFourPointStar(c, cx, cy, 22, 6.5);
      c.fill();
    }
  });

  // Top Bethlehem radiant 4-point star emblem
  drawFoilShape((c, mode) => {
    c.fillStyle = mode === 'metal' ? '#f6f6f6' : mode === 'rough' ? '#2c2c2c' : '#FFD166';
    drawFourPointStar(c, w / 2, 230, 76, 20);
    c.fill();

    c.strokeStyle = mode === 'metal' ? '#e0e0e0' : mode === 'rough' ? '#3c3c3c' : '#E5C158';
    c.lineWidth = 4;
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      c.beginPath();
      c.moveTo(w / 2 + Math.cos(a) * 24, 230 + Math.sin(a) * 24);
      c.lineTo(w / 2 + Math.cos(a) * 54, 230 + Math.sin(a) * 54);
      c.stroke();
    }
  });

  // Cute felt beady-eye star badge in the middle-bottom
  ctx.save();
  ctx.fillStyle = '#386B59';
  ctx.beginPath();
  ctx.arc(w / 2, 740, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = '#E5C158';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.setLineDash([]);

  // Minimalist tiny beady eyes + smile on the felt badge
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(w / 2 - 20, 742, 6.5, 0, Math.PI * 2);
  ctx.arc(w / 2 + 20, 742, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(w / 2 - 22, 740, 2.0, 0, Math.PI * 2);
  ctx.arc(w / 2 + 18, 740, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(w / 2, 746, 11, 0.25 * Math.PI, 0.75 * Math.PI);
  ctx.stroke();
  ctx.restore();

  // Embossed Champagne Gold Foil Titles
  drawFoilShape((c, mode) => {
    const col = (hex: string, m: string, r: string) =>
      mode === 'metal' ? m : mode === 'rough' ? r : hex;
    c.textAlign = 'center';
    c.textBaseline = 'middle';

    c.font = '900 78px "Zen Maru Gothic", "Microsoft JhengHei", sans-serif';
    c.fillStyle = col('#E8C55C', '#f2f2f2', '#323232');
    c.fillText('The Wishing Tree', w / 2, 392);

    c.font = '700 40px "Zen Maru Gothic", "Microsoft JhengHei", sans-serif';
    c.fillStyle = col('#F5DC90', '#e4e4e4', '#3b3b3b');
    c.fillText('Star of Bethlehem', w / 2, 468);

    c.font = '700 38px "Fredoka", sans-serif';
    c.fillStyle = col('#E8C55C', '#ececec', '#343434');
    c.fillText('Star of Bethlehem', w / 2, 558);

    c.font = '700 26px "Quicksand", sans-serif';
    c.fillStyle = col('#F2D88E', '#dadada', '#444444');
    c.fillText('A POP-UP NOEL', w / 2, 608);

    c.font = '700 24px "Zen Maru Gothic", sans-serif';
    c.fillStyle = col('#E8C55C', '#c8c8c8', '#4a4a4a');
    c.fillText('Scroll to unfold', w / 2, 875);
  });

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = 8;

  const metalTex = new THREE.CanvasTexture(metalCanvas);
  metalTex.anisotropy = 4;

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.anisotropy = 4;

  cachedCoverColor = colorTex;
  cachedCoverFoil = metalTex;
  cachedCoverRoughness = roughTex;
  return { map: colorTex, metalnessMap: metalTex, roughnessMap: roughTex };
}

/**
 * Luxury Pop-Up Card Interior Backdrop:
 * Oatmeal cream linen frame with delicate champagne-gold stitched trim & corner filigree,
 * framing a dreamy midnight-blue starlit storybook arch with soft stardust halo behind the tree!
 */
export function getCardInteriorBackdropTexture(): THREE.CanvasTexture {
  if (cachedInteriorBackdrop) return cachedInteriorBackdrop;
  const rand = mulberry32(20261211);
  const w = 1024;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // 1. Thick Oatmeal Cream Linen Paper Base (#F3EDE2)
  const paperGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 100, w * 0.5, h * 0.5, w * 0.65);
  paperGrad.addColorStop(0, '#F6F0E6');
  paperGrad.addColorStop(1, '#E9E0D1');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle paper fiber grain
  for (let i = 0; i < 4500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(120,100,80,0.06)';
    ctx.fillRect(x, y, 2, 1.5);
  }

  // 2. Storybook Arch Window Opening into Midnight Bethlehem Starlit Sky
  const archLeft = 104;
  const archRight = w - 104;
  const archBottom = h - 56;
  const archSpringY = 305;
  const archRadius = (archRight - archLeft) / 2;
  const archCx = w / 2;

  const traceArch = (inset = 0) => {
    const l = archLeft + inset;
    const r = archRight - inset;
    const b = archBottom - inset;
    const rad = Math.max(20, archRadius - inset);
    ctx.beginPath();
    ctx.moveTo(l, b);
    ctx.lineTo(l, archSpringY);
    ctx.arc(archCx, archSpringY, rad, Math.PI, 0, false);
    ctx.lineTo(r, b);
    ctx.closePath();
  };

  ctx.save();
  traceArch(0);
  ctx.clip();

  // Deep starry twilight-to-midnight indigo gradient inside arch
  const skyGrad = ctx.createLinearGradient(0, 50, 0, archBottom);
  skyGrad.addColorStop(0, '#0C1530');
  skyGrad.addColorStop(0.52, '#1A284E');
  skyGrad.addColorStop(0.84, '#2E3B63');
  skyGrad.addColorStop(1, '#4C4F6E');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(archLeft, 0, archRight - archLeft, archBottom);

  // Soft warm golden Bethlehem aura behind the treetop star
  const starHalo = ctx.createRadialGradient(archCx, 225, 16, archCx, 225, 290);
  starHalo.addColorStop(0, 'rgba(255, 224, 138, 0.34)');
  starHalo.addColorStop(0.45, 'rgba(229, 193, 88, 0.12)');
  starHalo.addColorStop(1, 'rgba(229, 193, 88, 0.0)');
  ctx.fillStyle = starHalo;
  ctx.fillRect(archLeft, 0, archRight - archLeft, archBottom);

  // Delicate embossed gold constellation dots & sparkling 4-point stars
  for (let i = 0; i < 120; i++) {
    const sx = archLeft + rand() * (archRight - archLeft);
    const sy = 52 + rand() * (archBottom - 190);
    const r = 0.9 + rand() * 2.1;
    ctx.fillStyle = `rgba(255, 240, 196, ${0.28 + rand() * 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hand-drawn golden 4-point storybook stars scattered across upper arch
  const foilStars: [number, number, number][] = [
    [220, 210, 14],
    [325, 145, 10],
    [705, 148, 12],
    [804, 228, 15],
    [195, 360, 9],
    [835, 345, 10],
    [275, 290, 8],
    [755, 285, 8],
  ];
  for (const [sx, sy, sr] of foilStars) {
    ctx.fillStyle = '#F2D27A';
    drawFourPointStar(ctx, sx, sy, sr, sr * 0.28);
    ctx.fill();
  }

  // Delicate crescent moon on upper-left sky
  ctx.save();
  ctx.fillStyle = '#F7DF94';
  ctx.beginPath();
  ctx.arc(245, 175, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#121E40';
  ctx.beginPath();
  ctx.arc(256, 168, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle gold radial Bethlehem sunbeams emanating from behind the star crown
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 215, 132, 0.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(archCx + Math.cos(a) * 40, 225 + Math.sin(a) * 40);
    ctx.lineTo(archCx + Math.cos(a) * 230, 225 + Math.sin(a) * 230);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore(); // end arch clip

  // 3. Champagne-Gold Foil Double Arch Trim & Outer Page Frame
  ctx.strokeStyle = '#D9B44E';
  ctx.lineWidth = 5;
  traceArch(0);
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = '#E8C76A';
  ctx.lineWidth = 2.5;
  traceArch(-16);
  ctx.stroke();
  ctx.restore();

  // Outer card stitched gold frame
  ctx.strokeStyle = '#D9B44E';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Corner little foil stars on the cream paper border
  for (const [cx, cy] of [
    [62, 62],
    [w - 62, 62],
    [62, h - 62],
    [w - 62, h - 62],
  ]) {
    ctx.fillStyle = '#D9B44E';
    drawFourPointStar(ctx, cx, cy, 14, 4.5);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedInteriorBackdrop = tex;
  return tex;
}

/** Dreamy frosted radial ice skating rink color map with subtle skate blade arcs */
export function getRinkColorMap(): THREE.CanvasTexture {
  if (cachedRinkColor) return cachedRinkColor;
  const rand = mulberry32(881225);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  grad.addColorStop(0, '#D7F0FF');
  grad.addColorStop(0.55, '#B6DFF8');
  grad.addColorStop(0.88, '#9AC8EA');
  grad.addColorStop(1, '#DCEEFF');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Soft snow-frost clouds near outer curb
  for (let i = 0; i < 65; i++) {
    const a = rand() * Math.PI * 2;
    const rad = 185 + rand() * 60;
    const x = 256 + Math.cos(a) * rad;
    const y = 256 + Math.sin(a) * rad;
    const r = 16 + rand() * 26;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.32)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate sparkling skate blade figure-8 arcs
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 28; i++) {
    const rad = 115 + rand() * 115;
    const start = rand() * Math.PI * 2;
    const span = 0.5 + rand() * 1.6;
    ctx.beginPath();
    ctx.arc(256, 256, rad, start, start + span);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedRinkColor = tex;
  return tex;
}

/** Curly bouclé / sherpa fleece bump map for Santa's beard, moustache, hat brim & cuffs */
export function getSherpaBumpMap(): THREE.CanvasTexture {
  if (cachedSherpaBump) return cachedSherpaBump;
  const rand = mulberry32(20261225);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#686868';
  ctx.fillRect(0, 0, 512, 512);

  // Overlapping puffy curly wool clusters (wrapped seamlessly)
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 4.5 + rand() * 8.5;

    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        const cx = x + ox;
        const cy = y + oy;
        if (cx < -r || cx > 512 + r || cy < -r || cy > 512 + r) continue;
        const grad = ctx.createRadialGradient(
          cx - r * 0.2,
          cy - r * 0.2,
          r * 0.1,
          cx,
          cy,
          r
        );
        grad.addColorStop(0, 'rgba(248,248,248,0.52)');
        grad.addColorStop(0.65, 'rgba(185,185,185,0.28)');
        grad.addColorStop(1, 'rgba(35,35,35,0.42)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  cachedSherpaBump = tex;
  return tex;
}

/** Fine soft velour / short-pile plush bump map for Snowman body & Santa face/suit */
export function getVelourPlushBumpMap(): THREE.CanvasTexture {
  if (cachedVelourBump) return cachedVelourBump;
  const rand = mulberry32(12242026);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  // Soft microfiber directional grain
  for (let i = 0; i < 9000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 2 + rand() * 4.5;
    const ang = (rand() - 0.5) * 0.8 + Math.PI * 0.5;
    const v = Math.floor(95 + rand() * 125);
    ctx.strokeStyle = `rgba(${v},${v},${v},0.34)`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedVelourBump = tex;
  return tex;
}

/** Tousled frosted caramel-oatmeal shaggy fur textures (color + bump) for Jellycat Reindeer */
export function getShaggyFurTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  if (cachedShaggyFurPair) return cachedShaggyFurPair;
  const rand = mulberry32(991225);
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  // Warm caramel-taupe undercoat
  ctx.fillStyle = '#9D7758';
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#525252';
  bctx.fillRect(0, 0, size, size);

  const strandPalette = [
    '#8B6346',
    '#A8805F',
    '#BC9573',
    '#CEAF90',
    '#E4D0BA', // frosted oatmeal tips!
    '#EFE2D2',
  ];

  // Layered scruffy curly-shaggy strands in multiple directions
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 14;
    const baseAngle = Math.PI * 0.5 + (rand() - 0.5) * 1.45;
    const curl = (rand() - 0.5) * 0.9;
    const mx = x + Math.cos(baseAngle + curl) * (len * 0.5);
    const my = y + Math.sin(baseAngle + curl) * (len * 0.5);
    const ex = x + Math.cos(baseAngle) * len;
    const ey = y + Math.sin(baseAngle) * len;

    const tier = Math.floor(Math.pow(rand(), 0.85) * strandPalette.length);
    const col = strandPalette[Math.min(strandPalette.length - 1, tier)];
    const w = 1.4 + rand() * 2.1;

    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.55 + rand() * 0.35;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();

    const bv = Math.floor(80 + (tier / strandPalette.length) * 170);
    bctx.strokeStyle = `rgba(${bv},${bv},${bv},0.65)`;
    bctx.lineWidth = w * 1.1;
    bctx.lineCap = 'round';
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.quadraticCurveTo(mx, my, ex, ey);
    bctx.stroke();
  }
  ctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.5, 2.5);
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.5, 2.5);

  cachedShaggyFurPair = { map, bumpMap };
  return cachedShaggyFurPair;
}

/** Crisp wide-wale ribbed corduroy bump map for Snowman twig arms & Santa corduroy boots */
export function getDeepCorduroyBumpMap(): THREE.CanvasTexture {
  if (cachedDeepCorduroyBump) return cachedDeepCorduroyBump;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const wales = 26;
  const waleW = canvas.width / wales;
  for (let i = 0; i < wales; i++) {
    const grad = ctx.createLinearGradient(i * waleW, 0, (i + 1) * waleW, 0);
    grad.addColorStop(0, '#141414');
    grad.addColorStop(0.2, '#686868');
    grad.addColorStop(0.5, '#f5f5f5');
    grad.addColorStop(0.8, '#686868');
    grad.addColorStop(1, '#141414');
    ctx.fillStyle = grad;
    ctx.fillRect(i * waleW, 0, waleW, canvas.height);
  }

  // Fine cross-pile fuzzy weave
  for (let y = 0; y < canvas.height; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, canvas.width, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  cachedDeepCorduroyBump = tex;
  return tex;
}

const cachedCorduroyColorMap = new Map<string, THREE.CanvasTexture>();

/** Crisp ribbed corduroy color map (with velvety ridge highlights & dark valleys) */
export function getCorduroyColorMap(
  valleyHex: string,
  midHex: string,
  ridgeHex: string,
  repeatX = 3,
  repeatY = 2
): THREE.CanvasTexture {
  const key = `${valleyHex}_${midHex}_${ridgeHex}_${repeatX}_${repeatY}`;
  const existing = cachedCorduroyColorMap.get(key);
  if (existing) return existing;

  const rand = mulberry32(424242);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const wales = 24;
  const waleW = canvas.width / wales;
  for (let i = 0; i < wales; i++) {
    const grad = ctx.createLinearGradient(i * waleW, 0, (i + 1) * waleW, 0);
    grad.addColorStop(0, valleyHex);
    grad.addColorStop(0.22, midHex);
    grad.addColorStop(0.5, ridgeHex);
    grad.addColorStop(0.78, midHex);
    grad.addColorStop(1, valleyHex);
    ctx.fillStyle = grad;
    ctx.fillRect(i * waleW, 0, waleW, canvas.height);
  }

  // Fuzzy cross-pile fiber grain across each corduroy wale
  for (let i = 0; i < 4000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2.5, 1.2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  cachedCorduroyColorMap.set(key, tex);
  return tex;
}

let cachedPeppermintTex: THREE.CanvasTexture | null = null;
let cachedCandyStripeTex: THREE.CanvasTexture | null = null;

/** Classic red-and-white spiral peppermint swirl candy texture */
export function getPeppermintSwirlTexture(): THREE.CanvasTexture {
  if (cachedPeppermintTex) return cachedPeppermintTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, size, size);

  const wedges = 6;
  for (let w = 0; w < wedges; w++) {
    const startAngle = (w / wedges) * Math.PI * 2;
    ctx.fillStyle = '#E62B45';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let r = 0; r <= size * 0.55; r += 4) {
      const a = startAngle + r * 0.022;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    for (let r = size * 0.55; r >= 0; r -= 4) {
      const a = startAngle + Math.PI / wedges + r * 0.022;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedPeppermintTex = tex;
  return tex;
}

/** Diagonal red-and-white candy cane stripe texture */
export function getCandyCaneStripeTexture(): THREE.CanvasTexture {
  if (cachedCandyStripeTex) return cachedCandyStripeTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#E3263F';
  ctx.lineWidth = 34;
  for (let i = -size; i < size * 2; i += 80) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.5);
  cachedCandyStripeTex = tex;
  return tex;
}
