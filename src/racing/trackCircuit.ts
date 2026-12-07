import * as THREE from 'three';

export const ROAD_HALF_WIDTH = 7.0;
export const CURB_WIDTH = 1.15;
export const CURB_OUTER_OFFSET = ROAD_HALF_WIDTH + CURB_WIDTH; // 8.15m
export const BARRIER_OFFSET = 11.0; // 도로 연석 밖 좁은 잔디 갓길 + 안전 방호벽

export interface TrackSample {
  t: number; // 0..1 진행도
  pos: THREE.Vector3;
  tangent: THREE.Vector3; // 전진 방향 (단위 벡터, y=0)
  right: THREE.Vector3; // 진행 방향 기준 오른쪽 (단위 벡터, y=0)
  curvature: number; // 0(직선)..1(급커브) 앞쪽 커브 강도
}

export interface StartGridSlot {
  pos: THREE.Vector3;
  heading: number;
  lateralOffset: number;
}

export interface TrackQueryResult {
  t: number; // 0..1
  signedOffset: number; // +면 오른쪽, -면 왼쪽 (m)
  absOffset: number;
  closestPoint: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  sampleIndex: number;
}

export type GantryLightState = 'off' | 'count3' | 'count2' | 'count1' | 'go';

export interface BuiltTrackCircuit {
  group: THREE.Group;
  samples: TrackSample[];
  totalLength: number;
  startPos: THREE.Vector3;
  startHeading: number;
  startGridSlots: StartGridSlot[]; // 2x2 출발 그리드 4칸 (앞줄 좌/우, 뒷줄 좌/우)
  queryPoint: (x: number, z: number, hintIndex?: number) => TrackQueryResult;
  setGantryLights: (state: GantryLightState) => void;
  dispose: () => void;
}

/**
 * 낮 시간대 아스팔트 텍스처 (미세 노면 질감 + 좌우 흰 실선 + 중앙 점선)
 */
function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#333a45';
    ctx.fillRect(0, 0, 512, 512);

    // 가벼운 결정적 아스팔트 노이즈 (랜덤 대신 시드 루프로 일관된 질감)
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = Math.floor(42 + rand() * 34);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // 주행 레인 미묘한 타이어 마모 음영
    const laneGrad1 = ctx.createLinearGradient(96, 0, 210, 0);
    laneGrad1.addColorStop(0, 'rgba(20,24,30,0)');
    laneGrad1.addColorStop(0.5, 'rgba(20,24,30,0.22)');
    laneGrad1.addColorStop(1, 'rgba(20,24,30,0)');
    ctx.fillStyle = laneGrad1;
    ctx.fillRect(96, 0, 114, 512);

    const laneGrad2 = ctx.createLinearGradient(302, 0, 416, 0);
    laneGrad2.addColorStop(0, 'rgba(20,24,30,0)');
    laneGrad2.addColorStop(0.5, 'rgba(20,24,30,0.22)');
    laneGrad2.addColorStop(1, 'rgba(20,24,30,0)');
    ctx.fillStyle = laneGrad2;
    ctx.fillRect(302, 0, 114, 512);

    // 좌우 백색 차선
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(18, 0, 11, 512);
    ctx.fillRect(483, 0, 11, 512);

    // 중앙 은은한 점선
    ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
    for (let y = 24; y < 512; y += 128) {
      ctx.fillRect(252, y, 8, 56);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(maxAniso, 8);
  return tex;
}

/**
 * 빨강·흰색 서킷 연석 텍스처
 */
function createCurbTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 64, 128);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 128, 64, 128);
    ctx.fillStyle = 'rgba(15,23,42,0.12)';
    ctx.fillRect(0, 0, 6, 256);
    ctx.fillRect(58, 0, 6, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(maxAniso, 4);
  return tex;
}

/**
 * 낮 시간 잔디밭 텍스처 (잔디 깎기 줄무늬 + 미세 질감)
 */
function createGrassTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#4e9145';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#569c4c';
    ctx.fillRect(0, 0, 128, 256);

    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 1800; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(42,88,36,0.22)' : 'rgba(128,186,98,0.2)';
      ctx.fillRect(x, y, 2, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  tex.anisotropy = Math.min(maxAniso, 4);
  return tex;
}

/**
 * 출발선/결승선 체커기 바닥 텍스처
 */
function createCheckerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cols = 16;
    const rows = 4;
    const cw = 512 / cols;
    const ch = 128 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#111827';
        ctx.fillRect(c * cw, r * ch, cw, ch);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAniso, 8);
  return tex;
}

/**
 * 안전 방호벽 텍스처 (흰색 베이스 + 파란/빨간 서킷 라인)
 */
function createBarrierTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 12, 128, 20);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(128, 12, 128, 20);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 50, 256, 14);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(maxAniso, 4);
  return tex;
}

/**
 * 출발 아치 상단 보드 텍스처
 */
function createGantryBannerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 128);
    // 좌우 체커 포인트
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#1e293b';
        ctx.fillRect(c * 24, r * 32, 24, 32);
        ctx.fillRect(512 - (c + 1) * 24, r * 32, 24, 32);
      }
    }
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(72, 10, 368, 6);
    ctx.fillRect(72, 112, 368, 6);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('START · FINISH', 256, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAniso, 8);
  return tex;
}

/**
 * 닫힌 트랙 중심선을 따라 수평 리본 메시 생성 (외향 +Y 법선 보장)
 */
function createTrackRibbonGeometry(
  samples: TrackSample[],
  leftOffset: number,
  rightOffset: number,
  yHeight: number,
  vRepeatTotal: number,
): THREE.BufferGeometry {
  const n = samples.length;
  const positions = new Float32Array((n + 1) * 2 * 3);
  const normals = new Float32Array((n + 1) * 2 * 3);
  const uvs = new Float32Array((n + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const s = samples[i % n];
    const v = (i / n) * vRepeatTotal;

    const lx = s.pos.x + s.right.x * leftOffset;
    const lz = s.pos.z + s.right.z * leftOffset;
    const rx = s.pos.x + s.right.x * rightOffset;
    const rz = s.pos.z + s.right.z * rightOffset;

    const basePos = i * 6;
    positions[basePos] = lx;
    positions[basePos + 1] = yHeight;
    positions[basePos + 2] = lz;
    positions[basePos + 3] = rx;
    positions[basePos + 4] = yHeight;
    positions[basePos + 5] = rz;

    normals[basePos] = 0;
    normals[basePos + 1] = 1;
    normals[basePos + 2] = 0;
    normals[basePos + 3] = 0;
    normals[basePos + 4] = 1;
    normals[basePos + 5] = 0;

    const baseUv = i * 4;
    uvs[baseUv] = 0;
    uvs[baseUv + 1] = v;
    uvs[baseUv + 2] = 1;
    uvs[baseUv + 3] = v;

    if (i < n) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      // leftOffset < rightOffset 기준: (L0, R0, L1), (R0, R1, L1) -> 법선 +Y
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * 닫힌 트랙을 따라 입체 안전 방호벽(3면: 내측면 + 상단 + 외측면) 단일 메시 생성
 */
function createBarrierRibbonGeometry(
  samples: TrackSample[],
  centerOffset: number,
  thickness: number,
  height: number,
  uRepeatTotal: number,
): THREE.BufferGeometry {
  const n = samples.length;
  const halfT = thickness * 0.5;
  const o0 = centerOffset - halfT;
  const o1 = centerOffset + halfT;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 4개 프로파일 점: (o0, 0), (o0, height), (o1, height), (o1, 0)
  // 각 세그먼트마다 좌벽, 상단, 우벽 3개 쿼드 생성
  let vIndex = 0;
  for (let i = 0; i < n; i++) {
    const s0 = samples[i];
    const s1 = samples[(i + 1) % n];
    const u0 = (i / n) * uRepeatTotal;
    const u1 = ((i + 1) / n) * uRepeatTotal;

    const p00 = [s0.pos.x + s0.right.x * o0, 0, s0.pos.z + s0.right.z * o0];
    const p01 = [s0.pos.x + s0.right.x * o0, height, s0.pos.z + s0.right.z * o0];
    const p02 = [s0.pos.x + s0.right.x * o1, height, s0.pos.z + s0.right.z * o1];
    const p03 = [s0.pos.x + s0.right.x * o1, 0, s0.pos.z + s0.right.z * o1];

    const p10 = [s1.pos.x + s1.right.x * o0, 0, s1.pos.z + s1.right.z * o0];
    const p11 = [s1.pos.x + s1.right.x * o0, height, s1.pos.z + s1.right.z * o0];
    const p12 = [s1.pos.x + s1.right.x * o1, height, s1.pos.z + s1.right.z * o1];
    const p13 = [s1.pos.x + s1.right.x * o1, 0, s1.pos.z + s1.right.z * o1];

    const pushQuad = (a: number[], b: number[], c: number[], d: number[]) => {
      positions.push(...a, ...b, ...c, ...d);
      uvs.push(u0, 0, u1, 0, u1, 1, u0, 1);
      indices.push(vIndex, vIndex + 1, vIndex + 2, vIndex, vIndex + 2, vIndex + 3);
      vIndex += 4;
    };

    // o0 쪽 면 (왼쪽 방향 외향)
    pushQuad(p10, p00, p01, p11);
    // 상단 면 (+Y)
    pushQuad(p01, p02, p12, p11);
    // o1 쪽 면 (오른쪽 방향 외향)
    pushQuad(p03, p13, p12, p02);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 단순하지만 재미있는 낮 서킷 (타원에 부드러운 S자 굽은 길 2곳) 생성
 */
export function buildDaytimeTrackCircuit(maxAniso = 4): BuiltTrackCircuit {
  const group = new THREE.Group();
  group.name = 'daytime_racing_circuit';

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    ownedTexs.push(t);
    return t;
  };

  // 타원형 메인 스트레이트 + 완만한 1코너 + 부드러운 S자 커브 2곳 + 최종 코너
  const controlPoints = [
    new THREE.Vector3(-52, 0, 0), // 출발선 (t=0, +Z 방향 직선)
    new THREE.Vector3(-52, 0, 44), // 메인 직선 끝
    new THREE.Vector3(-28, 0, 82), // 1코너 진입
    new THREE.Vector3(18, 0, 86), // 1코너 정점
    new THREE.Vector3(58, 0, 58), // 백스트레치 진입
    new THREE.Vector3(42, 0, 16), // 굽은 길 1 (안쪽 S커브)
    new THREE.Vector3(64, 0, -28), // 굽은 길 2 (바깥쪽 S커브)
    new THREE.Vector3(42, 0, -72), // 최종 코너 진입
    new THREE.Vector3(-6, 0, -84), // 최종 코너 정점
    new THREE.Vector3(-44, 0, -64), // 메인 직선 합류
    new THREE.Vector3(-52, 0, -34), // 출발선 직전 직선 정렬
  ];

  const curve = new THREE.CatmullRomCurve3(controlPoints, true, 'centripetal', 0.5);
  const SAMPLE_COUNT = 220;
  const totalLength = curve.getLength();
  const samples: TrackSample[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const t = i / SAMPLE_COUNT;
    const pos = curve.getPointAt(t);
    pos.y = 0;
    const tangent = curve.getTangentAt(t);
    tangent.y = 0;
    tangent.normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    samples.push({ t, pos, tangent, right, curvature: 0 });
  }

  // 각 지점에서 앞쪽 코너 굴곡 강도(0=직선, 1=급커브)를 미리 계산해 AI 커브 감속에 활용
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const sNear = samples[(i + 2) % SAMPLE_COUNT];
    const sMid = samples[(i + 9) % SAMPLE_COUNT];
    const sFar = samples[(i + 16) % SAMPLE_COUNT];
    const turnNear = 1 - THREE.MathUtils.clamp(sNear.tangent.dot(sMid.tangent), -1, 1);
    const turnFar = 1 - THREE.MathUtils.clamp(sNear.tangent.dot(sFar.tangent), -1, 1);
    samples[i].curvature = THREE.MathUtils.clamp(
      Math.max(turnNear * 3.8, turnFar * 1.95),
      0,
      1,
    );
  }

  // 1. 넓은 낮 잔디밭 평면 (y = 0)
  const grassTex = trackTex(createGrassTexture(maxAniso));
  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const groundGeo = trackGeo(new THREE.PlaneGeometry(760, 760));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMesh = new THREE.Mesh(groundGeo, grassMat);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // 2. 원경 완만한 낮 구릉지대 링 (공허한 평면 끝을 자연스럽게 감싸기)
  const hillGeo = trackGeo(new THREE.CylinderGeometry(235, 290, 26, 36, 1, true));
  const hillPos = hillGeo.attributes.position;
  for (let i = 0; i < hillPos.count; i++) {
    const y = hillPos.getY(i);
    if (y > 0) {
      const ang = Math.atan2(hillPos.getZ(i), hillPos.getX(i));
      const wave =
        Math.sin(ang * 5) * 6.5 + Math.cos(ang * 9 + 0.8) * 3.5 + 4;
      hillPos.setY(i, y + wave);
    }
  }
  hillGeo.computeVertexNormals();
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#6ca664',
      roughness: 0.96,
      metalness: 0.0,
      side: THREE.BackSide,
    }),
  );
  const hillMesh = new THREE.Mesh(hillGeo, hillMat);
  hillMesh.position.y = 11;
  group.add(hillMesh);

  // 3. 아스팔트 도로 (y = 0.04)
  const asphaltTex = trackTex(createAsphaltTexture(maxAniso));
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.84,
      metalness: 0.04,
    }),
  );
  const roadGeo = trackGeo(
    createTrackRibbonGeometry(
      samples,
      -ROAD_HALF_WIDTH,
      ROAD_HALF_WIDTH,
      0.04,
      Math.round(totalLength / 10),
    ),
  );
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // 4. 좌/우 빨강·흰색 서킷 연석 (y = 0.055)
  const curbTex = trackTex(createCurbTexture(maxAniso));
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: curbTex,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );
  const curbRepeats = Math.round(totalLength / 3.2);
  const leftCurbGeo = trackGeo(
    createTrackRibbonGeometry(
      samples,
      -CURB_OUTER_OFFSET,
      -ROAD_HALF_WIDTH + 0.05,
      0.055,
      curbRepeats,
    ),
  );
  const rightCurbGeo = trackGeo(
    createTrackRibbonGeometry(
      samples,
      ROAD_HALF_WIDTH - 0.05,
      CURB_OUTER_OFFSET,
      0.055,
      curbRepeats,
    ),
  );
  const leftCurb = new THREE.Mesh(leftCurbGeo, curbMat);
  const rightCurb = new THREE.Mesh(rightCurbGeo, curbMat);
  leftCurb.receiveShadow = true;
  rightCurb.receiveShadow = true;
  group.add(leftCurb, rightCurb);

  // 5. 트랙 외곽/내곽 안전 방호벽 (물리 벽과 정확히 일치)
  const barrierTex = trackTex(createBarrierTexture(maxAniso));
  const barrierMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: barrierTex,
      roughness: 0.55,
      metalness: 0.15,
    }),
  );
  const barrierRepeats = Math.round(totalLength / 8);
  const outerBarrierGeo = trackGeo(
    createBarrierRibbonGeometry(samples, -BARRIER_OFFSET - 0.25, 0.5, 1.15, barrierRepeats),
  );
  const innerBarrierGeo = trackGeo(
    createBarrierRibbonGeometry(samples, BARRIER_OFFSET + 0.25, 0.5, 1.15, barrierRepeats),
  );
  const outerBarrier = new THREE.Mesh(outerBarrierGeo, barrierMat);
  const innerBarrier = new THREE.Mesh(innerBarrierGeo, barrierMat);
  outerBarrier.castShadow = false;
  outerBarrier.receiveShadow = true;
  innerBarrier.castShadow = false;
  innerBarrier.receiveShadow = true;
  group.add(outerBarrier, innerBarrier);

  // 6. 출발선 체커 라인 + 오버헤드 스타트 아치 + 3연 카운트다운 신호등
  const s0 = samples[0];
  const startHeading = Math.atan2(s0.tangent.x, s0.tangent.z);

  const checkerTex = trackTex(createCheckerTexture(maxAniso));
  const checkerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: checkerTex,
      roughness: 0.75,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const checkerGeo = trackGeo(new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, 3.0));
  checkerGeo.rotateX(-Math.PI / 2);
  const checkerMesh = new THREE.Mesh(checkerGeo, checkerMat);
  checkerMesh.position.set(s0.pos.x, 0.065, s0.pos.z);
  checkerMesh.rotation.y = startHeading;
  checkerMesh.receiveShadow = true;
  group.add(checkerMesh);

  // 오버헤드 스타트 아치 (운전자가 출발 직전 정면에서 보는 3-2-1 신호등 포함)
  const gantry = new THREE.Group();
  gantry.position.set(s0.pos.x, 0, s0.pos.z);
  gantry.rotation.y = startHeading;

  const pillarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.45, metalness: 0.3 }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45, metalness: 0.2 }),
  );
  const darkBoxMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5, metalness: 0.25 }),
  );
  const bannerTex = trackTex(createGantryBannerTexture(maxAniso));
  const bannerMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: bannerTex,
      roughness: 0.4,
      metalness: 0.1,
    }),
  );

  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.65, 5.4, 0.65));
  const baseGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.8, 1.15));
  const spanW = ROAD_HALF_WIDTH * 2 + 2.8;
  for (const side of [-1, 1]) {
    const px = side * (ROAD_HALF_WIDTH + 1.45);
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(px, 2.7, 0);
    gantry.add(pillar);

    const base = new THREE.Mesh(baseGeo, accentMat);
    base.position.set(px, 0.4, 0);
    gantry.add(base);
  }

  const beamGeo = trackGeo(new THREE.BoxGeometry(spanW, 1.15, 0.72));
  const beam = new THREE.Mesh(beamGeo, darkBoxMat);
  beam.position.set(0, 5.1, 0);
  gantry.add(beam);

  const signGeo = trackGeo(new THREE.PlaneGeometry(spanW - 1.6, 0.96));
  const signBack = new THREE.Mesh(signGeo, bannerMat);
  signBack.position.set(0, 5.1, -0.37);
  signBack.rotation.y = Math.PI; // 출발선 뒤에 선 드라이버(+Z 주시)를 정면으로 마주봄
  gantry.add(signBack);

  const signFront = new THREE.Mesh(signGeo, bannerMat);
  signFront.position.set(0, 5.1, 0.37);
  gantry.add(signFront);

  // 3개의 카운트다운 램프 하우징 (아치 하단에 배치)
  const housingGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.78, 0.45));
  const housing = new THREE.Mesh(housingGeo, darkBoxMat);
  housing.position.set(0, 4.18, -0.18);
  gantry.add(housing);

  const lampGeo = trackGeo(new THREE.CircleGeometry(0.24, 16));
  const lampMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const lMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1e293b',
        emissive: '#000000',
        emissiveIntensity: 0,
        roughness: 0.2,
      }),
    );
    lampMats.push(lMat);
    const lamp = new THREE.Mesh(lampGeo, lMat);
    lamp.position.set((i - 1) * 0.95, 4.18, -0.42);
    lamp.rotation.y = Math.PI;
    gantry.add(lamp);
  }
  group.add(gantry);

  // 7. 가벼운 InstancedMesh 나무 (학교 PC/전자칠판에서도 2 드로우콜로 쾌적하게!)
  const queryPointRaw = (x: number, z: number, hintIndex?: number): TrackQueryResult => {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIndex !== undefined) {
      // 빠른 국소 탐색 (±24 샘플) — 직전 위치 근처를 우선 탐색해 60fps 유지
      const windowRadius = 24;
      for (let offset = -windowRadius; offset <= windowRadius; offset++) {
        const idx = (hintIndex + offset + SAMPLE_COUNT) % SAMPLE_COUNT;
        const p = samples[idx].pos;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
        }
      }
    }

    // 힌트가 없거나 너무 멀리 벗어난 경우 전체 안전 탐색
    if (hintIndex === undefined || bestDistSq > 450) {
      bestDistSq = Infinity;
      for (let i = 0; i < SAMPLE_COUNT; i++) {
        const p = samples[i].pos;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }

    // 인접 세그먼트에 정밀 투영해 부드러운 t와 횡방향 거리 계산
    const prevIdx = (bestIdx - 1 + SAMPLE_COUNT) % SAMPLE_COUNT;
    const nextIdx = (bestIdx + 1) % SAMPLE_COUNT;
    const cur = samples[bestIdx];
    const dxCur = x - cur.pos.x;
    const dzCur = z - cur.pos.z;
    const along = dxCur * cur.tangent.x + dzCur * cur.tangent.z;

    const segTargetIdx = along >= 0 ? nextIdx : prevIdx;
    const sA = along >= 0 ? cur : samples[segTargetIdx];
    const sB = along >= 0 ? samples[segTargetIdx] : cur;

    const segX = sB.pos.x - sA.pos.x;
    const segZ = sB.pos.z - sA.pos.z;
    const segLenSq = segX * segX + segZ * segZ;
    const frac =
      segLenSq > 1e-6
        ? THREE.MathUtils.clamp(
            ((x - sA.pos.x) * segX + (z - sA.pos.z) * segZ) / segLenSq,
            0,
            1,
          )
        : 0;

    const closestPoint = new THREE.Vector3(
      sA.pos.x + segX * frac,
      0,
      sA.pos.z + segZ * frac,
    );
    const tangent = new THREE.Vector3(
      sA.tangent.x + (sB.tangent.x - sA.tangent.x) * frac,
      0,
      sA.tangent.z + (sB.tangent.z - sA.tangent.z) * frac,
    ).normalize();
    const right = new THREE.Vector3(-tangent.z, 0, tangent.x);

    const relX = x - closestPoint.x;
    const relZ = z - closestPoint.z;
    const signedOffset = relX * right.x + relZ * right.z;

    const baseIndex = along >= 0 ? bestIdx : segTargetIdx;
    const t = ((baseIndex + frac) / SAMPLE_COUNT) % 1;

    return {
      t,
      signedOffset,
      absOffset: Math.abs(signedOffset),
      closestPoint,
      tangent,
      right,
      sampleIndex: bestIdx,
    };
  };

  // 나무 배치 후보 (트랙 방호벽에서 안전하게 떨어진 위치만 선별)
  const treePositions: { x: number; z: number; scale: number; tint: number }[] = [];
  let treeSeed = 9001;
  const nextRand = () => {
    treeSeed = (treeSeed * 16807) % 2147483647;
    return (treeSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 180 && treePositions.length < 48; i++) {
    const angle = nextRand() * Math.PI * 2;
    const radius = 18 + nextRand() * 145;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius * 1.15;
    const q = queryPointRaw(tx, tz);
    if (q.absOffset > BARRIER_OFFSET + 5.0) {
      treePositions.push({
        x: tx,
        z: tz,
        scale: 0.82 + nextRand() * 0.48,
        tint: nextRand(),
      });
    }
  }

  if (treePositions.length > 0) {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 7));
    trunkGeo.translate(0, 1.1, 0);
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.92 }),
    );
    const canopyLowerGeo = trackGeo(new THREE.ConeGeometry(2.1, 4.2, 8));
    canopyLowerGeo.translate(0, 3.8, 0);
    const canopyUpperGeo = trackGeo(new THREE.ConeGeometry(1.5, 3.3, 8));
    canopyUpperGeo.translate(0, 5.7, 0);
    const canopyMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }),
    );

    const count = treePositions.length;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const lowerCanopies = new THREE.InstancedMesh(canopyLowerGeo, canopyMat, count);
    const upperCanopies = new THREE.InstancedMesh(canopyUpperGeo, canopyMat, count);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const tp = treePositions[i];
      dummy.position.set(tp.x, 0, tp.z);
      dummy.rotation.set(0, tp.tint * Math.PI * 2, 0);
      dummy.scale.setScalar(tp.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      lowerCanopies.setMatrixAt(i, dummy.matrix);
      upperCanopies.setMatrixAt(i, dummy.matrix);

      color.setHSL(0.32 + (tp.tint - 0.5) * 0.05, 0.44, 0.28 + tp.tint * 0.08);
      lowerCanopies.setColorAt(i, color);
      color.offsetHSL(0, 0.03, 0.04);
      upperCanopies.setColorAt(i, color);
    }
    trunks.instanceMatrix.needsUpdate = true;
    lowerCanopies.instanceMatrix.needsUpdate = true;
    upperCanopies.instanceMatrix.needsUpdate = true;
    if (lowerCanopies.instanceColor) lowerCanopies.instanceColor.needsUpdate = true;
    if (upperCanopies.instanceColor) upperCanopies.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    lowerCanopies.computeBoundingSphere();
    upperCanopies.computeBoundingSphere();

    group.add(trunks, lowerCanopies, upperCanopies);
  }

  // 2줄(2x2) 출발 그리드 4칸 (앞줄: -6.0m 좌/우, 뒷줄: -13.2m 좌/우)
  const gridDefs = [
    { backDist: 6.0, lateral: -2.45 }, // 앞줄 왼쪽 (AI 1)
    { backDist: 6.0, lateral: 2.45 }, // 앞줄 오른쪽 (AI 2)
    { backDist: 13.2, lateral: -2.45 }, // 뒷줄 왼쪽 (AI 3)
    { backDist: 13.2, lateral: 2.45 }, // 뒷줄 오른쪽 (플레이어)
  ];

  const startGridSlots: StartGridSlot[] = gridDefs.map((def) => {
    const pos = s0.pos
      .clone()
      .addScaledVector(s0.tangent, -def.backDist)
      .addScaledVector(s0.right, def.lateral);
    return {
      pos,
      heading: startHeading,
      lateralOffset: def.lateral,
    };
  });

  // 아스팔트 위 2x2 출발 그리드 흰색 브래킷 라인 (가벼운 단일 재질 공유)
  const gridLineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      transparent: true,
      opacity: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const gridFrontGeo = trackGeo(new THREE.PlaneGeometry(2.6, 0.24));
  gridFrontGeo.rotateX(-Math.PI / 2);
  const gridSideGeo = trackGeo(new THREE.PlaneGeometry(0.22, 1.35));
  gridSideGeo.rotateX(-Math.PI / 2);

  for (const slot of startGridSlots) {
    const bracket = new THREE.Group();
    bracket.position.set(slot.pos.x, 0.062, slot.pos.z);
    bracket.rotation.y = slot.heading;

    const frontBar = new THREE.Mesh(gridFrontGeo, gridLineMat);
    frontBar.position.set(0, 0, 2.55);
    bracket.add(frontBar);

    const leftBar = new THREE.Mesh(gridSideGeo, gridLineMat);
    leftBar.position.set(-1.19, 0, 1.98);
    bracket.add(leftBar);

    const rightBar = new THREE.Mesh(gridSideGeo, gridLineMat);
    rightBar.position.set(1.19, 0, 1.98);
    bracket.add(rightBar);

    group.add(bracket);
  }

  // 기본 출발 위치 (플레이어 그리드 슬롯 기준)
  const startPos = startGridSlots[3].pos.clone();

  const setGantryLights = (state: GantryLightState) => {
    for (let i = 0; i < lampMats.length; i++) {
      const m = lampMats[i];
      if (state === 'off') {
        m.color.set('#1e293b');
        m.emissive.set('#000000');
        m.emissiveIntensity = 0;
      } else if (state === 'go') {
        m.color.set('#22c55e');
        m.emissive.set('#22c55e');
        m.emissiveIntensity = 2.4;
      } else {
        const litCount = state === 'count3' ? 1 : state === 'count2' ? 2 : 3;
        if (i < litCount) {
          m.color.set('#ef4444');
          m.emissive.set('#ef4444');
          m.emissiveIntensity = 2.2;
        } else {
          m.color.set('#1e293b');
          m.emissive.set('#000000');
          m.emissiveIntensity = 0;
        }
      }
    }
  };

  return {
    group,
    samples,
    totalLength,
    startPos,
    startHeading,
    startGridSlots,
    queryPoint: queryPointRaw,
    setGantryLights,
    dispose: () => {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
      for (const t of ownedTexs) t.dispose();
    },
  };
}
