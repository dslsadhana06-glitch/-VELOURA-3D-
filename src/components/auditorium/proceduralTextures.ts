import * as THREE from 'three';

let cachedIsSoftwareGl: boolean | null = null;

/**
 * Detects software WebGL renderers (SwiftShader, llvmpipe, etc.) via GPU renderer string.
 * Frees the temporary probe context immediately.
 */
export function detectSoftwareWebGL(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedIsSoftwareGl = false;
    return false;
  }
}

export function createCarpetTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f0f13';
    ctx.fillRect(0, 0, size, size);

    // Subtle woven acoustic carpet micro-grain
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const shade = ((x * 13 + y * 29) % 11) + 12;
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade + 4})`;
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export function createAcousticWallTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c0c10';
    ctx.fillRect(0, 0, size, size);

    // Vertical acoustic slat ribbing
    for (let x = 0; x < size; x += 16) {
      ctx.fillStyle = '#14141a';
      ctx.fillRect(x, 0, 10, size);
      ctx.fillStyle = '#070709';
      ctx.fillRect(x + 10, 0, 6, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 2);
  return tex;
}

export function createFallbackScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, 576);
    bg.addColorStop(0, '#07070a');
    bg.addColorStop(0.55, '#17120c');
    bg.addColorStop(1, '#050507');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 576);

    // Warm golden eclipse corona fallback
    const glow = ctx.createRadialGradient(640, 230, 58, 640, 230, 240);
    glow.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
    glow.addColorStop(0.25, 'rgba(245, 158, 11, 0.55)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1024, 576);

    ctx.beginPath();
    ctx.arc(640, 230, 74, 0, Math.PI * 2);
    ctx.fillStyle = '#09080a';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
