import * as THREE from 'three';

export interface CarMaterialSet {
  paint: THREE.MeshPhysicalMaterial;
  accent: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  windowTrim: THREE.MeshStandardMaterial;
  interior: THREE.MeshStandardMaterial;
  tire: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  alloy: THREE.MeshStandardMaterial;
  darkAlloy: THREE.MeshStandardMaterial;
  rotor: THREE.MeshStandardMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  panelLine: THREE.MeshStandardMaterial;
  grilleMesh: THREE.MeshStandardMaterial;
  headlight: THREE.MeshStandardMaterial;
  headlightBucket: THREE.MeshStandardMaterial;
  taillight: THREE.MeshStandardMaterial;
  taillightHousing: THREE.MeshStandardMaterial;
  amberLight: THREE.MeshStandardMaterial;
  caliper: THREE.MeshStandardMaterial;
  whiteTrim: THREE.MeshStandardMaterial;
}

export interface PaintFinishOptions {
  metalness?: number;
  roughness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  anisotropy?: number;
  caliperColor?: string;
}

let sharedRotorTexture: THREE.CanvasTexture | null = null;
let sharedGrilleTexture: THREE.CanvasTexture | null = null;

function getSharedRotorTexture(): THREE.CanvasTexture {
  if (sharedRotorTexture) return sharedRotorTexture;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 126);
    grad.addColorStop(0, '#333b48');
    grad.addColorStop(0.32, '#4b5563');
    grad.addColorStop(0.38, '#cbd5e1');
    grad.addColorStop(0.86, '#94a3b8');
    grad.addColorStop(1, '#64748b');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    for (let r = 52; r < 118; r += 5) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = '#1e242d';
    for (let i = 0; i < 12; i++) {
      const baseAngle = (i / 12) * Math.PI * 2;
      for (let k = 0; k < 3; k++) {
        const r = 64 + k * 20;
        const a = baseAngle + k * 0.08;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  sharedRotorTexture = tex;
  return tex;
}

function getSharedGrilleTexture(): THREE.CanvasTexture {
  if (sharedGrilleTexture) return sharedGrilleTexture;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070a0f';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#2b3342';
    ctx.lineWidth = 2.5;
    const step = 16;
    for (let y = 0; y <= size; y += step) {
      for (let x = 0; x <= size; x += step) {
        const ox = (Math.floor(y / step) % 2) * (step / 2);
        ctx.beginPath();
        ctx.moveTo(x + ox, y - 5);
        ctx.lineTo(x + ox + 6, y);
        ctx.lineTo(x + ox, y + 5);
        ctx.lineTo(x + ox - 6, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2.5);
  tex.userData.shared = true;
  tex.needsUpdate = true;
  sharedGrilleTexture = tex;
  return tex;
}

export function createCarMaterialSet(
  primaryColor: string,
  accentColor: string,
  options: PaintFinishOptions = {},
): CarMaterialSet {
  const paint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(primaryColor),
    metalness: options.metalness ?? 0.56,
    roughness: options.roughness ?? 0.2,
    clearcoat: options.clearcoat ?? 1.0,
    clearcoatRoughness: options.clearcoatRoughness ?? 0.05,
    anisotropy: options.anisotropy ?? 0,
    reflectivity: 0.95,
    envMapIntensity: 1.45,
  });

  const accent = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentColor),
    metalness: 0.26,
    roughness: 0.42,
    envMapIntensity: 0.95,
  });

  // 짙게 선팅된 반사 자동차 유리: 차체 색상과 확실히 구분되며 스튜디오 조명을 선명하게 반사하고 실내 실루엣이 은은히 비침
  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#060b12'),
    metalness: 0.24,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    ior: 1.52,
    transparent: true,
    opacity: 0.84,
    depthWrite: true,
    envMapIntensity: 2.1,
  });

  // 창틀 고무 몰딩 & 블랙 필러 트림
  const windowTrim = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0c0f15'),
    metalness: 0.18,
    roughness: 0.52,
    envMapIntensity: 0.7,
  });

  const interior = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#181d27'),
    metalness: 0.04,
    roughness: 0.88,
  });

  const tire = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#14171d'),
    metalness: 0.03,
    roughness: 0.92,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f1f5f9'),
    metalness: 0.98,
    roughness: 0.07,
    envMapIntensity: 1.65,
  });

  const alloy = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d4dce8'),
    metalness: 0.92,
    roughness: 0.17,
    envMapIntensity: 1.38,
  });

  const darkAlloy = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#252c38'),
    metalness: 0.82,
    roughness: 0.26,
    envMapIntensity: 1.15,
  });

  const rotor = new THREE.MeshStandardMaterial({
    map: getSharedRotorTexture(),
    metalness: 0.88,
    roughness: 0.28,
    envMapIntensity: 1.1,
  });

  const darkTrim = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#12151c'),
    metalness: 0.14,
    roughness: 0.74,
  });

  const panelLine = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#06080c'),
    metalness: 0.05,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const grilleMesh = new THREE.MeshStandardMaterial({
    map: getSharedGrilleTexture(),
    metalness: 0.34,
    roughness: 0.52,
  });

  const headlight = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    emissive: new THREE.Color('#e8f4ff'),
    emissiveIntensity: 2.6,
    roughness: 0.08,
    metalness: 0.05,
  });

  const headlightBucket = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0d121a'),
    metalness: 0.72,
    roughness: 0.2,
    envMapIntensity: 1.4,
  });

  const taillight = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ef2323'),
    emissive: new THREE.Color('#ff1c1c'),
    emissiveIntensity: 2.4,
    roughness: 0.14,
    metalness: 0.1,
  });

  const taillightHousing = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2b080a'),
    metalness: 0.35,
    roughness: 0.22,
    envMapIntensity: 1.1,
  });

  const amberLight = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f59e0b'),
    emissive: new THREE.Color('#ff9d2e'),
    emissiveIntensity: 2.0,
    roughness: 0.16,
    metalness: 0.1,
  });

  const caliper = new THREE.MeshStandardMaterial({
    color: new THREE.Color(options.caliperColor ?? '#dc2626'),
    metalness: 0.42,
    roughness: 0.28,
  });

  const whiteTrim = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f4f6f9'),
    metalness: 0.16,
    roughness: 0.2,
  });

  return {
    paint,
    accent,
    glass,
    windowTrim,
    interior,
    tire,
    chrome,
    alloy,
    darkAlloy,
    rotor,
    darkTrim,
    panelLine,
    grilleMesh,
    headlight,
    headlightBucket,
    taillight,
    taillightHousing,
    amberLight,
    caliper,
    whiteTrim,
  };
}

export function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      const matList = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (const mat of matList) {
        materials.add(mat);
        const rec = mat as unknown as Record<string, unknown>;
        for (const key of Object.keys(rec)) {
          const val = rec[key];
          if (
            val &&
            typeof val === 'object' &&
            'isTexture' in val &&
            !(val as THREE.Texture).userData?.shared
          ) {
            textures.add(val as THREE.Texture);
          }
        }
      }
    }
  });

  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
}
