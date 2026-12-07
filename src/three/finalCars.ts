import * as THREE from 'three';
import type { CarSpec } from '../data/carsData';
import type { CarMaterialSet } from './carMaterials';
import type { CarBuilderToolkit } from './carToolkitTypes';

// 런던 택시 지붕 'TAXI' 발광 사인 캔버스 텍스처 (캐시)
let taxiSignTexture: THREE.CanvasTexture | null = null;
function getTaxiSignTexture(): THREE.CanvasTexture {
  if (taxiSignTexture) return taxiSignTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = '#111827';
    ctx.font = '900 58px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TAXI', 128, 52);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.shared = true;
  taxiSignTexture = tex;
  return tex;
}

// ============================================================================
// 38. 혼다 시빅 타입 R (Honda Civic Type R FL5)
//     — 와이드 핫해치 + 대형 블랙 리어 윙 + 범퍼 중앙 3구(트리플) 배기구!
// ============================================================================
function buildCivicTypeR(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.89;
  const wheelR = 0.34;
  const frontWZ = 1.4;
  const rearWZ = -1.33;
  const sillY = 0.15;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.28,
      frontZ: 2.3,
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.17,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.036,
      bevelThickness: 0.052,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.075,
      tailTaper: 0.06,
      noseRoundness: 0.09,
      tailRoundness: 0.075,
      sideBarrel: 0.028,
      hoodCrown: 0.022,
      rearHaunch: 0.032,
      upperProfile: [
        [2.3, 0.29],
        [2.26, 0.68],
        [1.96, 0.82],
        [1.12, 0.92],
        [-1.36, 0.97],
        [-2.2, 0.94],
        [-2.28, 0.82],
        [-2.28, 0.34],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.14,
      baseFrontY: 0.91,
      roofProfile: [
        [0.44, 1.38],
        [-0.24, 1.4],
        [-1.08, 1.34],
      ],
      baseRearZ: -2.06,
      baseRearY: 0.95,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.22,
      roofFrontW: W - 0.44,
      roofRearW: W - 0.48,
      roofThickness: 0.046,
      roofCrownY: 0.026,
      glassCurveZ: 0.075,
      smooth: true,
      bPillarZ: -0.02,
      bPillarWidth: 0.075,
      cPillarBaseZ: -1.72,
      cPillarWidth: 0.18,
      hasRearSeats: true,
    },
    mats,
  );

  // 시빅 타입 R 시그니처 1: 대형 블랙 서킷 리어 윙 스포일러 + 보닛 에어 벤트 + 블랙 사이드 스커트
  tk.addBox(root, 1.72, 0.042, 0.26, mats.darkTrim, [0, 1.2, -2.14], [0.08, 0, 0]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.032, 0.14, 0.28, mats.darkTrim, [side * 0.86, 1.18, -2.14]);
    tk.addBox(root, 0.04, 0.24, 0.12, mats.darkTrim, [side * 0.48, 1.07, -2.08], [-0.14, 0, 0]);
    tk.addBox(root, 0.042, 0.08, 1.98, mats.darkTrim, [side * (W * 0.5 + 0.01), sillY + 0.03, 0.04], [0, 0, 0], false);
    // 프런트 펜더 블랙 아웃렛 벤트
    tk.addBox(root, 0.032, 0.22, 0.12, mats.darkTrim, [side * (W * 0.5 + 0.006), 0.54, 0.92], [0, 0, 0], false);
  }
  // 보닛 중앙 블랙 열배출구
  tk.addBox(root, 0.42, 0.022, 0.24, mats.grilleMesh, [0, 0.87, 1.62], [0.1, 0, 0], false);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.26, W, sillY, 'yspoke', mats);

  // 전면: 와이드 블랙 허니콤 상/하단 그릴 + 날렵한 LED 헤드램프 + 프런트 스플리터
  const frontFaceZ = 2.33;
  tk.addBox(root, 0.94, 0.12, 0.045, mats.grilleMesh, [0, 0.72, frontFaceZ - 0.015]);
  tk.addBox(root, 1.48, 0.24, 0.055, mats.grilleMesh, [0, 0.39, frontFaceZ - 0.005]);
  tk.addBox(root, W - 0.12, 0.042, 0.1, mats.darkTrim, [0, 0.19, frontFaceZ + 0.01]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.38, 0.11, 0.14, mats.headlightBucket, [side * 0.66, 0.72, frontFaceZ - 0.08], [0, side * 0.22, 0]);
    tk.addBox(root, 0.32, 0.028, 0.024, mats.headlight, [side * 0.66, 0.74, frontFaceZ - 0.012], [0, side * 0.22, 0], false);
    tk.addBox(root, 0.18, 0.048, 0.022, mats.headlight, [side * 0.64, 0.69, frontFaceZ - 0.012], [0, side * 0.22, 0], false);
  }
  tk.addLicensePlate(root, frontFaceZ + 0.028, 0.48, true, mats, 0.44, 0.095);

  // 후면: 시빅 타입 R 시그니처 2 — 범퍼 정중앙 3구(트리플) 크롬 배기구 + 공격적 디퓨저 + 풀와이드 테일램프!
  const rearFaceZ = -2.31;
  tk.addBox(root, W - 0.22, 0.04, 0.032, mats.taillight, [0, 0.88, rearFaceZ - 0.008], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.36, 0.13, 0.048, mats.taillightHousing, [side * 0.7, 0.86, rearFaceZ + 0.01], [0, side * -0.14, 0]);
    tk.addBox(root, 0.3, 0.065, 0.024, mats.taillight, [side * 0.7, 0.86, rearFaceZ - 0.014], [0, side * -0.14, 0], false);
  }
  tk.addBox(root, W - 0.16, 0.24, 0.08, mats.darkTrim, [0, 0.31, rearFaceZ + 0.014]);
  // 정중앙 3구 배기구 (가운데가 살짝 더 큼!)
  tk.addExhaustTips(root, [0], rearFaceZ - 0.028, 0.28, 0.052, mats);
  tk.addExhaustTips(root, [-0.125, 0.125], rearFaceZ - 0.024, 0.28, 0.042, mats);
  tk.addLicensePlate(root, rearFaceZ - 0.014, 0.6, false, mats, 0.44, 0.1);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.98,
      midZ: -0.02,
      rearZ: -1.04,
      bottomY: 0.24,
      topY: 0.92,
      handleY: 0.82,
      halfW: W * 0.5,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.92, 0.98, W * 0.5 - 0.03, mats.darkTrim, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.72, frontFaceZ + 0.018],
      rearPos: [0, 0.8, rearFaceZ - 0.014],
      radius: 0.064,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 39. 마쓰다 MX-5 미아타 (Mazda MX-5 Roadster)
//     — 지붕이 완전히 열린 컴팩트 2인승 오픈카 + 시트·롤 후프·오픈 콕핏 + 경사진 단독 앞유리!
// ============================================================================
function buildMazdaMX5(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.74;
  const wheelR = 0.31;
  const frontWZ = 1.22;
  const rearWZ = -1.1;
  const sillY = 0.14;

  // 1. 유려한 소형 로드스터 하부 차체 (중앙 콕핏 구간은 낮게 파서 오픈카 실루엣 극대화!)
  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -1.94,
      frontZ: 1.96,
      sillY,
      rearBumperY: 0.23,
      frontChinY: 0.17,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.045,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.046,
      bevelThickness: 0.064,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.12,
      tailTaper: 0.1,
      noseRoundness: 0.14,
      tailRoundness: 0.12,
      sideBarrel: 0.04,
      hoodCrown: 0.032,
      rearHaunch: 0.035,
      upperProfile: [
        [1.96, 0.28],
        [1.88, 0.56],
        [1.46, 0.72],
        [0.64, 0.79],
        [0.32, 0.77],
        [-0.74, 0.8],
        [-1.34, 0.85],
        [-1.88, 0.78],
        [-1.94, 0.32],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 2. 진짜 오픈톱 2인승 콕핏 인테리어 (검은 실내 웰 + 대시보드 + 운전대 + 2인승 스포츠 시트 + 쌍둥이 롤 후프!)
  // 어두운 콕핏 리세스 바닥 & 센터 콘솔
  tk.addBox(root, W - 0.32, 0.08, 1.18, mats.interior, [0, 0.76, -0.14], [0, 0, 0], false);
  tk.addBox(root, 0.22, 0.16, 1.04, mats.darkTrim, [0, 0.82, -0.1], [0, 0, 0], false);
  // 대시보드 카울 & 스티어링 휠 (운전석 +X)
  tk.addBox(root, W - 0.3, 0.16, 0.36, mats.interior, [0, 0.82, 0.42], [0.08, 0, 0], false);
  tk.addMesh(
    root,
    new THREE.TorusGeometry(0.14, 0.02, 8, 20),
    mats.darkTrim,
    [0.34, 0.9, 0.18],
    [0.35, 0, 0],
    false,
  );
  // 2인승 버킷 시트 + 헤드레스트 + 시트 뒤 MX-5 시그니처 롤 후프 2개!
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.42, 0.34, 0.12, mats.interior, [side * 0.34, 0.92, -0.44], [-0.24, 0, 0]);
    tk.addBox(root, 0.2, 0.16, 0.09, mats.interior, [side * 0.34, 1.12, -0.5], [-0.14, 0, 0]);
    // 뒤쪽 은색/블랙 롤 바 후프 (오픈카 핵심 포인트!)
    const hoop = new THREE.TorusGeometry(0.155, 0.026, 10, 20, Math.PI);
    tk.addMesh(root, hoop, mats.darkTrim, [side * 0.34, 1.0, -0.66], [0, 0, 0]);
    const hoopInner = new THREE.TorusGeometry(0.128, 0.012, 8, 18, Math.PI);
    tk.addMesh(root, hoopInner, mats.chrome, [side * 0.34, 1.0, -0.648], [0, 0, 0], false);
  }
  // 접힌 소프트톱 커버(토노 덱)
  tk.addBox(root, W - 0.36, 0.1, 0.34, mats.darkTrim, [0, 0.85, -0.84], [0.06, 0, 0], false);

  // 3. 경사진 단독 오픈카 앞유리 + A필러 프레임 (DoubleSide 선팅 유리 -> 어느 각도에서도 완벽!)
  const wsMat = mats.glass.clone();
  wsMat.side = THREE.DoubleSide;
  const wsGeo = new THREE.PlaneGeometry(W - 0.38, 0.58);
  tk.addMesh(root, wsGeo, wsMat, [0, 0.98, 0.44], [-0.88, 0, 0], false);
  for (const side of [-1, 1]) {
    const aBot = new THREE.Vector3(side * (W * 0.5 - 0.14), 0.78, 0.66);
    const aTop = new THREE.Vector3(side * (W * 0.5 - 0.24), 1.16, 0.22);
    tk.addBeam(root, aBot, aTop, 0.048, 0.055, mats.windowTrim);
  }
  // 앞유리 상단 헤더 프레임 & 룸미러
  tk.addBox(root, W - 0.44, 0.044, 0.055, mats.windowTrim, [0, 1.165, 0.22]);
  tk.addBox(root, 0.16, 0.05, 0.03, mats.darkTrim, [0, 1.11, 0.22], [0, 0, 0], false);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.22, W, sillY, 'yspoke', mats);

  // 전면: 웃는 5각 마쓰다 그릴 + 날카로운 캣아이 LED 헤드램프
  const frontFaceZ = 1.98;
  tk.addBox(root, 0.96, 0.2, 0.05, mats.grilleMesh, [0, 0.36, frontFaceZ - 0.015]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.32, 0.085, 0.18, mats.headlightBucket, [side * 0.58, 0.58, 1.76], [0.2, side * 0.28, 0]);
    tk.addBox(root, 0.26, 0.036, 0.024, mats.headlight, [side * 0.58, 0.58, 1.86], [0, side * 0.28, 0], false);
  }
  tk.addLicensePlate(root, frontFaceZ + 0.015, 0.36, true, mats, 0.38, 0.09);

  // 후면: MX-5 ND 아이코닉 원형 + 수평 블레이드 레드 테일램프 + 우측 듀얼 배기구
  const rearFaceZ = -1.96;
  for (const side of [-1, 1]) {
    const rRing = new THREE.TorusGeometry(0.068, 0.018, 8, 20);
    tk.addMesh(root, rRing, mats.taillight, [side * 0.58, 0.72, rearFaceZ + 0.01], [0, side * -0.16, 0], false);
    tk.addBox(root, 0.2, 0.036, 0.024, mats.taillight, [side * 0.44, 0.72, rearFaceZ + 0.002], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.32, 0.16, 0.06, mats.darkTrim, [0, 0.28, rearFaceZ + 0.02]);
  tk.addExhaustTips(root, [-0.52, -0.4], rearFaceZ - 0.01, 0.25, 0.034, mats);
  tk.addLicensePlate(root, rearFaceZ - 0.008, 0.5, false, mats, 0.38, 0.095);

  tk.addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.76,
      midZ: -0.52,
      bottomY: 0.22,
      topY: 0.77,
      handleY: 0.69,
      halfW: W * 0.5,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.62, 0.85, W * 0.5 - 0.04, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.54, 1.94],
      frontTiltX: -0.42,
      rearPos: [0, 0.72, rearFaceZ - 0.006],
      radius: 0.06,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 40. 토요타 랜드크루저 250 (Toyota Land Cruiser 250)
//     — 각진 박스형 헤리티지 오프로더 + 원형 레트로 헤드램프 + 사각 휠아치 + 화이트 투톤 루프
// ============================================================================
function buildLandCruiser250(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.98;
  const wheelR = 0.43;
  const frontWZ = 1.46;
  const rearWZ = -1.4;
  const sillY = 0.28;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.44,
      frontZ: 2.45,
      sillY,
      rearBumperY: 0.38,
      frontChinY: 0.36,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.062,
      trapezoidArches: true,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.026,
      bevelThickness: 0.036,
      bevelSegments: 3,
      widthSteps: 4,
      noseTaper: 0.02,
      tailTaper: 0.015,
      noseRoundness: 0.03,
      tailRoundness: 0.02,
      sideBarrel: 0.012,
      hoodCrown: 0.016,
      upperProfile: [
        [2.45, 0.42],
        [2.44, 1.12],
        [2.34, 1.24],
        [1.2, 1.25],
        [-2.38, 1.26],
        [-2.44, 1.2],
        [-2.44, 0.42],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.22,
      baseFrontY: 1.24,
      roofProfile: [
        [0.72, 1.88],
        [-0.5, 1.9],
        [-2.18, 1.88],
      ],
      baseRearZ: -2.38,
      baseRearY: 1.25,
      beltFrontW: W - 0.14,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.34,
      roofRearW: W - 0.34,
      roofThickness: 0.058,
      roofCrownY: 0.02,
      glassCurveZ: 0.038,
      smooth: false,
      roofMat: mats.whiteTrim,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: 0.06,
      bPillarWidth: 0.09,
      cPillarBaseZ: -1.1,
      cPillarWidth: 0.18,
      dPillarZ: -2.32,
      dPillarWidth: 0.14,
      hasRearSeats: true,
    },
    mats,
  );

  for (const side of [-1, 1]) {
    tk.addBox(root, 0.048, 0.05, 2.52, mats.darkTrim, [side * 0.68, 1.93, -0.72]);
    tk.addBox(root, 0.04, 0.14, 1.88, mats.darkTrim, [side * (W * 0.5 + 0.012), sillY + 0.06, 0.03], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.28, W, sillY, 'offroad', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.062,
    trapezoidCladding: true,
  });

  // 전면: 랜드크루저 250 핵심 시그니처 — 각진 블랙 사각 그릴 + 동그란 헤리티지 원형 LED 헤드램프!
  const frontFaceZ = 2.478;
  tk.addBox(root, 1.72, 0.32, 0.055, mats.darkTrim, [0, 1.0, frontFaceZ - 0.008]);
  tk.addBox(root, 1.06, 0.24, 0.048, mats.grilleMesh, [0, 1.0, frontFaceZ + 0.004], [0, 0, 0], false);
  tk.addBox(root, 1.04, 0.04, 0.03, mats.alloy, [0, 1.0, frontFaceZ + 0.024], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    const housing = new THREE.CylinderGeometry(0.13, 0.135, 0.04, 22);
    housing.rotateX(Math.PI / 2);
    tk.addMesh(root, housing, mats.headlightBucket, [side * 0.69, 1.0, frontFaceZ + 0.006], [0, 0, 0], false);
    const ring = new THREE.TorusGeometry(0.112, 0.016, 10, 24);
    tk.addMesh(root, ring, mats.headlight, [side * 0.69, 1.0, frontFaceZ + 0.028], [0, 0, 0], false);
    const core = new THREE.SphereGeometry(0.056, 12, 10);
    core.scale(1, 1, 0.4);
    tk.addMesh(root, core, mats.headlight, [side * 0.69, 1.0, frontFaceZ + 0.026], [0, 0, 0], false);
    // 바깥 세로 앰버 코너등
    tk.addBox(root, 0.04, 0.22, 0.026, mats.amberLight, [side * 0.87, 1.0, frontFaceZ + 0.018], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.08, 0.28, 0.1, mats.darkTrim, [0, 0.54, frontFaceZ + 0.012]);
  tk.addBox(root, 1.18, 0.14, 0.06, mats.alloy, [0, 0.42, frontFaceZ + 0.044]);
  tk.addLicensePlate(root, frontFaceZ + 0.072, 0.56, true, mats, 0.44, 0.1);

  // 후면: 각진 세로형 입체 레드 테일램프 + 와이드 블랙 트림
  const rearFaceZ = -2.468;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.18, 0.46, 0.055, mats.taillightHousing, [side * 0.84, 0.96, rearFaceZ + 0.008]);
    tk.addBox(root, 0.11, 0.17, 0.026, mats.taillight, [side * 0.84, 1.06, rearFaceZ - 0.022], [0, 0, 0], false);
    tk.addBox(root, 0.11, 0.17, 0.026, mats.taillight, [side * 0.84, 0.85, rearFaceZ - 0.022], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.1, 0.2, 0.08, mats.darkTrim, [0, 0.44, rearFaceZ - 0.005]);
  tk.addLicensePlate(root, rearFaceZ - 0.018, 0.78, false, mats, 0.44, 0.105);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.02,
      midZ: 0.06,
      rearZ: -1.0,
      bottomY: 0.36,
      topY: 1.24,
      handleY: 1.08,
      halfW: W * 0.5,
      handleMat: mats.darkTrim,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.98, 1.32, W * 0.5 - 0.02, mats.darkTrim, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 1.0, frontFaceZ + 0.042],
      rearPos: [0, 1.06, rearFaceZ - 0.014],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 41. 맥라렌 720S (McLaren 720S)
//     — 눈구멍 모양 깊은 헤드램프 에어덕트 + 물방울 캐노피 + 위로 열리는 다이헤드럴 도어 라인!
// ============================================================================
function buildMcLaren720S(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.93;
  const wheelR = 0.34;
  const frontWZ = 1.34;
  const rearWZ = -1.33;
  const sillY = 0.12;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.25,
      frontZ: 2.27,
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.14,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.046,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.044,
      bevelThickness: 0.062,
      bevelSegments: 6,
      widthSteps: 10,
      noseTaper: 0.14,
      tailTaper: 0.08,
      noseRoundness: 0.18,
      tailRoundness: 0.1,
      sideBarrel: 0.036,
      hoodCrown: 0.026,
      rearHaunch: 0.048,
      upperProfile: [
        [2.27, 0.24],
        [2.16, 0.52],
        [1.64, 0.72],
        [1.06, 0.78],
        [-0.36, 0.84],
        [-1.48, 0.89],
        [-2.2, 0.86],
        [-2.25, 0.72],
        [-2.25, 0.32],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 물방울형 360도 글라스 캐노피 그린하우스
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.2,
      baseFrontY: 0.77,
      roofProfile: [
        [0.36, 1.18],
        [-0.14, 1.2],
        [-0.64, 1.15],
      ],
      baseRearZ: -1.9,
      baseRearY: 0.88,
      beltFrontW: W - 0.3,
      beltRearW: W - 0.42,
      roofFrontW: W - 0.66,
      roofRearW: W - 0.74,
      roofThickness: 0.042,
      roofCrownY: 0.03,
      glassCurveZ: 0.1,
      smooth: true,
      roofMat: mats.accent,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.windowTrim,
      bPillarZ: -0.32,
      bPillarWidth: 0.055,
      cPillarBaseZ: -1.76,
      cPillarWidth: 0.12,
      sunroofInset: true,
      hasRearSeats: false,
    },
    mats,
  );

  // 720S 핵심 시그니처 1: 전면 깊은 '눈구멍(Eye-Socket)' 헤드램프 캐비티 + 떠 있는 LED 블레이드!
  for (const side of [-1, 1]) {
    // 깊게 파인 검은 삼각/물방울 눈구멍 캐비티
    const eyeSocket = new THREE.SphereGeometry(0.19, 16, 12);
    eyeSocket.scale(1.15, 0.72, 1.45);
    tk.addMesh(root, eyeSocket, mats.headlightBucket, [side * 0.62, 0.56, 1.98], [0.22, side * 0.28, 0], false);
    // 눈구멍을 가로지르는 초슬림 발광 LED 블레이드!
    tk.addBox(
      root,
      0.34,
      0.024,
      0.03,
      mats.headlight,
      [side * 0.62, 0.57, 2.13],
      [0, side * 0.3, side * -0.18],
      false,
    );
    // 720S 시그니처 2: 도어 안쪽 더블 스킨 공력 채널 & 위로 열리는 다이헤드럴(버터플라이) 도어 라인!
    tk.addBox(root, 0.06, 0.36, 0.72, mats.darkTrim, [side * (W * 0.5 - 0.02), 0.54, -0.32], [0, side * 0.08, 0]);
    const d1 = new THREE.Vector3(side * (W * 0.5 + 0.01), 0.24, 0.78);
    const d2 = new THREE.Vector3(side * (W * 0.5 - 0.16), 0.86, 0.88);
    const d3 = new THREE.Vector3(side * (W * 0.5 - 0.34), 1.18, 0.34);
    tk.addBeam(root, d1, d2, 0.016, 0.016, mats.panelLine, false);
    tk.addBeam(root, d2, d3, 0.016, 0.016, mats.panelLine, false);
  }
  tk.addBox(root, W - 0.2, 0.036, 0.14, mats.darkTrim, [0, 0.16, 2.24]);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.28, W, sillY, 'yspoke', mats);

  // 후면: 상단 중앙 듀얼 배기구 + 초슬림 곡선 레드 LED 블레이드 테일램프 + 풀와이드 메쉬 & 액티브 윙!
  const rearFaceZ = -2.265;
  tk.addBox(root, W - 0.22, 0.42, 0.05, mats.grilleMesh, [0, 0.6, rearFaceZ + 0.012]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.52, 0.022, 0.028, mats.taillight, [side * 0.62, 0.76, rearFaceZ - 0.016], [0, side * -0.1, side * 0.08], false);
    tk.addBox(root, 0.46, 0.018, 0.024, mats.taillight, [side * 0.6, 0.72, rearFaceZ - 0.014], [0, side * -0.1, side * -0.06], false);
  }
  // 720S 시그니처 상단 중앙 원형 듀얼 배기구!
  tk.addExhaustTips(root, [-0.22, 0.22], rearFaceZ - 0.02, 0.68, 0.05, mats);
  // 리어 액티브 에어브레이크 윙 & 하단 디퓨저
  tk.addBox(root, W - 0.36, 0.034, 0.22, mats.paint, [0, 0.91, -2.14], [0.1, 0, 0]);
  tk.addBox(root, W - 0.24, 0.18, 0.08, mats.darkTrim, [0, 0.24, rearFaceZ + 0.012]);

  tk.addWingMirrors(root, 0.84, 0.88, W * 0.5 - 0.05, mats.darkTrim, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.48, 2.2],
      frontTiltX: -0.62,
      rearPos: [0, 0.82, rearFaceZ - 0.014],
      radius: 0.064,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 42. 애스턴마틴 DB5 (Aston Martin DB5)
//     — 클래식 은색 GT 쿠페 + 중앙이 살짝 솟은 둥근 가로 크롬 그릴 + 유리 커버 원형 램프 + 클래식 테일핀!
// ============================================================================
function buildAstonDB5(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.7;
  const wheelR = 0.33;
  const frontWZ = 1.25;
  const rearWZ = -1.24;
  const sillY = 0.17;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.26,
      frontZ: 2.28,
      sillY,
      rearBumperY: 0.26,
      frontChinY: 0.22,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.052,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.048,
      bevelThickness: 0.068,
      bevelSegments: 6,
      widthSteps: 10,
      noseTaper: 0.11,
      tailTaper: 0.12,
      noseRoundness: 0.15,
      tailRoundness: 0.14,
      sideBarrel: 0.04,
      hoodCrown: 0.036,
      upperProfile: [
        [2.28, 0.34],
        [2.22, 0.68],
        [1.82, 0.84],
        [0.86, 0.9],
        [-1.08, 0.91],
        [-1.96, 0.88],
        [-2.24, 0.78],
        [-2.26, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 0.86,
      baseFrontY: 0.89,
      roofProfile: [
        [0.32, 1.29],
        [-0.28, 1.32],
        [-0.94, 1.26],
        [-1.44, 1.1],
      ],
      baseRearZ: -1.94,
      baseRearY: 0.88,
      beltFrontW: W - 0.2,
      beltRearW: W - 0.26,
      roofFrontW: W - 0.5,
      roofRearW: W - 0.54,
      roofThickness: 0.048,
      roofCrownY: 0.044,
      glassCurveZ: 0.095,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: -0.34,
      bPillarWidth: 0.05,
      cPillarBaseZ: -1.68,
      cPillarWidth: 0.16,
      hasRearSeats: true,
    },
    mats,
  );

  // 보닛 중앙 클래식 에어 스쿱 + 측면 프런트 펜더 크롬 벤트
  tk.addBox(root, 0.28, 0.04, 0.62, mats.paint, [0, 0.905, 1.46], [0.06, 0, 0], false);
  tk.addBox(root, 0.22, 0.025, 0.04, mats.grilleMesh, [0, 0.9, 1.77], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.034, 0.08, 0.28, mats.grilleMesh, [side * (W * 0.5 + 0.006), 0.74, 0.76], [0, 0, 0], false);
    tk.addBox(root, 0.042, 0.016, 0.32, mats.chrome, [side * (W * 0.5 + 0.012), 0.74, 0.76], [0, 0, 0], false);
    tk.addBox(root, 0.022, 0.024, 1.78, mats.chrome, [side * (W * 0.5 + 0.008), sillY + 0.06, 0], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.21, W, sillY, 'spoke10', mats);

  // 전면: 애스턴마틴 시그니처 — 중앙이 둥글게 솟은 굽은 크롬 가로 바 그릴!
  const frontFaceZ = 2.3;
  const makeAstonGrille = (w: number, h: number) => {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const s = new THREE.Shape();
    s.moveTo(-hw, -hh * 0.85);
    s.quadraticCurveTo(-hw * 0.96, hh * 0.45, -hw * 0.48, hh * 0.52);
    s.quadraticCurveTo(0, hh * 1.15, hw * 0.48, hh * 0.52);
    s.quadraticCurveTo(hw * 0.96, hh * 0.45, hw, -hh * 0.85);
    s.quadraticCurveTo(0, -hh * 1.05, -hw, -hh * 0.85);
    s.closePath();
    return s;
  };
  const agOuter = new THREE.ExtrudeGeometry(makeAstonGrille(0.92, 0.34), {
    depth: 0.045,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.01,
    bevelSegments: 2,
    curveSegments: 20,
  });
  agOuter.translate(0, 0, -0.022);
  tk.ensureOutwardWinding(agOuter);
  agOuter.computeVertexNormals();
  tk.addMesh(root, agOuter, mats.chrome, [0, 0.54, frontFaceZ], [0, 0, 0], false);

  const agInner = new THREE.ExtrudeGeometry(makeAstonGrille(0.84, 0.27), {
    depth: 0.048,
    bevelEnabled: false,
    curveSegments: 18,
  });
  agInner.translate(0, 0, -0.022);
  tk.ensureOutwardWinding(agInner);
  agInner.computeVertexNormals();
  tk.addMesh(root, agInner, mats.grilleMesh, [0, 0.54, frontFaceZ + 0.008], [0, 0, 0], false);

  for (let i = 0; i < 4; i++) {
    tk.addBox(root, 0.78 - i * 0.04, 0.012, 0.02, mats.chrome, [0, 0.46 + i * 0.052, frontFaceZ + 0.028], [0, 0, 0], false);
  }

  // 유리 커버 동그란 클래식 헤드램프 + 크롬 오버라이더 범퍼
  for (const side of [-1, 1]) {
    const lamp = new THREE.Group();
    lamp.position.set(side * 0.6, 0.72, 2.08);
    lamp.rotation.set(0.24, side * 0.2, 0);
    tk.addMesh(lamp, new THREE.TorusGeometry(0.11, 0.015, 10, 22), mats.chrome, [0, 0, 0.012], [0, 0, 0], false);
    const lens = new THREE.SphereGeometry(0.1, 14, 10);
    lens.scale(1, 1, 0.42);
    tk.addMesh(lamp, lens, mats.headlight, [0, 0, 0.01], [0, 0, 0], false);
    root.add(lamp);
    tk.addBox(root, 0.045, 0.16, 0.06, mats.chrome, [side * 0.44, 0.39, frontFaceZ + 0.04], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.16, 0.065, 0.07, mats.chrome, [0, 0.36, frontFaceZ + 0.025]);
  tk.addLicensePlate(root, frontFaceZ + 0.062, 0.34, true, mats, 0.38, 0.088);

  // 후면: DB5 클래식 수직 테일핀 + 3단 원형 테일램프 + 크롬 범퍼 + 듀얼 배기구
  const rearFaceZ = -2.28;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.09, 0.32, 0.065, mats.chrome, [side * 0.7, 0.74, rearFaceZ + 0.02]);
    const lenses: [number, THREE.Material][] = [
      [0.83, mats.taillight],
      [0.74, mats.amberLight],
      [0.65, mats.headlight],
    ];
    for (const [ly, lMat] of lenses) {
      const dot = new THREE.CylinderGeometry(0.032, 0.032, 0.024, 14);
      dot.rotateX(Math.PI / 2);
      tk.addMesh(root, dot, lMat, [side * 0.7, ly, rearFaceZ - 0.014], [0, 0, 0], false);
    }
  }
  tk.addBox(root, W - 0.18, 0.065, 0.07, mats.chrome, [0, 0.36, rearFaceZ - 0.012]);
  tk.addExhaustTips(root, [-0.46, 0.46], rearFaceZ - 0.016, 0.24, 0.034, mats);
  tk.addLicensePlate(root, rearFaceZ - 0.01, 0.56, false, mats, 0.38, 0.095);

  tk.addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.72,
      midZ: -0.44,
      bottomY: 0.26,
      topY: 0.89,
      handleY: 0.79,
      halfW: W * 0.5,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.72, 0.94, W * 0.5 - 0.03, mats.chrome, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.76, 2.24],
      frontTiltX: -0.58,
      rearPos: [0, 0.72, rearFaceZ - 0.008],
      radius: 0.068,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 43. 벤틀리 컨티넨탈 GT (Bentley Continental GT)
//     — 거대한 사각 크롬 매쉬 그릴 + 크기 다른 동그란 헤드램프 4개 + 타원형 테일램프!
// ============================================================================
function buildBentleyGT(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.96;
  const wheelR = 0.36;
  const frontWZ = 1.44;
  const rearWZ = -1.41;
  const sillY = 0.16;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.4,
      frontZ: 2.42,
      sillY,
      rearBumperY: 0.25,
      frontChinY: 0.2,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.044,
      bevelThickness: 0.062,
      bevelSegments: 6,
      widthSteps: 10,
      noseTaper: 0.08,
      tailTaper: 0.09,
      noseRoundness: 0.1,
      tailRoundness: 0.11,
      sideBarrel: 0.036,
      hoodCrown: 0.032,
      rearHaunch: 0.052,
      upperProfile: [
        [2.42, 0.32],
        [2.38, 0.78],
        [2.24, 0.91],
        [1.1, 0.98],
        [-1.34, 1.0],
        [-2.32, 0.92],
        [-2.4, 0.78],
        [-2.4, 0.34],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.12,
      baseFrontY: 0.97,
      roofProfile: [
        [0.42, 1.38],
        [-0.24, 1.4],
        [-1.02, 1.34],
      ],
      baseRearZ: -1.96,
      baseRearY: 0.96,
      beltFrontW: W - 0.2,
      beltRearW: W - 0.24,
      roofFrontW: W - 0.5,
      roofRearW: W - 0.54,
      roofThickness: 0.048,
      roofCrownY: 0.036,
      glassCurveZ: 0.085,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: -0.26,
      bPillarWidth: 0.055,
      cPillarBaseZ: -1.78,
      cPillarWidth: 0.24,
      hasRearSeats: true,
    },
    mats,
  );

  for (const side of [-1, 1]) {
    tk.addBox(root, 0.026, 0.032, 2.08, mats.chrome, [side * (W * 0.5 + 0.01), sillY + 0.06, 0], [0, 0, 0], false);
    tk.addBox(root, 0.03, 0.14, 0.14, mats.chrome, [side * (W * 0.5 + 0.01), 0.58, 0.96], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.27, W, sillY, 'spoke10', mats);

  // 전면: 벤틀리 핵심 시그니처 — 거대한 크롬 매쉬 그릴 + 크리스탈 원형 헤드램프 4구 (안쪽 큰 2구 + 바깥 작은 2구)!
  const frontFaceZ = 2.45;
  tk.addBox(root, 1.0, 0.44, 0.06, mats.chrome, [0, 0.62, frontFaceZ]);
  tk.addBox(root, 0.92, 0.37, 0.055, mats.grilleMesh, [0, 0.62, frontFaceZ + 0.01], [0, 0, 0], false);
  for (let i = -4; i <= 4; i++) {
    tk.addBox(root, 0.014, 0.35, 0.018, mats.chrome, [i * 0.095, 0.62, frontFaceZ + 0.036], [0, 0, 0], false);
  }
  for (let r = -2; r <= 2; r++) {
    tk.addBox(root, 0.88, 0.014, 0.018, mats.chrome, [0, 0.62 + r * 0.07, frontFaceZ + 0.036], [0, 0, 0], false);
  }

  // 원형 헤드램프 4구 (좌2·우2)
  for (const side of [-1, 1]) {
    const lamps: [number, number, number][] = [
      [side * 0.63, 0.72, 0.105], // 안쪽 큰 원형
      [side * 0.83, 0.71, 0.072], // 바깥 작은 원형
    ];
    for (const [lx, ly, lr] of lamps) {
      const zOff = Math.abs(lx) > 0.72 ? frontFaceZ - 0.07 : frontFaceZ - 0.025;
      const bezel = new THREE.TorusGeometry(lr, 0.014, 10, 22);
      tk.addMesh(root, bezel, mats.chrome, [lx, ly, zOff], [0, side * 0.18, 0], false);
      const lens = new THREE.SphereGeometry(lr * 0.88, 14, 10);
      lens.scale(1, 1, 0.4);
      tk.addMesh(root, lens, mats.headlight, [lx, ly, zOff], [0, side * 0.18, 0], false);
    }
  }
  // 하단 전체 폭 크롬 매쉬 범퍼 그릴
  tk.addBox(root, W - 0.24, 0.16, 0.06, mats.grilleMesh, [0, 0.32, frontFaceZ - 0.01]);
  tk.addBox(root, W - 0.22, 0.024, 0.04, mats.chrome, [0, 0.4, frontFaceZ + 0.015], [0, 0, 0], false);
  tk.addLicensePlate(root, frontFaceZ + 0.04, 0.4, true, mats, 0.44, 0.095);

  // 후면: 벤틀리 상징 타원형 레드 링 테일램프 + 매칭 타원형 듀얼 크롬 배기구!
  const rearFaceZ = -2.425;
  for (const side of [-1, 1]) {
    const ovalRim = new THREE.TorusGeometry(0.088, 0.016, 10, 24);
    ovalRim.scale(2.1, 0.86, 1);
    tk.addMesh(root, ovalRim, mats.chrome, [side * 0.62, 0.76, rearFaceZ + 0.01], [0, side * -0.14, 0], false);
    const ovalGlow = new THREE.TorusGeometry(0.072, 0.016, 10, 24);
    ovalGlow.scale(2.05, 0.82, 1);
    tk.addMesh(root, ovalGlow, mats.taillight, [side * 0.62, 0.76, rearFaceZ - 0.008], [0, side * -0.14, 0], false);
  }
  tk.addBox(root, W - 0.24, 0.16, 0.06, mats.darkTrim, [0, 0.3, rearFaceZ + 0.015]);
  tk.addExhaustTips(root, [-0.6, 0.6], rearFaceZ - 0.012, 0.29, 0.052, mats, 2.0);
  tk.addLicensePlate(root, rearFaceZ - 0.012, 0.52, false, mats, 0.44, 0.1);

  tk.addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.92,
      midZ: -0.44,
      bottomY: 0.25,
      topY: 0.96,
      handleY: 0.85,
      halfW: W * 0.5,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.86, 1.03, W * 0.5 - 0.03, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.89, 2.34],
      frontTiltX: -0.78,
      rearPos: [0, 0.82, rearFaceZ - 0.01],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 44. 캐딜락 에스컬레이드 (Cadillac Escalade)
//     — 거대한 풀사이즈 럭셔리 SUV + 전면 긴 세로 LED 블레이드 + 지붕 끝까지 솟은 초장축 세로 테일램프!
// ============================================================================
function buildEscalade(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 2.06;
  const wheelR = 0.43;
  const frontWZ = 1.56;
  const rearWZ = -1.52;
  const sillY = 0.26;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.66,
      frontZ: 2.68,
      sillY,
      rearBumperY: 0.34,
      frontChinY: 0.3,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.058,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.03,
      bevelThickness: 0.042,
      bevelSegments: 4,
      widthSteps: 6,
      noseTaper: 0.025,
      tailTaper: 0.015,
      noseRoundness: 0.04,
      tailRoundness: 0.02,
      sideBarrel: 0.016,
      hoodCrown: 0.022,
      upperProfile: [
        [2.68, 0.38],
        [2.66, 1.14],
        [2.56, 1.26],
        [1.36, 1.28],
        [-2.58, 1.28],
        [-2.66, 1.22],
        [-2.66, 0.38],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.38,
      baseFrontY: 1.27,
      roofProfile: [
        [0.78, 1.93],
        [-0.54, 1.95],
        [-2.38, 1.93],
      ],
      baseRearZ: -2.6,
      baseRearY: 1.27,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.32,
      roofRearW: W - 0.32,
      roofThickness: 0.058,
      roofCrownY: 0.02,
      glassCurveZ: 0.045,
      smooth: true,
      trimMat: mats.chrome,
      aPillarMat: mats.paint,
      cPillarMat: mats.paint,
      bPillarZ: 0.14,
      bPillarWidth: 0.095,
      cPillarBaseZ: -1.12,
      cPillarWidth: 0.18,
      dPillarZ: -2.54,
      dPillarWidth: 0.16,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  for (const side of [-1, 1]) {
    tk.addBox(root, 0.046, 0.045, 2.94, mats.chrome, [side * 0.74, 1.97, -0.78]);
    tk.addBox(root, 0.15, 0.045, 2.24, mats.darkTrim, [side * (W * 0.5 + 0.04), sillY + 0.02, 0.02]);
    tk.addBox(root, 0.026, 0.042, 2.24, mats.chrome, [side * (W * 0.5 + 0.012), sillY + 0.08, 0.02], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.28, W, sillY, 'spoke10', mats);

  // 전면: 거대한 방패형 에스컬레이드 크롬 그릴 + 슬림 상단 헤드램프 + 긴 세로형 화이트 LED 블레이드!
  const frontFaceZ = 2.71;
  tk.addBox(root, 1.24, 0.62, 0.06, mats.chrome, [0, 0.88, frontFaceZ]);
  tk.addBox(root, 1.14, 0.54, 0.055, mats.grilleMesh, [0, 0.88, frontFaceZ + 0.01], [0, 0, 0], false);
  for (let i = 0; i < 6; i++) {
    tk.addBox(root, 1.08 - i * 0.03, 0.018, 0.02, mats.chrome, [0, 1.08 - i * 0.08, frontFaceZ + 0.036], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    // 상단 수평 LED 헤드램프
    tk.addBox(root, 0.34, 0.1, 0.05, mats.headlightBucket, [side * 0.8, 1.1, frontFaceZ - 0.008]);
    tk.addBox(root, 0.3, 0.042, 0.024, mats.headlight, [side * 0.8, 1.1, frontFaceZ + 0.02], [0, 0, 0], false);
    // 에스컬레이드 시그니처: 양볼을 길게 내려오는 세로 LED 라이트 블레이드!
    tk.addBox(root, 0.08, 0.54, 0.045, mats.darkTrim, [side * 0.86, 0.72, frontFaceZ - 0.005]);
    tk.addBox(root, 0.036, 0.48, 0.026, mats.headlight, [side * 0.86, 0.72, frontFaceZ + 0.022], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.14, 0.14, 0.06, mats.grilleMesh, [0, 0.38, frontFaceZ - 0.005]);
  tk.addBox(root, W - 0.12, 0.03, 0.04, mats.chrome, [0, 0.45, frontFaceZ + 0.018], [0, 0, 0], false);
  tk.addLicensePlate(root, frontFaceZ + 0.042, 0.44, true, mats, 0.46, 0.1);

  // 후면: 에스컬레이드 최대 상징 — 범퍼에서 지붕 끝까지 1.3m 넘게 치솟는 초장축 세로 레드 LED 테일램프!
  const rearFaceZ = -2.69;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.15, 1.32, 0.06, mats.taillightHousing, [side * 0.9, 1.2, rearFaceZ + 0.01]);
    tk.addBox(root, 0.065, 1.26, 0.028, mats.taillight, [side * 0.9, 1.2, rearFaceZ - 0.024], [0, 0, 0], false);
  }
  tk.addBox(root, 1.56, 0.045, 0.035, mats.chrome, [0, 1.24, rearFaceZ - 0.006], [0, 0, 0], false);
  tk.addBox(root, W - 0.14, 0.18, 0.07, mats.darkTrim, [0, 0.36, rearFaceZ + 0.012]);
  tk.addExhaustTips(root, [-0.72, 0.72], rearFaceZ - 0.014, 0.34, 0.052, mats, 2.0);
  tk.addLicensePlate(root, rearFaceZ - 0.018, 0.74, false, mats, 0.46, 0.105);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.14,
      midZ: 0.12,
      rearZ: -1.04,
      bottomY: 0.36,
      topY: 1.26,
      handleY: 1.11,
      halfW: W * 0.5,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 1.08, 1.34, W * 0.5 - 0.02, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.96, frontFaceZ + 0.044],
      rearPos: [0, 1.1, rearFaceZ - 0.016],
      radius: 0.082,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 45. 닷지 챌린저 (Dodge Challenger)
//     — 길고 낮은 레트로 머슬카 + 일자형 블랙 그릴 속 동그란 원형 램프 4개 + 레이스트랙 테일램프!
// ============================================================================
function buildChallenger(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.92;
  const wheelR = 0.36;
  const frontWZ = 1.5;
  const rearWZ = -1.46;
  const sillY = 0.16;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.49,
      frontZ: 2.5,
      sillY,
      rearBumperY: 0.25,
      frontChinY: 0.19,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.03,
      bevelThickness: 0.042,
      bevelSegments: 4,
      widthSteps: 6,
      noseTaper: 0.035,
      tailTaper: 0.03,
      noseRoundness: 0.04,
      tailRoundness: 0.03,
      sideBarrel: 0.022,
      hoodCrown: 0.02,
      rearHaunch: 0.025,
      upperProfile: [
        [2.5, 0.32],
        [2.46, 0.84],
        [2.38, 0.92],
        [0.98, 0.97],
        [-1.34, 0.99],
        [-2.42, 0.97],
        [-2.49, 0.88],
        [-2.49, 0.34],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.0,
      baseFrontY: 0.96,
      roofProfile: [
        [0.36, 1.4],
        [-0.36, 1.42],
        [-1.08, 1.38],
      ],
      baseRearZ: -1.96,
      baseRearY: 0.98,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.2,
      roofFrontW: W - 0.44,
      roofRearW: W - 0.48,
      roofThickness: 0.048,
      roofCrownY: 0.024,
      glassCurveZ: 0.055,
      smooth: true,
      bPillarZ: -0.26,
      bPillarWidth: 0.06,
      cPillarBaseZ: -1.78,
      cPillarWidth: 0.34, // 두꺼운 70년대 레트로 머슬카 C필러!
      hasRearSeats: true,
    },
    mats,
  );

  // 머슬카 듀얼 보닛 에어스쿱 + 리어 블랙 덕테일 립 스포일러
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.26, 0.052, 0.54, mats.paint, [side * 0.28, 0.965, 1.72], [0.04, 0, 0]);
    tk.addBox(root, 0.2, 0.036, 0.04, mats.grilleMesh, [side * 0.28, 0.965, 1.99], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.2, 0.065, 0.14, mats.darkTrim, [0, 1.005, -2.42], [-0.25, 0, 0]);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.28, W, sillY, 'amg5', mats);

  // 전면: 챌린저 최대 시그니처 — 가로로 쭉 뚫린 검은 레트로 그릴 속 동그란 원형 헤드램프 4구!
  const frontFaceZ = 2.525;
  tk.addBox(root, W - 0.12, 0.26, 0.06, mats.grilleMesh, [0, 0.72, frontFaceZ - 0.01]);
  tk.addBox(root, W - 0.08, 0.024, 0.04, mats.darkTrim, [0, 0.85, frontFaceZ + 0.012], [0, 0, 0], false);
  tk.addBox(root, W - 0.08, 0.024, 0.04, mats.darkTrim, [0, 0.59, frontFaceZ + 0.012], [0, 0, 0], false);
  // 동그란 발광 헤일로 헤드램프 4구 (좌2·우2)
  for (const side of [-1, 1]) {
    for (const [ox, mat] of [
      [0.74, mats.headlight],
      [0.5, mats.amberLight],
    ] as [number, THREE.Material][]) {
      const bucket = new THREE.CylinderGeometry(0.095, 0.095, 0.045, 22);
      bucket.rotateX(Math.PI / 2);
      tk.addMesh(root, bucket, mats.headlightBucket, [side * ox, 0.72, frontFaceZ], [0, 0, 0], false);
      const ring = new THREE.TorusGeometry(0.082, 0.015, 10, 24);
      tk.addMesh(root, ring, mat, [side * ox, 0.72, frontFaceZ + 0.022], [0, 0, 0], false);
      const bulb = new THREE.SphereGeometry(0.04, 12, 10);
      bulb.scale(1, 1, 0.4);
      tk.addMesh(root, bulb, mats.headlight, [side * ox, 0.72, frontFaceZ + 0.018], [0, 0, 0], false);
    }
  }
  tk.addBox(root, 1.56, 0.16, 0.06, mats.grilleMesh, [0, 0.34, frontFaceZ - 0.005]);
  tk.addBox(root, W - 0.08, 0.045, 0.11, mats.darkTrim, [0, 0.21, frontFaceZ + 0.015]);
  tk.addLicensePlate(root, frontFaceZ + 0.032, 0.42, true, mats, 0.42, 0.095);

  // 후면: 풀와이드 블랙 패널 + 좌·우 직사각 '레이스트랙' 레드 링 테일램프 + 듀얼 머슬 배기구!
  const rearFaceZ = -2.515;
  tk.addBox(root, W - 0.12, 0.24, 0.05, mats.taillightHousing, [0, 0.78, rearFaceZ + 0.01]);
  for (const side of [-1, 1]) {
    // 사각 레이스트랙 테두리 발광 링
    tk.addBox(root, 0.62, 0.026, 0.026, mats.taillight, [side * 0.54, 0.85, rearFaceZ - 0.018], [0, 0, 0], false);
    tk.addBox(root, 0.62, 0.026, 0.026, mats.taillight, [side * 0.54, 0.71, rearFaceZ - 0.018], [0, 0, 0], false);
    tk.addBox(root, 0.026, 0.16, 0.026, mats.taillight, [side * 0.84, 0.78, rearFaceZ - 0.018], [0, 0, 0], false);
    tk.addBox(root, 0.026, 0.16, 0.026, mats.taillight, [side * 0.24, 0.78, rearFaceZ - 0.018], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.16, 0.2, 0.07, mats.darkTrim, [0, 0.32, rearFaceZ + 0.012]);
  tk.addExhaustTips(root, [-0.62, 0.62], rearFaceZ - 0.016, 0.3, 0.048, mats, 1.8);
  tk.addLicensePlate(root, rearFaceZ - 0.016, 0.48, false, mats, 0.42, 0.1);

  tk.addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.84,
      midZ: -0.44,
      bottomY: 0.25,
      topY: 0.96,
      handleY: 0.85,
      halfW: W * 0.5,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.8, 1.02, W * 0.5 - 0.03, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.72, frontFaceZ + 0.032],
      rearPos: [0, 0.78, rearFaceZ - 0.018],
      radius: 0.068,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 46. 리비안 R1T (Rivian R1T)
//     — 전기 어드벤처 픽업트럭 + 전면을 가로지르는 라이트바 & 세로 타원형(스타디움) 헤드램프 2구!
// ============================================================================
function buildRivianR1T(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 2.0;
  const wheelR = 0.42;
  const frontWZ = 1.72;
  const rearWZ = -1.68;
  const sillY = 0.28;

  // 개방형 적재함이 있는 전기 픽업 하부 차체
  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.72,
      frontZ: 2.74,
      sillY,
      rearBumperY: 0.36,
      frontChinY: 0.34,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.058,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.036,
      bevelThickness: 0.05,
      bevelSegments: 4,
      widthSteps: 6,
      noseTaper: 0.03,
      tailTaper: 0.015,
      noseRoundness: 0.055,
      tailRoundness: 0.025,
      sideBarrel: 0.018,
      hoodCrown: 0.018,
      upperProfile: [
        [2.74, 0.44],
        [2.72, 1.12],
        [2.62, 1.24],
        [1.36, 1.25],
        [-1.08, 1.25],
        [-1.14, 0.96],
        [-2.66, 0.96],
        [-2.72, 0.94],
        [-2.72, 0.42],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 개방형 전기 픽업 적재함 + 리비안 기어터널 도어 라인!
  const bedLen = 1.64;
  const bedCenterZ = -1.9;
  const bedWallH = 0.34;
  const bedWallY = 1.12;
  tk.addBox(root, W - 0.18, 0.035, bedLen - 0.06, mats.darkTrim, [0, 0.98, bedCenterZ], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.12, bedWallH, bedLen, mats.paint, [side * (W * 0.5 - 0.06), bedWallY, bedCenterZ]);
    tk.addBox(root, 0.13, 0.032, bedLen + 0.02, mats.darkTrim, [side * (W * 0.5 - 0.06), bedWallY + bedWallH * 0.5 + 0.014, bedCenterZ], [0, 0, 0], false);
    // 리비안 시그니처: 뒷문과 후륜 사이 기어터널 도어 사각 라인
    tk.addBox(root, 0.016, 0.52, 0.28, mats.panelLine, [side * (W * 0.5 + 0.014), 0.72, -1.06], [0, 0, 0], false);
    tk.addBox(root, 0.036, 0.13, 2.38, mats.darkTrim, [side * (W * 0.5 + 0.01), sillY + 0.06, 0.02], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.02, bedWallH + 0.02, 0.1, mats.paint, [0, bedWallY, -2.69]);
  tk.addBox(root, W - 0.14, bedWallH, 0.08, mats.darkTrim, [0, bedWallY, -1.1], [0, 0, 0], false);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.38,
      baseFrontY: 1.24,
      roofProfile: [
        [0.82, 1.84],
        [-0.08, 1.86],
        [-0.98, 1.84],
      ],
      baseRearZ: -1.08,
      baseRearY: 1.24,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.34,
      roofRearW: W - 0.34,
      roofThickness: 0.054,
      roofCrownY: 0.022,
      glassCurveZ: 0.06,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: 0.1,
      bPillarWidth: 0.09,
      cPillarBaseZ: -1.02,
      cPillarWidth: 0.18,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.28, W, sillY, 'ev9geo', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.058,
  });

  // 전면: 리비안 최대 시그니처 — 풀와이드 화이트 라이트바 + 세로 타원형(스타디움) 헤드램프 2구!
  const frontFaceZ = 2.775;
  // 전체 폭 수평 블랙 비저 + 발광 화이트 라이트바
  tk.addBox(root, W - 0.08, 0.085, 0.045, mats.darkTrim, [0, 0.98, frontFaceZ - 0.008]);
  tk.addBox(root, W - 0.12, 0.036, 0.026, mats.headlight, [0, 0.98, frontFaceZ + 0.018], [0, 0, 0], false);
  // 좌·우 세로 타원형(스타디움 캡슐) 헤드램프 2구!
  for (const side of [-1, 1]) {
    const ovalGeo = new THREE.CapsuleGeometry(0.088, 0.14, 10, 20);
    ovalGeo.scale(1, 1, 0.32);
    tk.addMesh(root, ovalGeo, mats.headlightBucket, [side * 0.62, 0.98, frontFaceZ + 0.006], [0, 0, 0], false);
    // 밝게 빛나는 세로 타원형 LED 링
    const ringGeo = new THREE.TorusGeometry(0.082, 0.016, 10, 24);
    ringGeo.scale(0.88, 1.55, 1);
    tk.addMesh(root, ringGeo, mats.headlight, [side * 0.62, 0.98, frontFaceZ + 0.028], [0, 0, 0], false);
    // 내부 듀얼 프로젝터
    tk.addMesh(root, new THREE.SphereGeometry(0.036, 10, 8), mats.headlight, [side * 0.62, 1.03, frontFaceZ + 0.024], [0, 0, 0], false);
    tk.addMesh(root, new THREE.SphereGeometry(0.036, 10, 8), mats.headlight, [side * 0.62, 0.93, frontFaceZ + 0.024], [0, 0, 0], false);
  }
  // 견인 고리 & 블랙 어드벤처 프런트 범퍼
  tk.addBox(root, W - 0.06, 0.24, 0.1, mats.darkTrim, [0, 0.5, frontFaceZ + 0.01]);
  tk.addBox(root, 1.24, 0.12, 0.06, mats.alloy, [0, 0.4, frontFaceZ + 0.04]);
  tk.addLicensePlate(root, frontFaceZ + 0.068, 0.52, true, mats, 0.42, 0.1);

  // 후면: 테일게이트를 가로지르는 깔끔한 풀와이드 레드 LED 라이트바!
  const rearFaceZ = -2.742;
  tk.addBox(root, W - 0.1, 0.095, 0.045, mats.taillightHousing, [0, 1.04, rearFaceZ + 0.008]);
  tk.addBox(root, W - 0.14, 0.038, 0.026, mats.taillight, [0, 1.04, rearFaceZ - 0.018], [0, 0, 0], false);
  tk.addBox(root, W - 0.06, 0.22, 0.1, mats.darkTrim, [0, 0.46, rearFaceZ - 0.01]);
  tk.addLicensePlate(root, rearFaceZ - 0.064, 0.48, false, mats, 0.42, 0.105);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.18,
      midZ: 0.1,
      rearZ: -0.88,
      bottomY: 0.38,
      topY: 1.23,
      handleY: 1.08,
      halfW: W * 0.5,
      flushHandles: true,
    },
    mats,
  );
  tk.addWingMirrors(root, 1.1, 1.32, W * 0.5 - 0.02, mats.darkTrim, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 1.18, 2.66],
      frontTiltX: -0.78,
      rearPos: [0, 0.88, rearFaceZ - 0.014],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 47. 르노 5 E-Tech (Renault 5 E-Tech)
//     — 레트로 프렌치 전기 해치백 + 블랙 루프·빨간 루프라인 + 범퍼 사각 링 DRL + 보닛 충전 표시등!
// ============================================================================
function buildRenault5(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.77;
  const wheelR = 0.32;
  const frontWZ = 1.28;
  const rearWZ = -1.26;
  const sillY = 0.18;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -1.94,
      frontZ: 1.96,
      sillY,
      rearBumperY: 0.26,
      frontChinY: 0.22,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.036,
      bevelThickness: 0.05,
      bevelSegments: 4,
      widthSteps: 6,
      noseTaper: 0.06,
      tailTaper: 0.04,
      noseRoundness: 0.07,
      tailRoundness: 0.05,
      sideBarrel: 0.026,
      hoodCrown: 0.02,
      rearHaunch: 0.028,
      upperProfile: [
        [1.96, 0.3],
        [1.92, 0.72],
        [1.76, 0.88],
        [1.06, 0.96],
        [-1.36, 0.98],
        [-1.9, 0.92],
        [-1.94, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 블랙 플로팅 루프 + 각진 레트로 C필러 그린하우스
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.08,
      baseFrontY: 0.95,
      roofProfile: [
        [0.54, 1.46],
        [-0.24, 1.49],
        [-1.24, 1.45],
      ],
      baseRearZ: -1.78,
      baseRearY: 0.94,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.18,
      roofFrontW: W - 0.4,
      roofRearW: W - 0.42,
      roofThickness: 0.05,
      roofCrownY: 0.024,
      glassCurveZ: 0.065,
      smooth: true,
      roofMat: mats.accent,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: -0.04,
      bPillarWidth: 0.075,
      cPillarBaseZ: -1.56,
      cPillarWidth: 0.24,
      hasRearSeats: true,
    },
    mats,
  );

  // 르노 5 E-Tech 시그니처 1: 지붕 양쪽 선명한 레드 루프라인 스트립 + 보닛 위 사각 '5' 충전 표시등!
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    roughness: 0.25,
    metalness: 0.2,
  });
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.026, 0.024, 1.84, redAccentMat, [side * (W * 0.5 - 0.2), 1.455, -0.34], [0, 0, 0], false);
    tk.addBox(root, 0.032, 0.11, 1.66, mats.darkTrim, [side * (W * 0.5 + 0.01), sillY + 0.05, 0], [0, 0, 0], false);
  }
  // 보닛 위 '5' 충전 표시등 패널
  tk.addBox(root, 0.22, 0.024, 0.3, mats.darkTrim, [0.34, 0.945, 1.44], [0.1, 0, 0], false);
  tk.addBox(root, 0.12, 0.012, 0.18, mats.headlight, [0.34, 0.96, 1.44], [0.1, 0, 0], false);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.22, W, sillY, 'ev9geo', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.048,
  });

  // 전면: 르노 5 시그니처 — 각진 윙크 LED 헤드램프 + 범퍼 양쪽 사각 링 LED 주간등!
  const frontFaceZ = 1.99;
  tk.addBox(root, W - 0.22, 0.16, 0.045, mats.darkTrim, [0, 0.78, frontFaceZ - 0.024]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.3, 0.14, 0.05, mats.headlightBucket, [side * 0.62, 0.78, frontFaceZ - 0.016], [0, side * 0.16, 0]);
    tk.addBox(root, 0.24, 0.048, 0.024, mats.headlight, [side * 0.62, 0.78, frontFaceZ + 0.008], [0, side * 0.16, 0], false);
    // 범퍼 하단 아이코닉 사각 링 LED DRL!
    tk.addBox(root, 0.18, 0.14, 0.035, mats.darkTrim, [side * 0.62, 0.44, frontFaceZ - 0.004], [0, side * 0.12, 0], false);
    tk.addBox(root, 0.15, 0.022, 0.024, mats.headlight, [side * 0.62, 0.495, frontFaceZ + 0.014], [0, side * 0.12, 0], false);
    tk.addBox(root, 0.15, 0.022, 0.024, mats.headlight, [side * 0.62, 0.385, frontFaceZ + 0.014], [0, side * 0.12, 0], false);
    tk.addBox(root, 0.022, 0.12, 0.024, mats.headlight, [side * 0.69, 0.44, frontFaceZ + 0.014], [0, side * 0.12, 0], false);
    tk.addBox(root, 0.022, 0.12, 0.024, mats.headlight, [side * 0.55, 0.44, frontFaceZ + 0.014], [0, side * 0.12, 0], false);
  }
  tk.addBox(root, 0.96, 0.16, 0.05, mats.grilleMesh, [0, 0.36, frontFaceZ - 0.004]);
  tk.addLicensePlate(root, frontFaceZ + 0.026, 0.48, true, mats, 0.4, 0.095);

  // 후면: 수직 분할형 레드 LED 테일램프 + 블랙 가로 가니쉬 바
  const rearFaceZ = -1.97;
  tk.addBox(root, 1.18, 0.08, 0.04, mats.darkTrim, [0, 0.88, rearFaceZ + 0.008]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.16, 0.44, 0.05, mats.taillightHousing, [side * 0.72, 0.88, rearFaceZ + 0.008]);
    for (let s = 0; s < 3; s++) {
      tk.addBox(root, 0.09, 0.095, 0.026, mats.taillight, [side * 0.72, 1.01 - s * 0.13, rearFaceZ - 0.018], [0, 0, 0], false);
    }
  }
  tk.addBox(root, W - 0.2, 0.18, 0.06, mats.darkTrim, [0, 0.34, rearFaceZ + 0.01]);
  tk.addLicensePlate(root, rearFaceZ - 0.018, 0.58, false, mats, 0.4, 0.095);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.88,
      midZ: -0.04,
      rearZ: -0.96,
      bottomY: 0.28,
      topY: 0.95,
      handleY: 0.84,
      halfW: W * 0.5,
      hiddenRearHandle: true,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.86, 1.03, W * 0.5 - 0.03, mats.accent, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.78, frontFaceZ + 0.008],
      rearPos: [0, 0.88, rearFaceZ - 0.016],
      radius: 0.064,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 48. LEVC TX 런던 택시 (London Black Cab)
//     — 키 크고 클래식한 검은 런던 블랙캡 + 원형 램프 + 크롬 세로 그릴 + 지붕 발광 주황색 'TAXI' 등!
// ============================================================================
function buildLEVCTaxi(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.92;
  const wheelR = 0.36;
  const frontWZ = 1.5;
  const rearWZ = -1.46;
  const sillY = 0.21;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.4,
      frontZ: 2.42,
      sillY,
      rearBumperY: 0.28,
      frontChinY: 0.26,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.052,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.044,
      bevelThickness: 0.06,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.065,
      tailTaper: 0.04,
      noseRoundness: 0.09,
      tailRoundness: 0.06,
      sideBarrel: 0.032,
      hoodCrown: 0.03,
      upperProfile: [
        [2.42, 0.36],
        [2.38, 0.88],
        [2.24, 1.04],
        [1.18, 1.12],
        [-2.28, 1.12],
        [-2.4, 1.02],
        [-2.4, 0.38],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 키 크고 둥근 아치형 런던 블랙캡 그린하우스 (높이 1.88m!)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.22,
      baseFrontY: 1.11,
      roofProfile: [
        [0.74, 1.84],
        [-0.36, 1.88],
        [-1.94, 1.84],
      ],
      baseRearZ: -2.32,
      baseRearY: 1.11,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.38,
      roofRearW: W - 0.38,
      roofThickness: 0.06,
      roofCrownY: 0.045,
      glassCurveZ: 0.065,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: 0.06,
      bPillarWidth: 0.09,
      cPillarBaseZ: -1.16,
      cPillarWidth: 0.16,
      dPillarZ: -2.22,
      dPillarWidth: 0.2,
      hasRearSeats: true,
    },
    mats,
  );

  // 런던 택시 최대 시그니처: 앞유리 위 지붕 선단의 발광 주황색 'TAXI' 사인 박스!
  const taxiTex = getTaxiSignTexture();
  const taxiGlowMat = new THREE.MeshStandardMaterial({
    map: taxiTex,
    emissive: new THREE.Color('#f59e0b'),
    emissiveMap: taxiTex,
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.05,
  });
  tk.addBox(root, 0.44, 0.15, 0.16, mats.darkTrim, [0, 1.945, 0.84], [-0.14, 0, 0]);
  tk.addMesh(
    root,
    new THREE.PlaneGeometry(0.38, 0.12),
    taxiGlowMat,
    [0, 1.945, 0.922],
    [-0.14, 0, 0],
    false,
  );

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.24, W, sillY, 'spoke10', mats);

  // 코치 도어 스타일 크롬 맞대기 손잡이 (런던 TX 택시 특징!)
  const halfW = W * 0.5;
  for (const side of [-1, 1]) {
    const xl = side * (halfW + 0.015);
    tk.addBox(root, 0.014, 0.8, 0.012, mats.panelLine, [xl, 0.7, 1.0], [0, 0, 0], false);
    tk.addBox(root, 0.014, 0.8, 0.012, mats.panelLine, [xl, 0.7, 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.014, 0.78, 0.012, mats.panelLine, [xl, 0.72, -1.12], [0, 0, 0], false);
    tk.addBox(root, 0.034, 0.034, 0.145, mats.chrome, [side * (halfW + 0.026), 0.98, 0.18], [0, 0, 0], false);
    tk.addBox(root, 0.034, 0.034, 0.145, mats.chrome, [side * (halfW + 0.026), 0.98, -0.14], [0, 0, 0], false);
  }

  // 전면: 클래식 수직 크롬 그릴 + 둥근 원형 헤드램프 2구!
  const frontFaceZ = 2.45;
  tk.addBox(root, 0.78, 0.46, 0.055, mats.chrome, [0, 0.74, frontFaceZ]);
  tk.addBox(root, 0.7, 0.39, 0.05, mats.grilleMesh, [0, 0.74, frontFaceZ + 0.008], [0, 0, 0], false);
  for (let i = -3; i <= 3; i++) {
    tk.addBox(root, 0.016, 0.37, 0.02, mats.chrome, [i * 0.092, 0.74, frontFaceZ + 0.032], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    const lamp = new THREE.Group();
    lamp.position.set(side * 0.66, 0.8, frontFaceZ - 0.045);
    lamp.rotation.y = side * 0.18;
    tk.addMesh(lamp, new THREE.TorusGeometry(0.125, 0.016, 10, 24), mats.chrome, [0, 0, 0.01], [0, 0, 0], false);
    tk.addMesh(lamp, new THREE.TorusGeometry(0.102, 0.014, 8, 22), mats.headlight, [0, 0, 0.016], [0, 0, 0], false);
    const lens = new THREE.SphereGeometry(0.068, 12, 10);
    lens.scale(1, 1, 0.4);
    tk.addMesh(lamp, lens, mats.headlight, [0, 0, 0.016], [0, 0, 0], false);
    root.add(lamp);
    tk.addBox(root, 0.12, 0.04, 0.022, mats.amberLight, [side * 0.66, 0.58, frontFaceZ - 0.01], [0, side * 0.16, 0], false);
  }
  tk.addBox(root, W - 0.24, 0.14, 0.06, mats.grilleMesh, [0, 0.38, frontFaceZ - 0.005]);
  tk.addLicensePlate(root, frontFaceZ + 0.038, 0.42, true, mats, 0.42, 0.095);

  // 후면: 수직 크롬 베젤 레드 테일램프 + 런던 번호판
  const rearFaceZ = -2.43;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.18, 0.36, 0.048, mats.taillightHousing, [side * 0.78, 0.88, rearFaceZ + 0.008]);
    tk.addBox(root, 0.11, 0.3, 0.024, mats.taillight, [side * 0.78, 0.88, rearFaceZ - 0.018], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.18, 0.16, 0.06, mats.darkTrim, [0, 0.36, rearFaceZ + 0.01]);
  tk.addLicensePlate(root, rearFaceZ - 0.016, 0.66, false, mats, 0.42, 0.1);

  tk.addWingMirrors(root, 0.98, 1.18, halfW - 0.02, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.98, frontFaceZ + 0.02],
      frontTiltX: -0.35,
      rearPos: [0, 0.84, rearFaceZ - 0.014],
      radius: 0.066,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 49. 폭스바겐 골프 GTI (Volkswagen Golf GTI)
//     — 교과서적 5도어 해치백 + 두꺼운 C필러 + 전면 그릴을 가로지르는 선명한 빨간 GTI 줄!
// ============================================================================
function buildGolfGTI(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.79;
  const wheelR = 0.33;
  const frontWZ = 1.33;
  const rearWZ = -1.29;
  const sillY = 0.17;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.12,
      frontZ: 2.14,
      sillY,
      rearBumperY: 0.25,
      frontChinY: 0.2,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.04,
      bevelThickness: 0.056,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.065,
      tailTaper: 0.045,
      noseRoundness: 0.08,
      tailRoundness: 0.06,
      sideBarrel: 0.028,
      hoodCrown: 0.024,
      upperProfile: [
        [2.14, 0.3],
        [2.1, 0.68],
        [1.92, 0.84],
        [1.1, 0.94],
        [-1.56, 0.98],
        [-2.08, 0.92],
        [-2.12, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 정석 5도어 골프 해치백 그린하우스 (상징적인 두꺼운 부메랑 C필러!)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.12,
      baseFrontY: 0.93,
      roofProfile: [
        [0.54, 1.43],
        [-0.28, 1.46],
        [-1.44, 1.43],
      ],
      baseRearZ: -2.02,
      baseRearY: 0.94,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.18,
      roofFrontW: W - 0.38,
      roofRearW: W - 0.4,
      roofThickness: 0.05,
      roofCrownY: 0.026,
      glassCurveZ: 0.068,
      smooth: true,
      bPillarZ: -0.02,
      bPillarWidth: 0.075,
      cPillarBaseZ: -1.74,
      cPillarWidth: 0.32, // 골프 특유의 두툼한 C필러!
      hasRearSeats: true,
    },
    mats,
  );
  // 리어 루프 스포일러
  tk.addBox(root, W - 0.36, 0.055, 0.22, mats.paint, [0, 1.43, -1.62], [0.08, 0, 0]);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.23, W, sillY, 'amg5', mats);

  // 전면: 골프 GTI 최대 시그니처 — 그릴과 헤드램프를 관통하는 선명한 빨간 GTI 줄 + 5구 X자 안개등!
  const frontFaceZ = 2.175;
  const gtiRedMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: new THREE.Color('#7f1d1d'),
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.2,
  });
  tk.addBox(root, W - 0.18, 0.12, 0.045, mats.darkTrim, [0, 0.74, frontFaceZ - 0.015]);
  // 빨간 GTI 가로 스트라이프!
  tk.addBox(root, W - 0.2, 0.026, 0.026, gtiRedMat, [0, 0.755, frontFaceZ + 0.01], [0, 0, 0], false);
  // 그 아래 슬림 화이트 LED 라이트바
  tk.addBox(root, W - 0.22, 0.018, 0.024, mats.headlight, [0, 0.725, frontFaceZ + 0.01], [0, 0, 0], false);

  for (const side of [-1, 1]) {
    tk.addBox(root, 0.34, 0.1, 0.05, mats.headlightBucket, [side * 0.64, 0.73, frontFaceZ - 0.012], [0, side * 0.16, 0]);
    tk.addBox(root, 0.24, 0.045, 0.024, mats.headlight, [side * 0.64, 0.72, frontFaceZ + 0.014], [0, side * 0.16, 0], false);
    // GTI Mk8 아이코닉 5도트 X패턴 LED 안개등 (하단 허니콤 그릴 양쪽)
    const fogOffsets = [
      [0, 0],
      [-0.045, 0.036],
      [0.045, 0.036],
      [-0.045, -0.036],
      [0.045, -0.036],
    ];
    for (const [fx, fy] of fogOffsets) {
      tk.addBox(
        root,
        0.026,
        0.024,
        0.02,
        mats.headlight,
        [side * 0.64 + fx, 0.38 + fy, frontFaceZ + 0.016],
        [0, 0, 0],
        false,
      );
    }
  }
  tk.addBox(root, 1.56, 0.24, 0.055, mats.grilleMesh, [0, 0.38, frontFaceZ - 0.008]);
  tk.addLicensePlate(root, frontFaceZ + 0.026, 0.54, true, mats, 0.44, 0.095);

  // 후면: 날렵한 수평 LED 테일램프 + 양쪽 원형 듀얼 크롬 배기구!
  const rearFaceZ = -2.152;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.44, 0.12, 0.045, mats.taillightHousing, [side * 0.62, 0.88, rearFaceZ + 0.008], [0, side * -0.1, 0]);
    tk.addBox(root, 0.38, 0.045, 0.024, mats.taillight, [side * 0.62, 0.89, rearFaceZ - 0.016], [0, side * -0.1, 0], false);
    tk.addBox(root, 0.22, 0.025, 0.022, mats.taillight, [side * 0.68, 0.84, rearFaceZ - 0.014], [0, side * -0.1, 0], false);
  }
  tk.addBox(root, W - 0.2, 0.18, 0.06, mats.darkTrim, [0, 0.32, rearFaceZ + 0.01]);
  tk.addExhaustTips(root, [-0.56, 0.56], rearFaceZ - 0.014, 0.29, 0.044, mats);
  tk.addLicensePlate(root, rearFaceZ - 0.016, 0.54, false, mats, 0.44, 0.1);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.94,
      midZ: -0.02,
      rearZ: -1.04,
      bottomY: 0.26,
      topY: 0.93,
      handleY: 0.83,
      halfW: W * 0.5,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.9, 1.0, W * 0.5 - 0.03, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.74, frontFaceZ + 0.024],
      rearPos: [0, 0.86, rearFaceZ - 0.014],
      radius: 0.07,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 50. 현대 스타리아 (Hyundai Staria)
//     — 우주선 같은 유선형 미니밴 + 가로로 긴 일자형 전면 램프 + 극단적으로 낮은 창문선(파노라마 윈도우)!
// ============================================================================
function buildStaria(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.99;
  const wheelR = 0.38;
  const frontWZ = 1.64;
  const rearWZ = -1.62;
  const sillY = 0.2;

  // 스타리아 핵심 비례: 벨트라인이 y=0.88로 극단적으로 낮아 거대한 파노라마 측면 창문을 만들어 냄!
  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.6,
      frontZ: 2.62,
      sillY,
      rearBumperY: 0.28,
      frontChinY: 0.24,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.052,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.044,
      bevelThickness: 0.06,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.06,
      tailTaper: 0.02,
      noseRoundness: 0.095,
      tailRoundness: 0.035,
      sideBarrel: 0.026,
      hoodCrown: 0.024,
      upperProfile: [
        [2.62, 0.34],
        [2.58, 0.78],
        [2.44, 0.94],
        [2.02, 0.96],
        [1.56, 0.89],
        [-2.5, 0.89],
        [-2.6, 0.86],
        [-2.6, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 우주선 같은 원-커브(One-Curve) 대형 파노라마 그린하우스 (창문 높이가 무려 1.05m!)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 2.38,
      baseFrontY: 0.93,
      roofProfile: [
        [1.42, 1.9],
        [0.18, 1.98],
        [-1.36, 1.97],
        [-2.42, 1.92],
      ],
      baseRearZ: -2.56,
      baseRearY: 0.88,
      beltFrontW: W - 0.12,
      beltRearW: W - 0.14,
      roofFrontW: W - 0.34,
      roofRearW: W - 0.32,
      roofThickness: 0.058,
      roofCrownY: 0.032,
      glassCurveZ: 0.08,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.windowTrim,
      bPillarZ: 0.42,
      bPillarWidth: 0.08,
      cPillarBaseZ: -0.96,
      cPillarWidth: 0.1,
      dPillarZ: -2.5,
      dPillarWidth: 0.14,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  // 양쪽 슬라이딩 도어 + 낮은 벨트라인 아래 가이드 레일 & 맞대기 손잡이
  const halfW = W * 0.5;
  for (const side of [-1, 1]) {
    const xl = side * (halfW + 0.015);
    tk.addBox(root, 0.014, 0.62, 0.012, mats.panelLine, [xl, 0.58, 1.46], [0, 0, 0], false);
    tk.addBox(root, 0.016, 0.62, 0.016, mats.panelLine, [xl, 0.58, 0.36], [0, 0, 0], false);
    tk.addBox(root, 0.016, 0.6, 0.016, mats.panelLine, [xl, 0.59, -0.98], [0, 0, 0], false);
    tk.addBox(root, 0.032, 0.034, 0.145, mats.chrome, [side * (halfW + 0.026), 0.78, 0.54], [0, 0, 0], false);
    tk.addBox(root, 0.032, 0.034, 0.145, mats.chrome, [side * (halfW + 0.026), 0.78, 0.18], [0, 0, 0], false);
    // 슬라이딩 도어 가이드 레일
    tk.addBox(root, 0.022, 0.034, 1.36, mats.darkTrim, [side * (halfW + 0.012), 0.85, -1.72], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.25, W, sillY, 'ev9geo', mats);

  // 전면: 스타리아 시그니처 — 우주선처럼 가로로 길게 뻗은 일자형 LED 주간등 + 낮고 넓은 초대형 그릴 & 큐브 헤드램프!
  const frontFaceZ = 2.65;
  // 가로 풀와이드 일자형 화이트 LED 라이트바
  tk.addBox(root, W - 0.14, 0.05, 0.04, mats.darkTrim, [0, 0.88, frontFaceZ - 0.04], [0, 0, 0], false);
  tk.addBox(root, W - 0.16, 0.028, 0.026, mats.headlight, [0, 0.88, frontFaceZ - 0.015], [0, 0, 0], false);
  // 하단 초대형 사각 메쉬 그릴 (양쪽 끝에 아이스큐브 LED 헤드램프 매립)
  tk.addBox(root, W - 0.18, 0.44, 0.055, mats.grilleMesh, [0, 0.56, frontFaceZ - 0.008]);
  for (let i = 0; i < 4; i++) {
    tk.addBox(root, W - 0.58, 0.014, 0.018, mats.chrome, [0, 0.7 - i * 0.092, frontFaceZ + 0.022], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.22, 0.34, 0.05, mats.headlightBucket, [side * 0.78, 0.57, frontFaceZ - 0.004], [0, side * 0.08, 0]);
    for (let r = 0; r < 3; r++) {
      tk.addBox(root, 0.14, 0.065, 0.024, mats.headlight, [side * 0.78, 0.67 - r * 0.1, frontFaceZ + 0.022], [0, side * 0.08, 0], false);
    }
  }
  tk.addLicensePlate(root, frontFaceZ + 0.032, 0.44, true, mats, 0.46, 0.1);

  // 후면: 거대한 뒷유리 양옆을 길게 장식하는 스타리아 세로형 파라메트릭 픽셀 LED 테일램프!
  const rearFaceZ = -2.63;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.14, 0.94, 0.05, mats.taillightHousing, [side * 0.88, 1.32, rearFaceZ + 0.01]);
    for (let p = 0; p < 8; p++) {
      tk.addBox(
        root,
        0.072,
        0.068,
        0.024,
        mats.taillight,
        [side * 0.88, 1.72 - p * 0.112, rearFaceZ - 0.018],
        [0, 0, 0],
        false,
      );
    }
  }
  tk.addBox(root, W - 0.14, 0.16, 0.06, mats.darkTrim, [0, 0.34, rearFaceZ + 0.012]);
  tk.addLicensePlate(root, rearFaceZ - 0.018, 0.58, false, mats, 0.46, 0.105);

  tk.addWingMirrors(root, 1.48, 0.96, halfW - 0.02, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.74, frontFaceZ + 0.028],
      rearPos: [0, 0.8, rearFaceZ - 0.014],
      radius: 0.074,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 파이널 13대 라우터 (총 50대 완성!)
// ============================================================================
export function buildFinalCar(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
): boolean {
  switch (car.bodyType) {
    case 'civic_typer':
      buildCivicTypeR(root, car, mats, maxAniso, tk);
      return true;
    case 'mazda_mx5':
      buildMazdaMX5(root, car, mats, maxAniso, tk);
      return true;
    case 'landcruiser_250':
      buildLandCruiser250(root, car, mats, maxAniso, tk);
      return true;
    case 'mclaren_720s':
      buildMcLaren720S(root, car, mats, maxAniso, tk);
      return true;
    case 'aston_db5':
      buildAstonDB5(root, car, mats, maxAniso, tk);
      return true;
    case 'bentley_gt':
      buildBentleyGT(root, car, mats, maxAniso, tk);
      return true;
    case 'cadillac_escalade':
      buildEscalade(root, car, mats, maxAniso, tk);
      return true;
    case 'dodge_challenger':
      buildChallenger(root, car, mats, maxAniso, tk);
      return true;
    case 'rivian_r1t':
      buildRivianR1T(root, car, mats, maxAniso, tk);
      return true;
    case 'renault_5':
      buildRenault5(root, car, mats, maxAniso, tk);
      return true;
    case 'levc_tx':
      buildLEVCTaxi(root, car, mats, maxAniso, tk);
      return true;
    case 'vw_golf_gti':
      buildGolfGTI(root, car, mats, maxAniso, tk);
      return true;
    case 'hyundai_staria':
      buildStaria(root, car, mats, maxAniso, tk);
      return true;
    default:
      return false;
  }
}
