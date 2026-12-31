import * as THREE from 'three';
import type { ShowcaseModelId } from '../data/catalog';

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      if (obj.geometry) geometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        materials.add(mat);
        for (const key of Object.keys(mat)) {
          const val = (mat as unknown as Record<string, unknown>)[key];
          if (val instanceof THREE.Texture) textures.add(val);
        }
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}

function makeRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function makeBeveledPlate(
  width: number,
  depth: number,
  thickness: number,
  radius: number,
  bevelSize = 0.025,
  bevelThickness = 0.02,
): THREE.ExtrudeGeometry {
  const shape = makeRoundedRectShape(width, depth, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return geo;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

function createBrushedMetalTexture(baseHex: string, streakAlpha: number, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 900; i++) {
    const y = Math.random() * 512;
    const len = 80 + Math.random() * 340;
    const x = Math.random() * (512 - len);
    const bright = Math.random() > 0.5 ? 255 : 0;
    ctx.strokeStyle = `rgba(${bright},${bright},${bright},${Math.random() * streakAlpha})`;
    ctx.lineWidth = 0.8 + Math.random() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }

  return configureTexture(canvas, maxAnisotropy, true);
}

function createLaptopScreenTexture(
  variant: 'hero' | 'elitebook' | 'latitude',
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 1024, 640);
  if (variant === 'latitude') {
    grad.addColorStop(0, '#071022');
    grad.addColorStop(0.55, '#0f2247');
    grad.addColorStop(1, '#08182e');
  } else {
    grad.addColorStop(0, '#070e1f');
    grad.addColorStop(0.45, '#0f2757');
    grad.addColorStop(1, '#092338');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);

  // Subtle glowing atmospheric orbs
  const orb1 = ctx.createRadialGradient(780, 210, 20, 780, 210, 320);
  orb1.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
  orb1.addColorStop(0.45, 'rgba(37, 99, 235, 0.25)');
  orb1.addColorStop(1, 'rgba(37, 99, 235, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, 1024, 640);

  const orb2 = ctx.createRadialGradient(240, 480, 20, 240, 480, 280);
  orb2.addColorStop(0, variant === 'latitude' ? 'rgba(59, 130, 246, 0.42)' : 'rgba(14, 165, 233, 0.36)');
  orb2.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, 1024, 640);

  // Minimal diagonal architectural light ribbons
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(420 + i * 70, 0);
    ctx.lineTo(120 + i * 110, 640);
    ctx.stroke();
  }
  ctx.restore();

  // Glass window frame inside display
  ctx.fillStyle = 'rgba(10, 18, 36, 0.58)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(78, 86, 868, 434, 18);
  ctx.fill();
  ctx.stroke();

  // Window header bar
  ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
  ctx.beginPath();
  ctx.arc(114, 118, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(37, 99, 235, 0.9)';
  ctx.beginPath();
  ctx.arc(134, 118, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.beginPath();
  ctx.arc(154, 118, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 24px sans-serif';
  ctx.fillText(
    variant === 'latitude' ? 'DELL LATITUDE WORKSPACE' : 'MEBASET COMPUTERS',
    182,
    126,
  );

  // Subtle chart / UI bars
  const bars = [0.42, 0.68, 0.54, 0.86, 0.72, 0.94, 0.62, 0.79];
  const barBaseY = 448;
  bars.forEach((h, i) => {
    const bx = 540 + i * 44;
    const bh = h * 200;
    const bGrad = ctx.createLinearGradient(0, barBaseY - bh, 0, barBaseY);
    bGrad.addColorStop(0, '#38bdf8');
    bGrad.addColorStop(1, '#2563eb');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.roundRect(bx, barBaseY - bh, 26, bh, 6);
    ctx.fill();
  });

  // Left typographic card inside screen
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 44px sans-serif';
  ctx.fillText(variant === 'latitude' ? 'Latitude Pro' : 'EliteBook', 120, 250);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '500 22px sans-serif';
  ctx.fillText(
    variant === 'latitude' ? 'Business Reliability · Bale Robe' : 'Your Trusted Tech Hub',
    120,
    292,
  );

  ctx.fillStyle = 'rgba(203, 213, 225, 0.8)';
  ctx.font = '400 18px sans-serif';
  ctx.fillText('Intel Core i7 · 16 GB RAM · NVMe SSD', 120, 344);
  ctx.fillText('Inspected at Gebeya Maikel', 120, 376);

  // Subtle horizontal progress accent
  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.roundRect(120, 422, 320, 8, 4);
  ctx.fill();
  const pGrad = ctx.createLinearGradient(120, 0, 440, 0);
  pGrad.addColorStop(0, '#2563eb');
  pGrad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = pGrad;
  ctx.beginPath();
  ctx.roundRect(120, 422, 268, 8, 4);
  ctx.fill();

  // Taskbar
  ctx.fillStyle = 'rgba(7, 11, 22, 0.72)';
  ctx.fillRect(0, 586, 1024, 54);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i === 2 ? '#38bdf8' : 'rgba(226, 232, 240, 0.55)';
    ctx.beginPath();
    ctx.roundRect(410 + i * 34, 601, 22, 22, 5);
    ctx.fill();
  }

  return configureTexture(canvas, maxAnisotropy, true);
}

function createKeyboardTexture(isLightChassis: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isLightChassis ? '#1e293b' : '#0f172a';
  ctx.fillRect(0, 0, 1024, 420);

  const rows = [14, 14, 13, 12, 8];
  const padX = 24;
  const padY = 20;
  const rowGap = 10;
  const keyH = (420 - padY * 2 - rowGap * (rows.length - 1)) / rows.length;

  rows.forEach((count, rIdx) => {
    const y = padY + rIdx * (keyH + rowGap);
    const totalW = 1024 - padX * 2;
    const gap = 8;
    const keyW = (totalW - gap * (count - 1)) / count;

    for (let c = 0; c < count; c++) {
      let x = padX + c * (keyW + gap);
      let w = keyW;
      // Wide spacebar on bottom row
      if (rIdx === 4 && c === 3) {
        w = keyW * 2.15;
      } else if (rIdx === 4 && c > 3) {
        x += keyW * 1.15 - gap * 0.1;
      }

      if (x + w > 1002) continue;

      ctx.fillStyle = '#090f1d';
      ctx.beginPath();
      ctx.roundRect(x, y, w, keyH, 6);
      ctx.fill();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Tiny backlit legend dot/bar
      ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.fillRect(x + 10, y + 10, Math.min(18, w * 0.35), 4);
    }
  });

  return configureTexture(canvas, maxAnisotropy, true);
}

function createPrinterLcdTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#08182e';
  ctx.fillRect(0, 0, 256, 128);

  const colors = ['#06b6d4', '#ec4899', '#facc15', '#94a3b8'];
  colors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(22 + i * 56, 26, 40, 56, 6);
    ctx.fill();
  });

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('EcoTank Ready', 64, 108);

  return configureTexture(canvas, maxAnisotropy, true);
}

function createSsdLabelTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 512, 160);

  // Subtle metallic stripe
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#2563eb');
  grad.addColorStop(0.6, '#38bdf8');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 146, 512, 14);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 38px sans-serif';
  ctx.fillText('NVMe M.2 2280', 32, 74);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '500 24px monospace';
  ctx.fillText('PCIe Gen 4x4 · 1 TB', 32, 118);

  ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('MEBASET PRO', 360, 116);

  return configureTexture(canvas, maxAnisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStudioFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 252);
  grad.addColorStop(0, 'rgba(37, 99, 235, 0.2)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.35)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Concentric technical rings
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.26)';
  ctx.lineWidth = 1.5;
  [92, 158, 224].forEach((r) => {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Subtle crosshairs
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(256, 28);
  ctx.lineTo(256, 484);
  ctx.moveTo(28, 256);
  ctx.lineTo(484, 256);
  ctx.stroke();

  return configureTexture(canvas, maxAnisotropy, true);
}

/**
 * 1. HP EliteBook — sleek brushed aluminum chassis + glowing screen
 */
export function buildEliteBook(
  maxAnisotropy: number,
  screenVariant: 'hero' | 'elitebook' = 'elitebook',
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'hp_elitebook';

  const aluminumMap = createBrushedMetalTexture('#c4ceda', 0.1, maxAnisotropy);
  const aluminumMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0d8e2,
    map: aluminumMap,
    metalness: 0.88,
    roughness: 0.24,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  });

  const trimChromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.96,
    roughness: 0.16,
  });

  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x0b1120,
    metalness: 0.15,
    roughness: 0.42,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x0a0d14,
    metalness: 0.0,
    roughness: 0.92,
  });

  const kbMat = new THREE.MeshStandardMaterial({
    map: createKeyboardTexture(true, maxAnisotropy),
    roughness: 0.65,
    metalness: 0.15,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.12,
  });

  const screenTex = createLaptopScreenTexture(screenVariant, maxAnisotropy);
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: screenVariant === 'hero' ? 0.95 : 0.78,
    roughness: 0.12,
    metalness: 0.1,
  });

  // Base chassis
  const baseW = 3.2;
  const baseD = 2.15;
  const baseH = 0.09;
  const base = new THREE.Mesh(makeBeveledPlate(baseW, baseD, baseH, 0.12, 0.025, 0.018), aluminumMat);
  base.position.set(0, 0.075, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Subtle cyan edge strip glow along front lip
  const accentStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.012, 0.014),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  accentStrip.position.set(0, 0.072, baseD / 2 + 0.018);
  group.add(accentStrip);

  // Rubber feet (4)
  const footGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.03, 14);
  [
    [-1.32, -0.82],
    [1.32, -0.82],
    [-1.32, 0.82],
    [1.32, 0.82],
  ].forEach(([x, z]) => {
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(x, 0.015, z);
    group.add(foot);
  });

  // Keyboard recess + slab
  const kbRecess = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.015, 1.06), bezelMat);
  kbRecess.position.set(0, 0.132, -0.14);
  group.add(kbRecess);

  const kbMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.62, 1.0), kbMat);
  kbMesh.rotation.x = -Math.PI / 2;
  kbMesh.position.set(0, 0.141, -0.14);
  group.add(kbMesh);

  // Speaker grille lines left & right
  const grilleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4, roughness: 0.7 });
  const grilleGeo = new THREE.BoxGeometry(0.14, 0.008, 0.96);
  [-1.44, 1.44].forEach((x) => {
    const grille = new THREE.Mesh(grilleGeo, grilleMat);
    grille.position.set(x, 0.138, -0.14);
    group.add(grille);
  });

  // Trackpad glass surface
  const trackpad = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.008, 0.62),
    new THREE.MeshPhysicalMaterial({
      color: 0xaab6c5,
      metalness: 0.55,
      roughness: 0.2,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    }),
  );
  trackpad.position.set(0, 0.138, 0.64);
  group.add(trackpad);

  // Side USB-C / HDMI port accents
  const portGeo = new THREE.BoxGeometry(0.02, 0.028, 0.1);
  [
    [-baseW / 2 - 0.018, -0.52],
    [-baseW / 2 - 0.018, -0.28],
    [baseW / 2 + 0.018, -0.46],
    [baseW / 2 + 0.018, -0.24],
  ].forEach(([x, z]) => {
    const port = new THREE.Mesh(portGeo, bezelMat);
    port.position.set(x, 0.08, z);
    group.add(port);
  });

  // Dual precision cylindrical hinges
  const hingeGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.48, 20);
  hingeGeo.rotateZ(Math.PI / 2);
  [-0.95, 0.95].forEach((x) => {
    const hinge = new THREE.Mesh(hingeGeo, trimChromeMat);
    hinge.position.set(x, 0.142, -baseD / 2 + 0.05);
    hinge.castShadow = true;
    group.add(hinge);
  });

  // Display lid pivot
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.145, -baseD / 2 + 0.05);
  lidPivot.rotation.x = -0.34; // Open ~110 degrees
  group.add(lidPivot);

  const lidH = 2.02;
  const lidShell = new THREE.Mesh(makeBeveledPlate(baseW, lidH, 0.05, 0.11, 0.02, 0.015), aluminumMat);
  lidShell.rotation.x = Math.PI / 2;
  lidShell.position.set(0, lidH / 2, -0.03);
  lidShell.castShadow = true;
  lidShell.receiveShadow = true;
  lidPivot.add(lidShell);

  // Dark bezel frame on front
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(baseW - 0.12, lidH - 0.12), bezelMat);
  bezel.position.set(0, lidH / 2, 0.013);
  lidPivot.add(bezel);

  // Active glowing display panel
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(baseW - 0.28, lidH - 0.34), screenMat);
  screen.position.set(0, lidH / 2 + 0.03, 0.017);
  lidPivot.add(screen);

  // Webcam lens at top bezel
  const camDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.022, 16),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  camDot.position.set(0, lidH - 0.12, 0.019);
  lidPivot.add(camDot);

  // Stylized rear lid diagonal metallic slash emblem (clean modern HP-inspired geometry)
  const emblemMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: new THREE.Color(0x2563eb),
    emissiveIntensity: 0.35,
    metalness: 1.0,
    roughness: 0.12,
  });
  [-0.14, -0.04, 0.06, 0.16].forEach((offset, idx) => {
    const slash = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, idx === 0 || idx === 3 ? 0.34 : 0.44, 0.012),
      emblemMat,
    );
    slash.rotation.z = -0.22;
    slash.position.set(offset, lidH / 2, -0.072);
    lidPivot.add(slash);
  });

  // Grounding: keep bottom at y = 0
  return group;
}

/**
 * 2. Dell Latitude — matte business frame + full-width hinge & bezel detail
 */
export function buildLatitude(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'dell_latitude';

  const matteSlateTex = createBrushedMetalTexture('#283244', 0.08, maxAnisotropy);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x2d3748,
    map: matteSlateTex,
    metalness: 0.45,
    roughness: 0.52,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.25,
    roughness: 0.65,
  });

  const brushedBarMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.85,
    roughness: 0.28,
  });

  const screenTex = createLaptopScreenTexture('latitude', maxAnisotropy);
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissiveMap: screenTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.78,
    roughness: 0.14,
    metalness: 0.08,
  });

  const kbMat = new THREE.MeshStandardMaterial({
    map: createKeyboardTexture(false, maxAnisotropy),
    roughness: 0.62,
    metalness: 0.12,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 0.16,
  });

  const baseW = 3.28;
  const baseD = 2.22;

  // Stepped business base
  const lowerBase = new THREE.Mesh(makeBeveledPlate(baseW - 0.04, baseD - 0.04, 0.09, 0.09, 0.02, 0.016), darkTrimMat);
  lowerBase.position.set(0, 0.068, 0);
  lowerBase.castShadow = true;
  lowerBase.receiveShadow = true;
  group.add(lowerBase);

  const upperDeck = new THREE.Mesh(makeBeveledPlate(baseW, baseD, 0.05, 0.09, 0.018, 0.012), bodyMat);
  upperDeck.position.set(0, 0.125, 0);
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;
  group.add(upperDeck);

  // Rubber feet
  const footMat = new THREE.MeshStandardMaterial({ color: 0x05070b, roughness: 0.95 });
  [
    [-1.36, -0.84],
    [1.36, -0.84],
    [-1.36, 0.84],
    [1.36, 0.84],
  ].forEach(([x, z]) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 0.07), footMat);
    foot.position.set(x, 0.013, z);
    group.add(foot);
  });

  // Keyboard tray
  const kbMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.74, 1.04), kbMat);
  kbMesh.rotation.x = -Math.PI / 2;
  kbMesh.position.set(0, 0.164, -0.14);
  group.add(kbMesh);

  // Business blue pointing ring accent
  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.016, 16),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.4, roughness: 0.5 }),
  );
  stick.position.set(-0.08, 0.168, -0.09);
  group.add(stick);

  // Precision touchpad with dual button line
  const touchpad = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.01, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.3 }),
  );
  touchpad.position.set(0, 0.162, 0.65);
  group.add(touchpad);

  const btnBar = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.012, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.4 }),
  );
  btnBar.position.set(0, 0.164, 0.34);
  group.add(btnBar);

  // Front status LED bar
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.012, 0.015),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  led.position.set(0, 0.09, baseD / 2 + 0.012);
  group.add(led);

  // Side Ethernet & USB ports detail
  const portGeo = new THREE.BoxGeometry(0.025, 0.04, 0.15);
  [-0.55, -0.25, 0.1].forEach((z) => {
    const port = new THREE.Mesh(portGeo, new THREE.MeshBasicMaterial({ color: 0x05080f }));
    port.position.set(-baseW / 2 - 0.016, 0.105, z);
    group.add(port);
  });

  // Full-width articulated hinge bar
  const hingeBar = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.095, 0.11),
    brushedBarMat,
  );
  hingeBar.position.set(0, 0.175, -baseD / 2 + 0.04);
  hingeBar.castShadow = true;
  group.add(hingeBar);

  const hingeCapGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.22, 18);
  hingeCapGeo.rotateZ(Math.PI / 2);
  [-1.26, 1.26].forEach((x) => {
    const cap = new THREE.Mesh(hingeCapGeo, brushedBarMat);
    cap.position.set(x, 0.175, -baseD / 2 + 0.04);
    group.add(cap);
  });

  // Display lid assembly
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.18, -baseD / 2 + 0.04);
  lidPivot.rotation.x = -0.32;
  group.add(lidPivot);

  const lidH = 2.08;
  const lidBack = new THREE.Mesh(makeBeveledPlate(baseW, lidH, 0.06, 0.08, 0.02, 0.015), bodyMat);
  lidBack.rotation.x = Math.PI / 2;
  lidBack.position.set(0, lidH / 2, -0.032);
  lidBack.castShadow = true;
  lidPivot.add(lidBack);

  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(baseW - 0.08, lidH - 0.08), darkTrimMat);
  bezel.position.set(0, lidH / 2, 0.016);
  lidPivot.add(bezel);

  // Subtle chamfered inner frame accent around screen
  const innerFrame = new THREE.Mesh(new THREE.PlaneGeometry(baseW - 0.22, lidH - 0.28), brushedBarMat);
  innerFrame.position.set(0, lidH / 2 + 0.04, 0.017);
  lidPivot.add(innerFrame);

  const screen = new THREE.Mesh(new THREE.PlaneGeometry(baseW - 0.26, lidH - 0.32), screenMat);
  screen.position.set(0, lidH / 2 + 0.04, 0.02);
  lidPivot.add(screen);

  // Privacy shutter webcam detail
  const camModule = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.012), brushedBarMat);
  camModule.position.set(0, lidH - 0.09, 0.02);
  lidPivot.add(camModule);

  // Rear circular medallion
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.27, 36),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2, side: THREE.DoubleSide }),
  );
  ring.rotation.y = Math.PI;
  ring.position.set(0, lidH / 2, -0.079);
  lidPivot.add(ring);

  return group;
}

/**
 * 3. Epson EcoTank Printer — matte body + scanner lid + visible CMYK ink tank accents
 */
export function buildEcoTank(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'epson_ecotank';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1a2232,
    roughness: 0.56,
    metalness: 0.22,
  });

  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.42,
    metalness: 0.3,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.55,
  });

  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xe8edf5,
    roughness: 0.85,
    metalness: 0.0,
  });

  // Main printer lower chassis
  const mainBody = new THREE.Mesh(makeBeveledPlate(2.75, 1.95, 1.05, 0.14, 0.03, 0.03), bodyMat);
  mainBody.position.set(-0.08, 0.58, 0);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // Subtle base plinth feet
  const footGeo = new THREE.BoxGeometry(0.32, 0.06, 0.24);
  const footMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.9 });
  [
    [-1.12, -0.72],
    [0.98, -0.72],
    [-1.12, 0.72],
    [0.98, 0.72],
  ].forEach(([x, z]) => {
    const f = new THREE.Mesh(footGeo, footMat);
    f.position.set(x, 0.03, z);
    group.add(f);
  });

  // Flatbed scanner upper unit
  const scannerBody = new THREE.Mesh(makeBeveledPlate(2.8, 1.88, 0.24, 0.11, 0.025, 0.02), panelMat);
  scannerBody.position.set(-0.08, 1.24, -0.02);
  scannerBody.castShadow = true;
  group.add(scannerBody);

  // Hinged scanner lid top cover
  const scannerLid = new THREE.Mesh(makeBeveledPlate(2.72, 1.78, 0.11, 0.1, 0.02, 0.02), bodyMat);
  scannerLid.position.set(-0.08, 1.44, -0.02);
  scannerLid.castShadow = true;
  group.add(scannerLid);

  // Silver recessed accent line between scanner & base
  const divider = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.024, 1.86), trimMat);
  divider.position.set(-0.08, 1.12, -0.01);
  group.add(divider);

  // Side-mounted front CMYK EcoTank reservoir housing
  const tankHousing = new THREE.Mesh(makeBeveledPlate(0.96, 0.72, 0.76, 0.09, 0.02, 0.02), panelMat);
  tankHousing.position.set(0.92, 0.48, 0.88);
  tankHousing.castShadow = true;
  group.add(tankHousing);

  // Top flip-cover cap for tank bay
  const tankTop = new THREE.Mesh(makeBeveledPlate(0.98, 0.74, 0.09, 0.08, 0.015, 0.015), bodyMat);
  tankTop.position.set(0.92, 0.9, 0.88);
  group.add(tankTop);

  // 4 glowing CMYK ink tank level bars behind clear window
  const cmyk = [
    { color: 0x06b6d4, level: 0.86 }, // Cyan
    { color: 0xec4899, level: 0.78 }, // Magenta
    { color: 0xfacc15, level: 0.92 }, // Yellow
    { color: 0x334155, level: 0.72 }, // Black (slate-lit so visible on dark body)
  ];

  cmyk.forEach((ink, idx) => {
    const tx = 0.62 + idx * 0.2;
    // Tank backing well
    const well = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.56, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x0a0f1a, roughness: 0.4 }),
    );
    well.position.set(tx, 0.45, 1.24);
    group.add(well);

    // Liquid level column
    const colH = 0.48 * ink.level;
    const liquid = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, colH, 0.05),
      new THREE.MeshStandardMaterial({
        color: ink.color,
        emissive: new THREE.Color(ink.color),
        emissiveIntensity: idx === 3 ? 0.18 : 0.62,
        roughness: 0.2,
      }),
    );
    liquid.position.set(tx, 0.19 + colH / 2, 1.25);
    group.add(liquid);

    // Clear glossy window pane
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.135, 0.54),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.16,
        roughness: 0.05,
        clearcoat: 1.0,
        depthWrite: false,
      }),
    );
    pane.position.set(tx, 0.45, 1.285);
    pane.renderOrder = 3;
    group.add(pane);

    // Colored top fill indicator badge
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.04, 0.04),
      new THREE.MeshBasicMaterial({ color: ink.color }),
    );
    cap.position.set(tx, 0.78, 1.26);
    group.add(cap);
  });

  // Angled front LCD control panel
  const ctrlPivot = new THREE.Group();
  ctrlPivot.position.set(-0.5, 0.94, 1.0);
  ctrlPivot.rotation.x = -0.45;
  group.add(ctrlPivot);

  const ctrlBase = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.34, 0.12), panelMat);
  ctrlPivot.add(ctrlBase);

  const lcdTex = createPrinterLcdTexture(maxAnisotropy);
  const lcd = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.24),
    new THREE.MeshStandardMaterial({
      map: lcdTex,
      emissiveMap: lcdTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.75,
      roughness: 0.15,
    }),
  );
  lcd.position.set(-0.08, 0, 0.065);
  ctrlPivot.add(lcd);

  // Power button + glowing cyan LED
  const powerRing = new THREE.Mesh(
    new THREE.CircleGeometry(0.045, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  powerRing.position.set(-0.58, 0, 0.066);
  ctrlPivot.add(powerRing);

  // Tactile nav buttons
  for (let i = 0; i < 4; i++) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), trimMat);
    btn.position.set(0.38 + (i % 2) * 0.14, i < 2 ? 0.05 : -0.05, 0.066);
    ctrlPivot.add(btn);
  }

  // Front output cavity & extended tray with emerging printed sheet
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.36, 0.2), new THREE.MeshBasicMaterial({ color: 0x05080f }));
  cavity.position.set(-0.48, 0.42, 0.92);
  group.add(cavity);

  const outTray = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.05, 0.92), panelMat);
  outTray.position.set(-0.48, 0.28, 1.38);
  outTray.castShadow = true;
  group.add(outTray);

  const outPaper = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.015, 0.78), paperMat);
  outPaper.position.set(-0.48, 0.315, 1.35);
  outPaper.rotation.x = 0.03;
  group.add(outPaper);

  // Rear paper feed tray + inclined stacked sheets
  const feedBack = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.96, 0.08), trimMat);
  feedBack.position.set(-0.22, 1.66, -0.82);
  feedBack.rotation.x = -0.24;
  feedBack.castShadow = true;
  group.add(feedBack);

  const paperStack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.88, 0.1), paperMat);
  paperStack.position.set(-0.22, 1.68, -0.74);
  paperStack.rotation.x = -0.24;
  group.add(paperStack);

  return group;
}

/**
 * 4. Wi-Fi Router & NVMe SSD — dual high-gain antennas + M.2 2280 SSD stick detail
 */
export function buildRouterAndSsd(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'router_and_ssd';

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x161f30,
    roughness: 0.48,
    metalness: 0.32,
  });

  const darkAccentMat = new THREE.MeshStandardMaterial({
    color: 0x090e19,
    roughness: 0.62,
    metalness: 0.25,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe6b84c,
    metalness: 0.96,
    roughness: 0.22,
  });

  // Router sub-group (slightly left)
  const router = new THREE.Group();
  router.position.set(-0.38, 0, -0.1);
  router.rotation.y = 0.16;
  group.add(router);

  const chassis = new THREE.Mesh(makeBeveledPlate(2.32, 1.48, 0.28, 0.14, 0.04, 0.04), shellMat);
  chassis.position.set(0, 0.2, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  router.add(chassis);

  // Sloped cooling louver top bars
  const ventMat = new THREE.MeshStandardMaterial({ color: 0x0a1120, roughness: 0.7 });
  for (let i = 0; i < 6; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.018, 0.055), ventMat);
    vent.position.set(0, 0.385, -0.36 + i * 0.14);
    router.add(vent);
  }

  // Front blue/cyan link LEDs
  const ledColors = [0x38bdf8, 0x38bdf8, 0x2563eb, 0x38bdf8];
  ledColors.forEach((col, i) => {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.018, 0.02),
      new THREE.MeshBasicMaterial({ color: col }),
    );
    led.position.set(-0.42 + i * 0.28, 0.22, 0.78);
    router.add(led);
  });

  // Rubber feet
  const footMat = new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.95 });
  [
    [-0.9, -0.5],
    [0.9, -0.5],
    [-0.9, 0.5],
    [0.9, 0.5],
  ].forEach(([x, z]) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.04, 14), footMat);
    foot.position.set(x, 0.02, z);
    router.add(foot);
  });

  // Rear LAN / WAN recessed port row
  const portPlate = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.04), darkAccentMat);
  portPlate.position.set(0, 0.2, -0.77);
  router.add(portPlate);
  for (let i = 0; i < 4; i++) {
    const port = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.09, 0.02),
      new THREE.MeshStandardMaterial({ color: i === 0 ? 0x2563eb : 0x475569, roughness: 0.4 }),
    );
    port.position.set(-0.46 + i * 0.26, 0.2, -0.79);
    router.add(port);
  }

  // Dual high-gain swivel antennas
  const buildAntenna = (xPos: number, tiltZ: number) => {
    const ant = new THREE.Group();
    ant.position.set(xPos, 0.24, -0.72);
    ant.rotation.z = tiltZ;

    const knuckle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 18), darkAccentMat);
    knuckle.rotation.x = Math.PI / 2;
    ant.add(knuckle);

    const bladeShape = makeRoundedRectShape(0.11, 1.78, 0.045);
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSize: 0.014,
      bevelThickness: 0.014,
      bevelSegments: 2,
    });
    bladeGeo.center();
    const blade = new THREE.Mesh(bladeGeo, darkAccentMat);
    blade.position.set(0, 0.94, 0);
    blade.castShadow = true;
    ant.add(blade);

    // Subtle cyan collar ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.008, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.18, 0);
    ant.add(ring);

    return ant;
  };

  router.add(buildAntenna(-0.88, 0.14));
  router.add(buildAntenna(0.88, -0.14));

  // M.2 2280 NVMe SSD stick displayed on right angled stand
  const ssd = new THREE.Group();
  ssd.position.set(1.12, 0.44, 0.56);
  ssd.rotation.set(-0.38, -0.34, 0.12);
  group.add(ssd);

  // Dark matte PCB board
  const pcb = new THREE.Mesh(
    makeBeveledPlate(1.72, 0.52, 0.036, 0.03, 0.006, 0.006),
    new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.42, metalness: 0.3 }),
  );
  pcb.castShadow = true;
  ssd.add(pcb);

  // Gold edge connector fingers (M-key edge)
  const pinStrip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.044, 0.46), goldMat);
  pinStrip.position.set(-0.82, 0, 0);
  ssd.add(pinStrip);

  for (let i = 0; i < 8; i++) {
    const gap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.048, 0.012), darkAccentMat);
    gap.position.set(-0.82, 0, -0.18 + i * 0.05);
    ssd.add(gap);
  }

  // Controller IC + DRAM chip + NAND flash modules
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.3 });
  const controller = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.28), chipMat);
  controller.position.set(-0.46, 0.032, 0);
  ssd.add(controller);

  // Brushed heatsink + graphic label plate
  const labelTex = createSsdLabelTexture(maxAnisotropy);
  const label = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.034, 0.44),
    new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.28,
      metalness: 0.55,
    }),
  );
  label.position.set(0.24, 0.034, 0);
  ssd.add(label);

  // Mounting screw semicircle accent on far right edge
  const mountRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.05, 0.014, 10, 20),
    goldMat,
  );
  mountRing.rotation.x = Math.PI / 2;
  mountRing.position.set(0.84, 0.024, 0);
  ssd.add(mountRing);

  // Small minimal stand pedestal under SSD so it reads physically grounded
  const stand = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.22, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.3 }),
  );
  stand.position.set(1.12, 0.11, 0.56);
  stand.rotation.y = -0.34;
  group.add(stand);

  return group;
}

export function buildShowcaseModel(
  id: ShowcaseModelId,
  maxAnisotropy: number,
): THREE.Group {
  switch (id) {
    case 'elitebook':
      return buildEliteBook(maxAnisotropy, 'elitebook');
    case 'latitude':
      return buildLatitude(maxAnisotropy);
    case 'ecotank':
      return buildEcoTank(maxAnisotropy);
    case 'router-ssd':
      return buildRouterAndSsd(maxAnisotropy);
  }
}
