import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

export interface StudioStageHandle {
  group: THREE.Group;
  ringMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createShowroomTurntableTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    // 짙은 폴리싱 슬레이트 턴테이블 베이스
    const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
    bgGrad.addColorStop(0, '#1e2430');
    bgGrad.addColorStop(0.68, '#161b25');
    bgGrad.addColorStop(1, '#10141c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, size, size);

    // 건축 타일 조인트 라인 (전시장 턴테이블 감성)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) {
      const offset = i * 145;
      ctx.beginPath();
      ctx.moveTo(0, cy + offset);
      ctx.lineTo(size, cy + offset);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + offset, 0);
      ctx.lineTo(cx + offset, size);
      ctx.stroke();
    }

    // 360도 각도 미세 눈금
    const tickOuter = size * 0.478;
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = (deg * Math.PI) / 180;
      const isMajor = deg % 90 === 0;
      const isMid = deg % 30 === 0;
      const len = isMajor ? 22 : isMid ? 13 : 6;
      ctx.strokeStyle = isMajor
        ? 'rgba(241, 245, 249, 0.38)'
        : isMid
          ? 'rgba(148, 163, 184, 0.2)'
          : 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = isMajor ? 2.2 : 1.1;
      ctx.beginPath();
      ctx.moveTo(
        cx + Math.cos(rad) * (tickOuter - len),
        cy + Math.sin(rad) * (tickOuter - len),
      );
      ctx.lineTo(cx + Math.cos(rad) * tickOuter, cy + Math.sin(rad) * tickOuter);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(0.56, 1.0);
    const grad = ctx.createRadialGradient(0, 0, 20, 0, 0, size * 0.45);
    grad.addColorStop(0, 'rgba(2, 4, 10, 0.82)');
    grad.addColorStop(0.5, 'rgba(3, 6, 12, 0.45)');
    grad.addColorStop(0.82, 'rgba(3, 6, 12, 0.12)');
    grad.addColorStop(1, 'rgba(3, 6, 12, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createStudioStage(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): StudioStageHandle {
  const group = new THREE.Group();
  group.name = 'studio_stage';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  let reflector: Reflector | null = null;

  // 1. 실시간 반사 쇼룸 바닥 (GPU에서 Reflector + 반투명 폴리싱 바닥 레이어링)
  if (!isSoftwareGl) {
    const mirrorGeo = new THREE.CircleGeometry(15, 48);
    reflector = new Reflector(mirrorGeo, {
      clipBias: 0.003,
      textureWidth: 512,
      textureHeight: 512,
      color: 0x3b4454,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = -0.022;
    group.add(reflector);
    geometries.push(mirrorGeo);
  }

  // 외곽 폴리싱 전시장 콘크리트 바닥 (반사 바닥 위에 얹혀 고급스러운 은은한 리플렉션 구현)
  const floorGeo = new THREE.CircleGeometry(36, 64);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0f141e'),
    roughness: 0.24,
    metalness: 0.35,
    clearcoat: 0.78,
    clearcoatRoughness: 0.16,
    transparent: !isSoftwareGl,
    opacity: isSoftwareGl ? 1.0 : 0.74,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -0.014;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
  geometries.push(floorGeo);
  materials.push(floorMat);

  // 2. 원형 플래그십 턴테이블 (반사되는 다크 슬레이트 표면 + 플러시 스틸 외곽 베벨)
  const plinthTex = createShowroomTurntableTexture(maxAnisotropy);
  textures.push(plinthTex);

  const turntableGeo = new THREE.CircleGeometry(3.22, 64);
  turntableGeo.rotateX(-Math.PI / 2);
  const turntableMat = new THREE.MeshPhysicalMaterial({
    map: plinthTex,
    roughness: 0.22,
    metalness: 0.38,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    transparent: !isSoftwareGl,
    opacity: isSoftwareGl ? 1.0 : 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const turntableTop = new THREE.Mesh(turntableGeo, turntableMat);
  turntableTop.position.y = -0.002;
  turntableTop.receiveShadow = true;
  group.add(turntableTop);
  geometries.push(turntableGeo);
  materials.push(turntableMat);

  // 브러시드 스테인리스 스틸 턴테이블 외곽 프레임 링
  const steelRingGeo = new THREE.RingGeometry(3.22, 3.44, 80);
  steelRingGeo.rotateX(-Math.PI / 2);
  const steelRingMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b6c2d2'),
    metalness: 0.92,
    roughness: 0.22,
    envMapIntensity: 1.4,
  });
  const steelRing = new THREE.Mesh(steelRingGeo, steelRingMat);
  steelRing.position.y = 0.002;
  steelRing.receiveShadow = true;
  group.add(steelRing);
  geometries.push(steelRingGeo);
  materials.push(steelRingMat);

  // 상태 피드백 발광 LED 링 (정답 에메랄드 / 오답 코랄 / 기본 실버 / 타이틀 골드)
  const ringGeo = new THREE.TorusGeometry(3.46, 0.02, 12, 84);
  ringGeo.rotateX(Math.PI / 2);
  const ringMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#94a3b8'),
    emissive: new THREE.Color('#64748b'),
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.3,
  });
  const statusRing = new THREE.Mesh(ringGeo, ringMaterial);
  statusRing.position.y = 0.004;
  group.add(statusRing);
  geometries.push(ringGeo);
  materials.push(ringMaterial);

  // 3. 차량 하부 접지 컨택트 섀도우
  const shadowTex = createContactShadowTexture();
  textures.push(shadowTex);
  const shadowGeo = new THREE.PlaneGeometry(5.8, 5.8);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = 0.006;
  group.add(shadowPlane);
  geometries.push(shadowGeo);
  materials.push(shadowMat);

  // 4. 고급 전시장 천장 사각 LED 라이트 프레임 (차체 클리어코트에 길고 선명한 반사 라인 연출)
  const ledMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    emissive: new THREE.Color('#eef6ff'),
    emissiveIntensity: 2.0,
    roughness: 0.2,
    metalness: 0.1,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1a202c'),
    metalness: 0.6,
    roughness: 0.4,
  });
  materials.push(ledMat, frameMat);

  const ceilingY = 4.65;
  const barW = 6.2;
  const barD = 4.8;
  const segments: [number, number, number, number, number, number][] = [
    [barW, 0.06, 0.1, 0, ceilingY, barD / 2],
    [barW, 0.06, 0.1, 0, ceilingY, -barD / 2],
    [0.1, 0.06, barD, barW / 2, ceilingY, 0],
    [0.1, 0.06, barD, -barW / 2, ceilingY, 0],
    // 중앙 보조 소프트박스 스트립
    [3.8, 0.05, 0.12, 0, ceilingY + 0.12, 0],
  ];
  for (const [w, h, d, x, y, z] of segments) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const bar = new THREE.Mesh(geo, ledMat);
    bar.position.set(x, y, z);
    group.add(bar);
    geometries.push(geo);
  }

  // 5. 원거리 쇼룸 건축 기둥 실루엣 (빈 우주 대신 실제 자동차 전시장 공간감 부여)
  const pillarGeo = new THREE.BoxGeometry(0.45, 7.2, 0.45);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#141a24'),
    roughness: 0.72,
    metalness: 0.25,
  });
  geometries.push(pillarGeo);
  materials.push(pillarMat);

  const pillarCount = 12;
  const pillarRadius = 15.5;
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2 + 0.22;
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(
      Math.cos(angle) * pillarRadius,
      3.55,
      Math.sin(angle) * pillarRadius,
    );
    pillar.lookAt(0, 3.55, 0);
    group.add(pillar);
  }

  return {
    group,
    ringMaterial,
    dispose: () => {
      if (reflector) {
        reflector.dispose();
      }
      geometries.forEach((g) => g.dispose());
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
