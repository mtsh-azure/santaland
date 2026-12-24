import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) {
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createSnowTextures(maxAnisotropy = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#aebfd6';
  ctx.fillRect(0, 0, size, size);

  // Soft wind-blown drifts
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 30 + Math.random() * 85;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    const bright = Math.random() > 0.45 ? 'rgba(232,240,252,0.22)' : 'rgba(130,152,186,0.22)';
    grad.addColorStop(0, bright);
    grad.addColorStop(1, 'rgba(174,191,214,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle ice sparkle flecks
  for (let i = 0; i < 480; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.5})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const bCtx = bump.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 20 + Math.random() * 60;
    const g = bCtx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, Math.random() > 0.5 ? 'rgba(210,210,210,0.25)' : 'rgba(80,80,80,0.22)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = g;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finalizeTexture(c, 8, 8, true, maxAnisotropy),
    bumpMap: finalizeTexture(bump, 8, 8, false, maxAnisotropy),
  };
}

export function createCrimsonWallpaperTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Rich festive burgundy museum wallpaper
  ctx.fillStyle = '#5c1828';
  ctx.fillRect(0, 0, size, size);

  // Subtle vertical silk stripes
  for (let x = 0; x < size; x += 32) {
    ctx.fillStyle = 'rgba(255, 212, 165, 0.035)';
    ctx.fillRect(x, 0, 12, size);
  }

  // Delicate gold diamond lattice & center florets
  ctx.strokeStyle = 'rgba(229, 184, 92, 0.24)';
  ctx.lineWidth = 1.5;
  const step = 64;
  for (let y = 0; y <= size; y += step) {
    for (let x = 0; x <= size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - step / 2);
      ctx.lineTo(x + step / 2, y);
      ctx.lineTo(x, y + step / 2);
      ctx.lineTo(x - step / 2, y);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = 'rgba(229, 184, 92, 0.22)';
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(c, 6, 2, true, maxAnisotropy);
}

export function createWoodParquetTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4a3022';
  ctx.fillRect(0, 0, size, size);

  const plankH = 32;
  const shades = ['#5a3b29', '#4f3323', '#62412e', '#462d1e'];
  for (let row = 0; row < size / plankH; row++) {
    const offset = (row % 2) * 48;
    for (let x = -offset; x < size; x += 96) {
      ctx.fillStyle = shades[(row + Math.floor((x + 96) / 96)) % shades.length];
      ctx.fillRect(x, row * plankH, 95, plankH - 1);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, row * plankH + plankH - 1, 96, 1);
      ctx.fillStyle = 'rgba(255,220,180,0.04)';
      for (let g = 4; g < plankH - 4; g += 7) {
        ctx.fillRect(x + 4, row * plankH + g, 84, 1);
      }
    }
  }
  return finalizeTexture(c, 6, 4, true, maxAnisotropy);
}

export function createCobblePathTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#cfdbe8';
  ctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 8; row++) {
    const shift = (row % 2) * 24;
    for (let col = -1; col < 7; col++) {
      const x = col * 44 + shift;
      const y = row * 32;
      const hue = 212 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `hsl(${hue}, 14%, ${62 + Math.random() * 12}%)`;
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, 38, 26, 7);
      ctx.fill();
    }
  }
  return finalizeTexture(c, 1, 4, true, maxAnisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(12, 20, 42, 0.55)');
  grad.addColorStop(0.55, 'rgba(12, 20, 42, 0.22)');
  grad.addColorStop(1, 'rgba(12, 20, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowSpriteTexture(hexColor = '#ffd97d'): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const clean = hexColor.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.2, `rgba(${r},${g},${b},0.98)`);
  grad.addColorStop(0.55, `rgba(${r},${g},${b},0.42)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHeartSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ff6b8b';
  ctx.beginPath();
  ctx.moveTo(64, 102);
  ctx.bezierCurveTo(64, 98, 20, 72, 20, 44);
  ctx.bezierCurveTo(20, 26, 36, 18, 50, 26);
  ctx.bezierCurveTo(58, 30, 62, 38, 64, 42);
  ctx.bezierCurveTo(66, 38, 70, 30, 78, 26);
  ctx.bezierCurveTo(92, 18, 108, 26, 108, 44);
  ctx.bezierCurveTo(108, 72, 64, 98, 64, 102);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createNameTagTexture(label: string, accentHex = '#ff9bb3'): THREE.CanvasTexture {
  const w = 256;
  const h = 72;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  ctx.font = '600 30px "DM Sans", system-ui, sans-serif';
  const metrics = ctx.measureText(label);
  const pillW = Math.min(w - 16, Math.max(96, metrics.width + 44));
  const pillX = (w - pillW) / 2;

  ctx.fillStyle = 'rgba(18, 23, 38, 0.84)';
  ctx.beginPath();
  ctx.roundRect(pillX, 14, pillW, 44, 22);
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#fff9f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, 37);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSignBannerTexture(text: string): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#4a1423';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#e5b85c';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.strokeStyle = 'rgba(229, 184, 92, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  ctx.fillStyle = '#fff4da';
  ctx.font = '600 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCaptionPlaqueTexture(title: string, dateLabel: string): THREE.CanvasTexture {
  const w = 384;
  const h = 84;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#241418';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = '#fff5e2';
  ctx.font = '600 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.slice(0, 24), w / 2, 33);

  ctx.fillStyle = '#e2be76';
  ctx.font = '500 17px "DM Sans", sans-serif';
  ctx.fillText(dateLabel.slice(0, 22), w / 2, 61);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStarfieldTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#091124');
  grad.addColorStop(0.55, '#132242');
  grad.addColorStop(1, '#26395c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Twinkling stars
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h * 0.78;
    const r = Math.random() > 0.9 ? 2.1 : 0.7 + Math.random() * 1.1;
    ctx.fillStyle = `rgba(255, 248, 232, ${0.35 + Math.random() * 0.65})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
