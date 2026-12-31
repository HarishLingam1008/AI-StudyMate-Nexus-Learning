import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  opts?: { repeat?: [number, number]; isColor?: boolean; anisotropy?: number }
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts?.isColor === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(opts?.anisotropy ?? 4, 8);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  if (opts?.repeat) {
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Fine pebbled bookbinding leather / linen texture for luxury academic covers.
 */
export function createLeatherTexture(baseHex = '#0f5132'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Fine woven linen/grain micro-texture
  for (let i = 0; i < 4200; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 24634.6345) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(px, py, 2, 1.5);
  }
  return finalizeTexture(canvas, { repeat: [1, 1], isColor: true });
}

/**
 * Warm cream academic page texture with subtle rules, margin line, and delicate printed rows.
 */
export function createBookPageTexture(variant: 'left' | 'right' | 'notes' = 'right'): THREE.CanvasTexture {
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  if (variant === 'left') {
    grad.addColorStop(0, '#f7f3e8');
    grad.addColorStop(0.84, '#fcfaf3');
    grad.addColorStop(1, '#dfd8c7');
  } else {
    grad.addColorStop(0, '#dfd8c7');
    grad.addColorStop(0.16, '#fcfaf3');
    grad.addColorStop(1, '#f5f0e3');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical red margin line for notes
  if (variant === 'notes') {
    ctx.strokeStyle = 'rgba(227, 66, 52, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(74, 38);
    ctx.lineTo(74, h - 38);
    ctx.stroke();
  }

  // Ruled header block
  ctx.fillStyle = 'rgba(15, 81, 50, 0.65)';
  ctx.fillRect(58, 56, 170, 9);
  ctx.fillStyle = 'rgba(201, 152, 56, 0.72)';
  ctx.fillRect(58, 74, 84, 3);

  // Delicate abstract typographic rows / ruled lines
  for (let y = 108; y < h - 56; y += 26) {
    if (variant === 'notes') {
      ctx.strokeStyle = 'rgba(15, 81, 50, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(44, y);
      ctx.lineTo(w - 44, y);
      ctx.stroke();
    } else {
      const lineLen = 280 + Math.sin(y * 0.17) * 90;
      ctx.fillStyle = 'rgba(20, 42, 32, 0.19)';
      ctx.fillRect(58, y, lineLen, 5);
      if (y === 290 || y === 472) {
        ctx.fillStyle = 'rgba(15, 81, 50, 0.08)';
        ctx.fillRect(58, y + 10, w - 116, 48);
        ctx.strokeStyle = 'rgba(15, 81, 50, 0.28)';
        ctx.strokeRect(58, y + 10, w - 116, 48);
        y += 52;
      }
    }
  }

  return finalizeTexture(canvas, { isColor: true });
}

/**
 * Brushed antique brass / gold directional metal roughness texture.
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#d4af59';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = 200 + Math.floor(Math.sin(y * 0.7) * 18 + Math.cos(y * 2.3) * 12);
    ctx.fillStyle = `rgba(${shade}, ${shade - 32}, ${shade - 98}, 0.28)`;
    ctx.fillRect(0, y, size, 1);
  }
  return finalizeTexture(canvas, { repeat: [2, 2], isColor: true });
}

/**
 * Stylized editorial globe map in Bottle Green oceans, warm ivory continents, and brass graticule lines.
 */
export function createGlobeTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich Bottle Green ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0, '#135c3b');
  ocean.addColorStop(0.5, '#0f4c30');
  ocean.addColorStop(1, '#093420');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  // Subtle latitude / longitude brass grid
  ctx.strokeStyle = 'rgba(245, 197, 99, 0.24)';
  ctx.lineWidth = 1.25;
  for (let lat = 1; lat < 8; lat++) {
    const y = (h / 8) * lat;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let lon = 0; lon < 16; lon++) {
    const x = (w / 16) * lon;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Stylized warm parchment/gold continent silhouettes
  ctx.fillStyle = '#efe6d0';
  ctx.strokeStyle = 'rgba(201, 152, 56, 0.65)';
  ctx.lineWidth = 2;

  const drawLand = (pts: Array<[number, number]>) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  // North America
  drawLand([[110, 95], [220, 82], [295, 128], [260, 192], [235, 224], [190, 220], [160, 185], [105, 152]]);
  // South America
  drawLand([[248, 252], [312, 265], [338, 325], [296, 405], [272, 428], [256, 360], [238, 298]]);
  // Europe
  drawLand([[460, 102], [538, 92], [568, 134], [545, 178], [488, 174], [452, 146]]);
  // Africa
  drawLand([[462, 192], [548, 190], [608, 245], [585, 342], [542, 392], [504, 342], [478, 272]]);
  // Asia
  drawLand([[565, 92], [755, 86], [852, 132], [818, 202], [748, 248], [678, 255], [630, 212], [575, 182]]);
  // India peninsula highlight in subtle antique gold
  ctx.fillStyle = '#e7cf98';
  drawLand([[674, 212], [708, 215], [716, 262], [692, 298], [668, 255]]);
  // Australia
  ctx.fillStyle = '#efe6d0';
  drawLand([[792, 322], [888, 318], [912, 378], [855, 404], [798, 375]]);

  // Equator accent line in Vermilion
  ctx.strokeStyle = 'rgba(227, 66, 52, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  return finalizeTexture(canvas, { isColor: true, anisotropy: 8 });
}

/**
 * Soft radial contact shadow plane texture to ground 3D hero subjects smoothly.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(5, 22, 14, 0.58)');
  grad.addColorStop(0.55, 'rgba(5, 22, 14, 0.22)');
  grad.addColorStop(1, 'rgba(5, 22, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-DPI floating card face texture for 3D Quiz Cards & Flashcards.
 */
export function createCardFaceTexture(opts: {
  kicker: string;
  title: string;
  lines: string[];
  accentHex?: string;
  dark?: boolean;
}): THREE.CanvasTexture {
  const w = 512;
  const h = 340;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (opts.dark) {
    bg.addColorStop(0, '#0f5132');
    bg.addColorStop(1, '#082c1b');
  } else {
    bg.addColorStop(0, '#fffefb');
    bg.addColorStop(1, '#f1ece0');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Inner architectural hairline frame
  ctx.strokeStyle = opts.dark ? 'rgba(245, 197, 99, 0.42)' : 'rgba(15, 81, 50, 0.16)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Accent bar
  ctx.fillStyle = opts.accentHex || '#E34234';
  ctx.fillRect(42, 48, 54, 5);

  ctx.fillStyle = opts.dark ? '#C6F6DC' : '#0F5132';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(opts.kicker, 42, 86);

  ctx.fillStyle = opts.dark ? '#FCFBF7' : '#11241B';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(opts.title, 42, 138);

  ctx.fillStyle = opts.dark ? 'rgba(233, 241, 236, 0.85)' : '#465E52';
  ctx.font = '21px sans-serif';
  opts.lines.forEach((line, idx) => {
    ctx.fillText(line, 42, 190 + idx * 36);
  });

  return finalizeTexture(canvas, { isColor: true, anisotropy: 8 });
}

/**
 * Crisp metallic medallion/emblem plate texture for 3D math symbols orbiting in space.
 */
export function createMathBadgeTexture(symbol: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(245, 197, 99, 0.55)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = fgHex;
  ctx.font = 'bold 126px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, size / 2, size / 2 + 6);

  return finalizeTexture(canvas, { isColor: true, anisotropy: 8 });
}
