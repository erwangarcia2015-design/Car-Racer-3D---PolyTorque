import * as THREE from 'three';
import type { BiomeTheme } from './types';

function configureTexture(canvas: HTMLCanvasElement, maxAnisotropy: number, repeatY = 1, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createRoadTexture(theme: BiomeTheme, maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Textured concrete shoulders
  ctx.fillStyle = theme.shoulderColor;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() < 0.5 ? Math.random() * 34 : w - Math.random() * 34;
    const y = Math.random() * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(x, y, 2, 3);
  }

  // Main 3-lane asphalt body
  const roadLeft = 36;
  const roadWidth = w - 72;
  ctx.fillStyle = theme.roadColor;
  ctx.fillRect(roadLeft, 0, roadWidth, h);

  // Fine asphalt aggregate grain
  for (let i = 0; i < 6800; i++) {
    const x = roadLeft + Math.random() * roadWidth;
    const y = Math.random() * h;
    const alpha = 0.03 + Math.random() * 0.06;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.6})`;
    ctx.fillRect(x, y, 2, 2 + Math.random() * 4);
  }

  // Dark tire wear paths & subtle wet sheen bands
  const laneCenters = [
    roadLeft + roadWidth * (1 / 6),
    roadLeft + roadWidth * (3 / 6),
    roadLeft + roadWidth * (5 / 6),
  ];
  for (const cx of laneCenters) {
    const grad = ctx.createLinearGradient(cx - 38, 0, cx + 38, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.28, 'rgba(0,0,0,0.28)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.03)');
    grad.addColorStop(0.72, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 38, 0, 76, h);
  }

  // Subtle horizontal asphalt expansion seams
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(roadLeft, 255, roadWidth, 3);

  // Wet highway specular tint reflections in rain biomes
  if (theme.weather === 'rain') {
    for (let i = 0; i < 18; i++) {
      const rx = roadLeft + 24 + Math.random() * (roadWidth - 48);
      const ry = Math.random() * h;
      const rw = 16 + Math.random() * 32;
      const rh = 44 + Math.random() * 90;
      const g = ctx.createLinearGradient(rx, ry, rx, ry + rh);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, i % 2 === 0 ? `${theme.laneLineColor}14` : `${theme.accentColor}12`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - rw / 2, ry, rw, rh);
    }
  }

  // Crisp outer glowing edge lines
  ctx.fillStyle = theme.accentColor;
  ctx.fillRect(roadLeft + 3, 0, 9, h);
  ctx.fillRect(roadLeft + roadWidth - 12, 0, 9, h);

  // Inner sharp white shoulder highlight
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.fillRect(roadLeft + 16, 0, 3, h);
  ctx.fillRect(roadLeft + roadWidth - 19, 0, 3, h);

  // Alternating rumble strips
  const stripH = 32;
  for (let y = 0; y < h; y += stripH) {
    const alt = Math.floor(y / stripH) % 2 === 0;
    ctx.fillStyle = alt ? theme.accentColor : 'rgba(255,255,255,0.22)';
    ctx.fillRect(roadLeft - 12, y, 10, stripH - 2);
    ctx.fillRect(roadLeft + roadWidth + 2, y, 10, stripH - 2);
  }

  // Crisp double-dashed lane dividers with subtle halo
  const div1 = roadLeft + roadWidth / 3;
  const div2 = roadLeft + (roadWidth * 2) / 3;
  for (let y = 16; y < h; y += 128) {
    ctx.fillStyle = `${theme.laneLineColor}40`;
    ctx.fillRect(div1 - 9, y - 4, 18, 80);
    ctx.fillRect(div2 - 9, y - 4, 18, 80);

    ctx.fillStyle = theme.laneLineColor;
    ctx.fillRect(div1 - 4, y, 8, 72);
    ctx.fillRect(div2 - 4, y, 8, 72);

    // Subtle raised cat-eye reflector stud between dashes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(div1 - 3, y + 98, 6, 6);
    ctx.fillRect(div2 - 3, y + 98, 6, 6);
  }

  return configureTexture(canvas, maxAnisotropy, 12, true);
}

export function createRoadRoughnessTexture(isWet: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const base = isWet ? 120 : 195;
  ctx.fillStyle = `rgb(${base},${base},${base})`;
  ctx.fillRect(0, 0, size, size);

  // Micro-grain variation
  for (let i = 0; i < 2400; i++) {
    const v = Math.max(40, Math.min(250, base + (Math.random() - 0.5) * 60));
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 4);
  }

  // Smooth glossy puddles when wet
  if (isWet) {
    for (let i = 0; i < 14; i++) {
      const x = 24 + Math.random() * (size - 48);
      const y = Math.random() * size;
      const rx = 14 + Math.random() * 28;
      const ry = 28 + Math.random() * 58;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
      grad.addColorStop(0, 'rgb(32,32,32)');
      grad.addColorStop(1, 'rgba(32,32,32,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return configureTexture(canvas, maxAnisotropy, 12, false);
}

export function createHazardTexture(accentColor: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#14171f';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = accentColor;
  for (let x = -64; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 64);
    ctx.lineTo(x + 56, 0);
    ctx.lineTo(x + 32, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.38)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createUnderglowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 96, 10, 64, 96, 72);
  grad.addColorStop(0, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.42)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 192);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHeadlightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, 'rgba(220,245,255,0.48)');
  grad.addColorStop(0.45, 'rgba(200,235,255,0.18)');
  grad.addColorStop(1, 'rgba(200,235,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(42, 256);
  ctx.lineTo(86, 256);
  ctx.lineTo(128, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSunTexture(sunHex: string, accentHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.44;

  // Soft outer corona glow
  const halo = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, size * 0.5);
  halo.addColorStop(0, `${sunHex}88`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Main disc with gradient
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  const grad = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  grad.addColorStop(0, '#fff7d6');
  grad.addColorStop(0.35, sunHex);
  grad.addColorStop(1, accentHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle retro atmospheric cut bands on lower half
  ctx.globalCompositeOperation = 'destination-out';
  const cuts = [
    { y: cy + 16, h: 5 },
    { y: cy + 32, h: 7 },
    { y: cy + 52, h: 9 },
    { y: cy + 74, h: 12 },
  ];
  for (const c of cuts) {
    ctx.fillRect(0, c.y, size, c.h);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGroundGridTexture(theme: BiomeTheme, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = theme.groundColor;
  ctx.fillRect(0, 0, 256, 256);

  const isTech = theme.sceneryStyle === 'city' || theme.sceneryStyle === 'industrial';
  ctx.strokeStyle = isTech ? `${theme.laneLineColor}30` : 'rgba(255,255,255,0.06)';
  ctx.lineWidth = isTech ? 2 : 1;
  ctx.beginPath();
  for (let i = 0; i <= 256; i += 64) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
  }
  ctx.stroke();

  if (isTech) {
    ctx.fillStyle = `${theme.accentColor}22`;
    for (let x = 0; x < 256; x += 64) {
      for (let y = 0; y < 256; y += 64) {
        ctx.fillRect(x - 2, y - 2, 4, 4);
      }
    }
  }

  return configureTexture(canvas, maxAnisotropy, 22, true);
}
