import * as THREE from 'three';
import type { CarSpec } from '../data/carsData';
import type { CarMaterialSet } from './carMaterials';
import type { CarBuilderToolkit } from './carToolkitTypes';

// ============================================================================
// 제네시스 공통 방패 모양 크레스트 그릴 (5각 실드 Extrude) 헬퍼
// ============================================================================
function addGenesisCrestGrille(
  root: THREE.Group,
  width: number,
  height: number,
  centerY: number,
  frontZ: number,
  mats: CarMaterialSet,
  tk: CarBuilderToolkit,
) {
  const makeShieldShape = (w: number, h: number) => {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const s = new THREE.Shape();
    s.moveTo(-hw * 0.96, hh * 0.94);
    s.quadraticCurveTo(0, hh * 1.06, hw * 0.96, hh * 0.94);
    s.lineTo(hw * 0.84, -hh * 0.16);
    s.quadraticCurveTo(hw * 0.5, -hh * 0.72, 0, -hh);
    s.quadraticCurveTo(-hw * 0.5, -hh * 0.72, -hw * 0.84, -hh * 0.16);
    s.closePath();
    return s;
  };

  // 외곽 크롬 실드 테두리
  const outerGeo = new THREE.ExtrudeGeometry(makeShieldShape(width, height), {
    depth: 0.04,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.012,
    bevelThickness: 0.012,
  });
  outerGeo.translate(0, 0, -0.02);
  tk.ensureOutwardWinding(outerGeo);
  outerGeo.computeVertexNormals();
  tk.addMesh(root, outerGeo, mats.chrome, [0, centerY, frontZ], [0, 0, 0], false);

  // 내부 다크 크롬 G-매트릭스 코어
  const innerGeo = new THREE.ExtrudeGeometry(
    makeShieldShape(width - 0.075, height - 0.075),
    {
      depth: 0.044,
      bevelEnabled: false,
    },
  );
  innerGeo.translate(0, 0, -0.02);
  tk.ensureOutwardWinding(innerGeo);
  innerGeo.computeVertexNormals();
  tk.addMesh(root, innerGeo, mats.grilleMesh, [0, centerY, frontZ + 0.008], [0, 0, 0], false);

  // 크롬 다이아몬드 G-매트릭스 격자 하이라이트
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    const y = centerY + height * (0.28 - t * 0.52);
    const rowSpan = width * (0.72 - t * 0.34);
    tk.addBox(root, rowSpan, 0.012, 0.016, mats.chrome, [0, y, frontZ + 0.028], [0, 0, 0], false);
  }
  const cols = 7;
  for (let c = 0; c < cols; c++) {
    const x = ((c / (cols - 1)) - 0.5) * (width * 0.66);
    const colH = height * (0.76 - Math.abs(x) / (width * 0.6) * 0.32);
    tk.addBox(
      root,
      0.012,
      colH,
      0.014,
      mats.chrome,
      [x, centerY + 0.03, frontZ + 0.026],
      [0, 0, 0.24],
      false,
    );
    tk.addBox(
      root,
      0.012,
      colH,
      0.014,
      mats.chrome,
      [x, centerY + 0.03, frontZ + 0.026],
      [0, 0, -0.24],
      false,
    );
  }
}

// ============================================================================
// 16. 현대 그랜저 7세대 (Grandeur GN7)
//     — 앞뒤 가로로 긴 심리스 호라이즌 일자 램프 + 대형 파라메트릭 그릴 + C필러 오페라 글라스
// ============================================================================
function buildGrandeurGN7(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.88;
  const wheelR = 0.35;
  const frontWZ = 1.48;
  const rearWZ = -1.42;
  const sillY = 0.17;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.48,
      frontZ: 2.5,
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.2,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.042,
      bevelThickness: 0.058,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.055,
      tailTaper: 0.055,
      noseRoundness: 0.065,
      tailRoundness: 0.06,
      sideBarrel: 0.028,
      hoodCrown: 0.024,
      upperProfile: [
        [2.5, 0.36],
        [2.48, 0.78],
        [2.4, 0.89],
        [1.56, 0.96],
        [1.14, 0.98],
        [-1.72, 0.99],
        [-2.42, 0.96],
        [-2.48, 0.88],
        [-2.48, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.18,
      baseFrontY: 0.97,
      roofProfile: [
        [0.52, 1.43],
        [-0.14, 1.46],
        [-0.96, 1.43],
        [-1.34, 1.38],
      ],
      baseRearZ: -1.98,
      baseRearY: 0.98,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.2,
      roofFrontW: W - 0.42,
      roofRearW: W - 0.46,
      roofThickness: 0.05,
      roofCrownY: 0.032,
      glassCurveZ: 0.075,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: 0.02,
      bPillarWidth: 0.08,
      cPillarBaseZ: -1.16,
      cPillarWidth: 0.14,
      dPillarZ: -1.94,
      dPillarWidth: 0.12,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.24, W, sillY, 'spoke10', mats);

  // 측면 크롬 로커 몰딩 & 유려한 수평 캐릭터 라인
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.022, 0.026, 2.1, mats.chrome, [side * (W * 0.5 + 0.008), sillY + 0.05, 0.03], [0, 0, 0], false);
  }

  // 전면: 7세대 그랜저 시그니처 '심리스 호라이즌' 풀와이드 일자 LED 라이트바
  const frontFaceZ = 2.538;
  tk.addBox(root, W - 0.14, 0.042, 0.04, mats.darkTrim, [0, 0.845, frontFaceZ - 0.006], [0, 0, 0], false);
  tk.addBox(root, W - 0.16, 0.026, 0.024, mats.headlight, [0, 0.845, frontFaceZ + 0.012], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(
      root,
      0.04,
      0.026,
      0.14,
      mats.headlight,
      [side * (W * 0.5 - 0.07), 0.845, frontFaceZ - 0.05],
      [0, side * -0.18, 0],
      false,
    );
  }

  // 대형 파라메트릭 쥬얼 패턴 전면 그릴 + 양쪽 매립형 사각 헤드램프
  tk.addBox(root, 1.56, 0.36, 0.055, mats.grilleMesh, [0, 0.54, frontFaceZ - 0.004]);
  for (let i = 0; i < 4; i++) {
    tk.addBox(root, 1.46 - i * 0.05, 0.013, 0.018, mats.chrome, [0, 0.65 - i * 0.072, frontFaceZ + 0.024], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.19, 0.24, 0.05, mats.headlightBucket, [side * 0.72, 0.57, frontFaceZ], [0, side * 0.1, 0], false);
    tk.addBox(root, 0.12, 0.075, 0.02, mats.headlight, [side * 0.72, 0.62, frontFaceZ + 0.022], [0, side * 0.1, 0], false);
    tk.addBox(root, 0.12, 0.065, 0.02, mats.headlight, [side * 0.72, 0.52, frontFaceZ + 0.022], [0, side * 0.1, 0], false);
  }
  tk.addBox(root, W - 0.22, 0.034, 0.05, mats.chrome, [0, 0.29, frontFaceZ + 0.005], [0, 0, 0], false);
  tk.addLicensePlate(root, frontFaceZ + 0.032, 0.44, true, mats, 0.46, 0.1);

  // 후면: 풀와이드 '심리스 호라이즌' 수평 일자 레드 LED 테일램프
  const rearFaceZ = -2.518;
  tk.addBox(root, W - 0.12, 0.052, 0.04, mats.taillightHousing, [0, 0.905, rearFaceZ + 0.006], [0, 0, 0], false);
  tk.addBox(root, W - 0.14, 0.026, 0.024, mats.taillight, [0, 0.905, rearFaceZ - 0.012], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(
      root,
      0.04,
      0.026,
      0.16,
      mats.taillight,
      [side * (W * 0.5 - 0.065), 0.905, rearFaceZ + 0.06],
      [0, side * 0.14, 0],
      false,
    );
    // 하단 리플렉터 & 방향지시등 슬림 바
    tk.addBox(root, 0.34, 0.024, 0.02, mats.taillight, [side * 0.64, 0.48, rearFaceZ - 0.008], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.2, 0.16, 0.06, mats.darkTrim, [0, 0.32, rearFaceZ + 0.01]);
  tk.addBox(root, W - 0.26, 0.024, 0.03, mats.chrome, [0, 0.38, rearFaceZ - 0.016], [0, 0, 0], false);
  tk.addLicensePlate(root, rearFaceZ - 0.015, 0.62, false, mats, 0.46, 0.105);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.04,
      midZ: 0.0,
      rearZ: -1.04,
      bottomY: 0.25,
      topY: 0.97,
      handleY: 0.85,
      halfW: W * 0.5,
      flushHandles: true,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.94, 1.04, W * 0.5 - 0.03, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.915, 2.41],
      frontTiltX: -0.78,
      rearPos: [0, 0.805, rearFaceZ - 0.014],
      radius: 0.066,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 17. 현대 캐스퍼 (Casper)
//     — 작고 동글동글한 경형 SUV + 전면 그릴 속 커다란 원형 헤드램프 + 숨겨진 뒷문 손잡이
// ============================================================================
function buildCasper(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.6;
  const wheelR = 0.31;
  const frontWZ = 1.18;
  const rearWZ = -1.18;
  const sillY = 0.2;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -1.76,
      frontZ: 1.78,
      sillY,
      rearBumperY: 0.27,
      frontChinY: 0.26,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.055,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.048,
      bevelThickness: 0.066,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.05,
      tailTaper: 0.04,
      noseRoundness: 0.08,
      tailRoundness: 0.06,
      sideBarrel: 0.042,
      hoodCrown: 0.025,
      upperProfile: [
        [1.78, 0.34],
        [1.76, 0.74],
        [1.64, 0.95],
        [1.04, 1.0],
        [-1.38, 1.02],
        [-1.72, 0.96],
        [-1.76, 0.38],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.06,
      baseFrontY: 0.99,
      roofProfile: [
        [0.64, 1.52],
        [0.02, 1.56],
        [-0.72, 1.55],
        [-1.36, 1.51],
      ],
      baseRearZ: -1.64,
      baseRearY: 1.0,
      beltFrontW: W - 0.14,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.32,
      roofRearW: W - 0.34,
      roofThickness: 0.054,
      roofCrownY: 0.036,
      glassCurveZ: 0.065,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: 0.02,
      bPillarWidth: 0.075,
      cPillarBaseZ: -1.24,
      cPillarWidth: 0.24,
      hasRearSeats: true,
    },
    mats,
  );

  // 루프랙 & 휠하우스 블랙 SUV 클래딩
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.042, 0.048, 1.62, mats.darkTrim, [side * 0.54, 1.59, -0.34]);
    tk.addBox(root, 0.03, 0.12, 1.48, mats.darkTrim, [side * (W * 0.5 + 0.01), sillY + 0.05, 0], [0, 0, 0], false);
    // C필러에 숨겨진 뒷문 세로 손잡이
    tk.addBox(root, 0.032, 0.14, 0.06, mats.darkTrim, [side * (W * 0.5 - 0.095), 1.15, -0.92], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.21, W, sillY, 'ev9geo', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.055,
  });

  // 전면: 상단 슬림 눈썹 DRL + 파라메트릭 그릴 + 아이코닉 대형 원형 헤드램프 2구!
  const frontFaceZ = 1.825;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.28, 0.032, 0.028, mats.headlight, [side * 0.52, 0.875, frontFaceZ - 0.02], [0, side * 0.16, 0], false);
  }
  tk.addBox(root, 1.34, 0.34, 0.055, mats.grilleMesh, [0, 0.62, frontFaceZ - 0.008]);
  for (let i = 0; i < 3; i++) {
    tk.addBox(root, 0.58, 0.016, 0.02, mats.alloy, [0, 0.7 - i * 0.075, frontFaceZ + 0.022], [0, 0, 0], false);
  }
  // 커다란 동그란 원형 헤드램프 (화이트 LED 링 + 중앙 프로젝터)
  for (const side of [-1, 1]) {
    const lamp = new THREE.Group();
    lamp.position.set(side * 0.48, 0.62, frontFaceZ + 0.02);
    lamp.rotation.y = side * 0.1;

    const housing = new THREE.CylinderGeometry(0.135, 0.145, 0.045, 24);
    housing.rotateX(Math.PI / 2);
    tk.addMesh(lamp, housing, mats.headlightBucket, [0, 0, -0.01], [0, 0, 0], false);

    const bezel = new THREE.TorusGeometry(0.128, 0.015, 10, 24);
    tk.addMesh(lamp, bezel, mats.chrome, [0, 0, 0.012], [0, 0, 0], false);

    const ledRing = new THREE.TorusGeometry(0.104, 0.016, 10, 24);
    tk.addMesh(lamp, ledRing, mats.headlight, [0, 0, 0.018], [0, 0, 0], false);

    const core = new THREE.SphereGeometry(0.052, 14, 10);
    core.scale(1, 1, 0.45);
    tk.addMesh(lamp, core, mats.headlight, [0, 0, 0.018], [0, 0, 0], false);

    root.add(lamp);
  }
  // 실버 스키드 플레이트 & 전면 번호판
  tk.addBox(root, 1.24, 0.14, 0.07, mats.alloy, [0, 0.34, frontFaceZ + 0.002]);
  tk.addLicensePlate(root, frontFaceZ + 0.036, 0.36, true, mats, 0.4, 0.095);

  // 후면: 상단 파라메트릭 픽셀 테일램프 바 + 하단 동그란 리플렉터/방향지시등
  const rearFaceZ = -1.808;
  tk.addBox(root, W - 0.18, 0.18, 0.045, mats.taillightHousing, [0, 0.88, rearFaceZ + 0.005], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      tk.addBox(
        root,
        0.075,
        0.075,
        0.022,
        mats.taillight,
        [side * (0.42 + k * 0.105), 0.88, rearFaceZ - 0.018],
        [0, 0, Math.PI / 4],
        false,
      );
    }
    // 하단 범퍼 동그란 램프 (캐스퍼 후면 포인트)
    const roundRear = new THREE.CylinderGeometry(0.078, 0.078, 0.032, 20);
    roundRear.rotateX(Math.PI / 2);
    tk.addMesh(root, roundRear, mats.darkTrim, [side * 0.52, 0.48, rearFaceZ - 0.004], [0, 0, 0], false);
    const redRing = new THREE.TorusGeometry(0.058, 0.012, 8, 18);
    tk.addMesh(root, redRing, mats.taillight, [side * 0.52, 0.48, rearFaceZ - 0.022], [0, 0, 0], false);
  }
  tk.addBox(root, 1.24, 0.14, 0.07, mats.alloy, [0, 0.33, rearFaceZ - 0.002]);
  tk.addLicensePlate(root, rearFaceZ - 0.02, 0.62, false, mats, 0.4, 0.095);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.84,
      midZ: 0.02,
      rearZ: -0.82,
      bottomY: 0.3,
      topY: 0.99,
      handleY: 0.86,
      halfW: W * 0.5,
      hiddenRearHandle: true,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.86, 1.07, W * 0.5 - 0.02, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.875, frontFaceZ + 0.006],
      frontTiltX: -0.25,
      rearPos: [0, 0.88, rearFaceZ - 0.024],
      radius: 0.062,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 18. 현대 포터 II (Porter II)
//     — 앞이 평평한 캡오버(Cab-over) 1톤 트럭 + 개방형 사각 적재함 + 보호대(롤바)
// ============================================================================
function buildPorter2(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const cabW = 1.74;
  const bedW = 1.78;
  const frontWZ = 1.56;
  const rearWZ = -1.08;
  const frontWheelR = 0.34;
  const rearWheelR = 0.3;
  const sillY = 0.28;

  // 1. 앞이 평평한 캡오버 운전석 하부 차체 (z = 0.74 ~ 2.50, 전륜 아치 포함)
  const cabLowerShape = new THREE.Shape();
  const fArchR = frontWheelR + 0.06;
  const dy = frontWheelR - sillY;
  const dx = Math.sqrt(Math.max(0.01, fArchR * fArchR - dy * dy));
  const a = Math.atan2(dy, dx);

  cabLowerShape.moveTo(0.74, sillY + 0.06);
  cabLowerShape.lineTo(frontWZ - dx, sillY);
  cabLowerShape.absarc(frontWZ, frontWheelR, fArchR, Math.PI + a, -a, true);
  cabLowerShape.lineTo(2.44, sillY + 0.04);
  cabLowerShape.lineTo(2.5, 0.42);
  cabLowerShape.lineTo(2.5, 1.12);
  cabLowerShape.lineTo(2.42, 1.22);
  cabLowerShape.lineTo(0.74, 1.22);
  cabLowerShape.closePath();

  const cabBevelT = 0.048;
  const cabDepth = cabW - cabBevelT * 2;
  const rawCabGeo = new THREE.ExtrudeGeometry(cabLowerShape, {
    depth: cabDepth,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 6,
    bevelSize: 0.032,
    bevelThickness: cabBevelT,
    curveSegments: 22,
  });
  rawCabGeo.translate(0, 0, -cabDepth / 2);
  rawCabGeo.rotateY(-Math.PI / 2);

  // 캡오버 전면 코너 부드러운 라운딩
  const cPos = rawCabGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    let z = cPos.getZ(i);
    const nx = Math.min(1, Math.abs(x) / (cabW * 0.5));
    if (z > 2.24) {
      const t = (z - 2.24) / 0.3;
      z -= nx * nx * t * 0.075;
    }
    cPos.setXYZ(i, x, y, z);
  }
  const cabLowerGeo = tk.finalizeBodyGeometry(rawCabGeo, true);
  tk.addMesh(root, cabLowerGeo, mats.paint);

  // 2. 캡오버 운전석 그린하우스 (가파른 앞유리 + 높은 사각 지붕)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 2.46,
      baseFrontY: 1.2,
      roofProfile: [
        [2.08, 1.94],
        [1.45, 1.96],
        [0.78, 1.94],
      ],
      baseRearZ: 0.74,
      baseRearY: 1.21,
      beltFrontW: cabW - 0.1,
      beltRearW: cabW - 0.1,
      roofFrontW: cabW - 0.24,
      roofRearW: cabW - 0.22,
      roofThickness: 0.056,
      roofCrownY: 0.03,
      glassCurveZ: 0.055,
      smooth: true,
      cPillarBaseZ: 0.78,
      cPillarWidth: 0.16,
      hasRearSeats: false,
    },
    mats,
  );

  // 캡오버 2도어 라인 & 상용차 세로 도어 핸들 & 승하차 발판
  for (const side of [-1, 1]) {
    const xLine = side * (cabW * 0.5 + 0.012);
    tk.addBox(root, 0.014, 0.84, 0.012, mats.panelLine, [xLine, 0.8, 2.26], [0, 0, 0], false);
    tk.addBox(root, 0.014, 0.84, 0.012, mats.panelLine, [xLine, 0.8, 1.06], [0, 0, 0], false);
    tk.addBox(root, 0.036, 0.12, 0.042, mats.darkTrim, [side * (cabW * 0.5 + 0.025), 0.94, 1.18], [0, 0, 0], false);
    // 트럭용 세로 대형 사이드 미러 브래킷 + 미러
    tk.addBox(root, 0.14, 0.024, 0.024, mats.darkTrim, [side * (cabW * 0.5 + 0.07), 1.48, 2.22], [0, 0, 0], false);
    tk.addBox(root, 0.14, 0.024, 0.024, mats.darkTrim, [side * (cabW * 0.5 + 0.07), 1.24, 2.22], [0, 0, 0], false);
    tk.addBox(root, 0.05, 0.27, 0.13, mats.darkTrim, [side * (cabW * 0.5 + 0.15), 1.36, 2.22]);
    tk.addBox(root, 0.012, 0.24, 0.11, mats.chrome, [side * (cabW * 0.5 + 0.15), 1.36, 2.155], [0, 0, 0], false);
  }

  // 3. 블랙 강철 사다리 프레임 섀시 + 연료탱크/공구함 + 후면 언더런 범퍼
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.1, 0.14, 3.3, mats.darkTrim, [side * 0.42, 0.58, -0.78]);
  }
  tk.addBox(root, 1.1, 0.1, 0.82, mats.darkTrim, [0, 0.52, 0.22], [0, 0, 0], false);
  // 측면 공구함(+X) & 연료탱크(-X)
  tk.addBox(root, 0.36, 0.28, 0.62, mats.darkTrim, [0.58, 0.52, -0.18]);
  tk.addBox(root, 0.34, 0.26, 0.72, mats.darkAlloy, [-0.58, 0.52, -0.18]);
  // 하부 스페어타이어 & 후면 안전바
  const spare = tk.createDetailedWheel(0.28, 0.18, 'offroad', mats);
  spare.rotation.z = Math.PI / 2;
  spare.position.set(0, 0.44, -1.96);
  root.add(spare);
  tk.addBox(root, bedW - 0.14, 0.085, 0.07, mats.darkTrim, [0, 0.42, -2.48]);

  // 4. 개방형 사각 적재함 (Cargo Bed: z = -2.52 ~ +0.62)
  const bedLen = 3.14;
  const bedCenterZ = -0.95;
  const bedFloorY = 0.76;
  const wallH = 0.42;
  const wallY = bedFloorY + wallH * 0.5 + 0.04;

  // 적재함 바닥 프레임 & 철판 데크
  tk.addBox(root, bedW, 0.09, bedLen, mats.darkTrim, [0, bedFloorY, bedCenterZ]);
  tk.addBox(root, bedW - 0.08, 0.025, bedLen - 0.08, mats.darkAlloy, [0, bedFloorY + 0.052, bedCenterZ], [0, 0, 0], false);
  // 바닥 세로 골(리브)
  for (let gx = -0.68; gx <= 0.68; gx += 0.22) {
    tk.addBox(root, 0.04, 0.018, bedLen - 0.12, mats.panelLine, [gx, bedFloorY + 0.068, bedCenterZ], [0, 0, 0], false);
  }

  // 좌·우 개폐식 적재함 측판 (포터 블루 도장 + 수평 리브 + 힌지)
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.055, wallH, bedLen, mats.paint, [side * (bedW * 0.5 - 0.028), wallY, bedCenterZ]);
    for (const ry of [wallY - 0.09, wallY + 0.09]) {
      tk.addBox(root, 0.07, 0.03, bedLen - 0.06, mats.paint, [side * (bedW * 0.5 - 0.022), ry, bedCenterZ], [0, 0, 0], false);
    }
    // 하단 힌지 & 로프 고리
    for (const hz of [0.36, -0.32, -1.0, -1.68, -2.32]) {
      tk.addBox(root, 0.045, 0.05, 0.045, mats.chrome, [side * (bedW * 0.5 + 0.01), bedFloorY + 0.03, hz], [0, 0, 0], false);
    }
    // 후륜 머드가드
    tk.addBox(root, 0.3, 0.26, 0.022, mats.darkTrim, [side * 0.68, 0.36, rearWZ - 0.36], [0, 0, 0], false);
  }

  // 적재함 후면 테일게이트 & 잠금 래치
  tk.addBox(root, bedW, wallH, 0.055, mats.paint, [0, wallY, -2.51]);
  for (const ry of [wallY - 0.09, wallY + 0.09]) {
    tk.addBox(root, bedW - 0.08, 0.03, 0.07, mats.paint, [0, ry, -2.515], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.045, 0.14, 0.045, mats.chrome, [side * (bedW * 0.5 - 0.04), wallY + 0.06, -2.535], [0, 0, 0], false);
  }

  // 적재함 전면 벽 & 스틸 헤드에이크 랙 (운전석 뒤 보호대)
  tk.addBox(root, bedW, wallH + 0.04, 0.06, mats.paint, [0, wallY + 0.02, 0.62]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.055, 0.78, 0.055, mats.paint, [side * (bedW * 0.5 - 0.06), 1.56, 0.62]);
  }
  tk.addBox(root, bedW - 0.06, 0.055, 0.065, mats.paint, [0, 1.93, 0.62]);
  for (const barY of [1.4, 1.58, 1.76]) {
    tk.addBox(root, bedW - 0.14, 0.03, 0.035, mats.darkTrim, [0, barY, 0.62], [0, 0, 0], false);
  }

  // 5. 전륜(일반 15인치) & 후륜(상용 소구경 고하중 타이어)
  const frontTrack = cabW * 0.5 - 0.13;
  const rearTrack = bedW * 0.5 - 0.17;
  // 전륜 휠하우스 라이너
  const wellMat = mats.panelLine.clone();
  wellMat.side = THREE.DoubleSide;
  const linerGeo = new THREE.CylinderGeometry(fArchR * 0.98, fArchR * 0.98, cabW - 0.08, 20, 1, true, 0, Math.PI);
  linerGeo.rotateZ(Math.PI / 2);
  tk.addMesh(root, linerGeo, wellMat, [0, frontWheelR, frontWZ], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    const fw = tk.createDetailedWheel(frontWheelR, 0.22, 'offroad', mats);
    fw.position.set(side * frontTrack, frontWheelR, frontWZ);
    if (side < 0) fw.rotation.y = Math.PI;
    root.add(fw);

    const rw = tk.createDetailedWheel(rearWheelR, 0.26, 'offroad', mats);
    rw.position.set(side * rearTrack, rearWheelR, rearWZ);
    if (side < 0) rw.rotation.y = Math.PI;
    root.add(rw);
  }
  // 후륜 액슬 디퍼렌셜 하우징
  const axleGeo = new THREE.CylinderGeometry(0.065, 0.065, rearTrack * 2, 14);
  axleGeo.rotateZ(Math.PI / 2);
  tk.addMesh(root, axleGeo, mats.darkTrim, [0, rearWheelR, rearWZ], [0, 0, 0], false);

  // 6. 전면 평평한 캡오버 페이스: 사각 헤드램프 + 가로 그릴 + 다크 범퍼
  const frontFaceZ = 2.532;
  tk.addBox(root, 0.94, 0.22, 0.04, mats.grilleMesh, [0, 0.87, frontFaceZ - 0.006]);
  for (let i = 0; i < 3; i++) {
    tk.addBox(root, 0.88, 0.018, 0.018, mats.darkTrim, [0, 0.93 - i * 0.06, frontFaceZ + 0.014], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.28, 0.26, 0.048, mats.headlightBucket, [side * 0.65, 0.86, frontFaceZ - 0.008], [0, side * 0.08, 0]);
    tk.addBox(root, 0.23, 0.14, 0.022, mats.headlight, [side * 0.64, 0.82, frontFaceZ + 0.014], [0, side * 0.08, 0], false);
    tk.addBox(root, 0.23, 0.05, 0.022, mats.amberLight, [side * 0.64, 0.94, frontFaceZ + 0.014], [0, side * 0.08, 0], false);
    // 안개등
    tk.addBox(root, 0.14, 0.08, 0.022, mats.headlight, [side * 0.66, 0.53, frontFaceZ + 0.026], [0, 0, 0], false);
  }
  tk.addBox(root, cabW + 0.02, 0.26, 0.09, mats.darkTrim, [0, 0.54, frontFaceZ + 0.004]);
  tk.addLicensePlate(root, frontFaceZ + 0.056, 0.51, true, mats, 0.42, 0.1);

  // 후면: 상용 트럭 3분할 리어램프 (적재함 아래 좌우)
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.34, 0.12, 0.04, mats.darkTrim, [side * 0.62, 0.58, -2.5], [0, 0, 0], false);
    tk.addBox(root, 0.14, 0.085, 0.02, mats.taillight, [side * 0.69, 0.58, -2.522], [0, 0, 0], false);
    tk.addBox(root, 0.08, 0.085, 0.02, mats.amberLight, [side * 0.57, 0.58, -2.522], [0, 0, 0], false);
    tk.addBox(root, 0.06, 0.085, 0.02, mats.headlight, [side * 0.49, 0.58, -2.522], [0, 0, 0], false);
  }
  tk.addLicensePlate(root, -2.515, 0.57, false, mats, 0.42, 0.105);

  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 1.07, frontFaceZ + 0.004],
      rearPos: [0, wallY, -2.548],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 19. 현대 싼타페 5세대 (Santa Fe MX5)
//     — 완전 각진 박스형 아키텍처 SUV + 앞뒤 선명한 H자형 LED 램프 + 사다리꼴 휠 아치
// ============================================================================
function buildSantaFeMX5(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.9;
  const wheelR = 0.39;
  const frontWZ = 1.43;
  const rearWZ = -1.39;
  const sillY = 0.24;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.4,
      frontZ: 2.4,
      sillY,
      rearBumperY: 0.31,
      frontChinY: 0.3,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.058,
      trapezoidArches: true,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.024,
      bevelThickness: 0.03,
      bevelSegments: 3,
      widthSteps: 4,
      noseTaper: 0.018,
      tailTaper: 0.012,
      noseRoundness: 0.025,
      tailRoundness: 0.015,
      sideBarrel: 0.008,
      hoodCrown: 0.012,
      upperProfile: [
        [2.4, 0.38],
        [2.39, 1.04],
        [2.32, 1.14],
        [1.24, 1.15],
        [-2.35, 1.16],
        [-2.4, 1.12],
        [-2.4, 0.38],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.26,
      baseFrontY: 1.14,
      roofProfile: [
        [0.74, 1.74],
        [-0.5, 1.75],
        [-2.14, 1.73],
      ],
      baseRearZ: -2.35,
      baseRearY: 1.15,
      beltFrontW: W - 0.14,
      beltRearW: W - 0.14,
      roofFrontW: W - 0.28,
      roofRearW: W - 0.28,
      roofThickness: 0.056,
      roofCrownY: 0.014,
      glassCurveZ: 0.032,
      smooth: false,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.windowTrim,
      bPillarZ: 0.1,
      bPillarWidth: 0.09,
      cPillarBaseZ: -1.04,
      cPillarWidth: 0.18,
      dPillarZ: -2.3,
      dPillarWidth: 0.14,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  // 박스형 루프랙 + C필러 아웃도어 손잡이 포인트 + 측면 블랙 로커 클래딩
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.045, 0.05, 2.58, mats.darkTrim, [side * 0.68, 1.775, -0.68]);
    tk.addBox(root, 0.036, 0.13, 1.88, mats.darkTrim, [side * (W * 0.5 + 0.01), sillY + 0.06, 0.02], [0, 0, 0], false);
    // C필러 바디컬러 장식(히든 어시스트 핸들)
    tk.addBox(root, 0.04, 0.32, 0.22, mats.paint, [side * (W * 0.5 - 0.095), 1.44, -1.04], [0, 0, 0], false);
  }
  // 후면 상단 스포일러
  tk.addBox(root, W - 0.26, 0.065, 0.18, mats.paint, [0, 1.72, -2.28]);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.26, W, sillY, 'ev9geo', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.058,
    trapezoidCladding: true,
  });

  // 전면: 5세대 싼타페 핵심 시그니처 — 선명한 발광 화이트 H자 헤드램프 + 중앙 라이트바!
  const frontFaceZ = 2.426;
  tk.addBox(root, W - 0.1, 0.24, 0.045, mats.darkTrim, [0, 0.94, frontFaceZ - 0.006]);
  // 중앙 연결 LED 라이트바
  tk.addBox(root, 0.96, 0.028, 0.024, mats.headlight, [0, 0.94, frontFaceZ + 0.018], [0, 0, 0], false);
  // 좌·우 H자형 발광 LED 헤드램프
  for (const side of [-1, 1]) {
    const hx = side * 0.68;
    tk.addBox(root, 0.032, 0.17, 0.026, mats.headlight, [hx - 0.11, 0.94, frontFaceZ + 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.032, 0.17, 0.026, mats.headlight, [hx + 0.11, 0.94, frontFaceZ + 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.24, 0.032, 0.026, mats.headlight, [hx, 0.94, frontFaceZ + 0.02], [0, 0, 0], false);
  }
  // 하단 H모티프 대형 흡기 범퍼 & 실버 스키드
  tk.addBox(root, 1.54, 0.34, 0.05, mats.grilleMesh, [0, 0.56, frontFaceZ - 0.004]);
  tk.addBox(root, 1.48, 0.036, 0.03, mats.paint, [0, 0.56, frontFaceZ + 0.022], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.036, 0.3, 0.03, mats.paint, [side * 0.52, 0.56, frontFaceZ + 0.022], [0, 0, 0], false);
  }
  tk.addBox(root, 1.4, 0.09, 0.06, mats.alloy, [0, 0.34, frontFaceZ + 0.008]);
  tk.addLicensePlate(root, frontFaceZ + 0.032, 0.56, true, mats, 0.44, 0.1);

  // 후면: 넓고 수직인 박스형 테일게이트 + 하단에 낮게 자리한 선명한 빨간 H자 테일램프!
  const rearFaceZ = -2.426;
  tk.addBox(root, W - 0.1, 0.22, 0.045, mats.taillightHousing, [0, 0.72, rearFaceZ + 0.006]);
  for (const side of [-1, 1]) {
    const hx = side * 0.68;
    tk.addBox(root, 0.032, 0.155, 0.026, mats.taillight, [hx - 0.11, 0.72, rearFaceZ - 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.032, 0.155, 0.026, mats.taillight, [hx + 0.11, 0.72, rearFaceZ - 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.24, 0.032, 0.026, mats.taillight, [hx, 0.72, rearFaceZ - 0.02], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.16, 0.18, 0.06, mats.darkTrim, [0, 0.4, rearFaceZ + 0.008]);
  tk.addBox(root, 1.36, 0.075, 0.05, mats.alloy, [0, 0.34, rearFaceZ - 0.006]);
  tk.addLicensePlate(root, rearFaceZ - 0.022, 0.48, false, mats, 0.44, 0.105);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.04,
      midZ: 0.08,
      rearZ: -0.96,
      bottomY: 0.32,
      topY: 1.14,
      handleY: 0.99,
      halfW: W * 0.5,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.98, 1.2, W * 0.5 - 0.02, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 1.12, 2.34],
      frontTiltX: -0.92,
      rearPos: [0, 0.98, rearFaceZ - 0.012],
      radius: 0.07,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 20. 현대 아이오닉 6 (IONIQ 6)
//     — 유선형 스트림라이너 아치형 지붕 + 일체형 리어 덕테일 스포일러 + 픽셀 테일램프
// ============================================================================
function buildIoniq6(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.88;
  const wheelR = 0.35;
  const frontWZ = 1.48;
  const rearWZ = -1.46;
  const sillY = 0.16;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.4,
      frontZ: 2.42,
      sillY,
      rearBumperY: 0.25,
      frontChinY: 0.19,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.048,
      bevelThickness: 0.07,
      bevelSegments: 6,
      widthSteps: 10,
      noseTaper: 0.1,
      tailTaper: 0.11,
      noseRoundness: 0.14,
      tailRoundness: 0.15,
      sideBarrel: 0.036,
      hoodCrown: 0.03,
      upperProfile: [
        [2.42, 0.29],
        [2.34, 0.62],
        [1.96, 0.82],
        [1.32, 0.94],
        [0.08, 0.98],
        [-1.18, 0.97],
        [-1.96, 0.9],
        [-2.36, 0.78],
        [-2.4, 0.34],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 아치형 스트림라이너 그린하우스 (앞에서 뒤로 매끄럽게 떨어지는 단일 포물선)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.36,
      baseFrontY: 0.93,
      roofProfile: [
        [0.58, 1.39],
        [-0.02, 1.48],
        [-0.72, 1.43],
        [-1.38, 1.25],
        [-1.88, 1.04],
      ],
      baseRearZ: -2.14,
      baseRearY: 0.89,
      beltFrontW: W - 0.2,
      beltRearW: W - 0.26,
      roofFrontW: W - 0.46,
      roofRearW: W - 0.56,
      roofThickness: 0.048,
      roofCrownY: 0.046,
      glassCurveZ: 0.095,
      smooth: true,
      trimMat: mats.windowTrim,
      bPillarZ: -0.02,
      bPillarWidth: 0.075,
      cPillarBaseZ: -1.78,
      cPillarWidth: 0.14,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  // 시그니처 일체형 리어 덕테일(고래꼬리) 스포일러 + 투명/픽셀 보조 제동등
  tk.addBox(root, W - 0.32, 0.042, 0.24, mats.paint, [0, 0.955, -2.14], [0.16, 0, 0]);
  tk.addBox(root, W - 0.36, 0.026, 0.08, mats.darkTrim, [0, 0.95, -2.26], [0.1, 0, 0], false);
  for (let i = -5; i <= 5; i++) {
    tk.addBox(root, 0.065, 0.024, 0.022, mats.taillight, [i * 0.11, 0.95, -2.305], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.24, W, sillY, 'turbine', mats);

  // 전면: 낮은 유선형 노즈 + 파라메트릭 픽셀 헤드램프 + 하단 블랙 액티브 에어플랩
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.34, 0.12, 0.22, mats.headlightBucket, [side * 0.64, 0.71, 2.2], [0.22, side * 0.24, 0]);
    for (let p = 0; p < 4; p++) {
      tk.addBox(
        root,
        0.048,
        0.036,
        0.024,
        mats.headlight,
        [side * (0.52 + p * 0.075), 0.71 - p * 0.008, 2.315 - p * 0.022],
        [0, side * 0.24, 0],
        false,
      );
    }
  }
  tk.addBox(root, 1.46, 0.18, 0.06, mats.darkTrim, [0, 0.36, 2.43]);
  tk.addBox(root, 1.32, 0.11, 0.05, mats.grilleMesh, [0, 0.36, 2.45], [0, 0, 0], false);
  tk.addLicensePlate(root, 2.465, 0.42, true, mats, 0.44, 0.095, -0.08);

  // 후면: 풀와이드 곡선 픽셀 테일램프 바 + 범퍼 코너 세로 픽셀 램프
  const rearFaceZ = -2.425;
  tk.addBox(root, W - 0.26, 0.095, 0.045, mats.taillightHousing, [0, 0.77, rearFaceZ + 0.008], [0, 0, 0], false);
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.102;
    const curveZ = rearFaceZ - 0.018 + (x * x) * 0.08;
    tk.addBox(root, 0.056, 0.04, 0.024, mats.taillight, [x, 0.77, curveZ], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      tk.addBox(root, 0.032, 0.038, 0.024, mats.taillight, [side * 0.68, 0.56 - r * 0.055, rearFaceZ + 0.02], [0, side * -0.18, 0], false);
    }
  }
  tk.addBox(root, W - 0.34, 0.18, 0.06, mats.darkTrim, [0, 0.35, rearFaceZ + 0.025]);
  tk.addLicensePlate(root, rearFaceZ - 0.008, 0.52, false, mats, 0.44, 0.1);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.06,
      midZ: 0.02,
      rearZ: -1.04,
      bottomY: 0.24,
      topY: 0.96,
      handleY: 0.84,
      halfW: W * 0.5,
      flushHandles: true,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.98, 1.01, W * 0.5 - 0.04, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.73, 2.31],
      frontTiltX: -0.52,
      rearPos: [0, 0.64, rearFaceZ - 0.01],
      radius: 0.064,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 21. 기아 레이 (Kia Ray)
//     — 키 크고 네모난 경형 박스카 + 오른쪽(-X 조수석) B필러리스 슬라이딩 도어 & 레일!
// ============================================================================
function buildKiaRay(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.6;
  const wheelR = 0.29;
  const frontWZ = 1.24;
  const rearWZ = -1.24;
  const sillY = 0.18;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -1.78,
      frontZ: 1.79,
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.23,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.034,
      bevelThickness: 0.046,
      bevelSegments: 4,
      widthSteps: 6,
      noseTaper: 0.028,
      tailTaper: 0.018,
      noseRoundness: 0.055,
      tailRoundness: 0.032,
      sideBarrel: 0.016,
      hoodCrown: 0.016,
      upperProfile: [
        [1.79, 0.3],
        [1.78, 0.84],
        [1.68, 0.97],
        [1.14, 1.01],
        [-1.72, 1.02],
        [-1.78, 0.98],
        [-1.78, 0.3],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 키 크고 네모난 박스형 그린하우스 (높이 1.70m!)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.18,
      baseFrontY: 1.0,
      roofProfile: [
        [0.84, 1.66],
        [0.0, 1.69],
        [-1.54, 1.67],
      ],
      baseRearZ: -1.75,
      baseRearY: 1.01,
      beltFrontW: W - 0.1,
      beltRearW: W - 0.1,
      roofFrontW: W - 0.22,
      roofRearW: W - 0.22,
      roofThickness: 0.052,
      roofCrownY: 0.022,
      glassCurveZ: 0.048,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: 0.04,
      bPillarWidth: 0.072,
      cPillarBaseZ: -0.96,
      cPillarWidth: 0.11,
      dPillarZ: -1.72,
      dPillarWidth: 0.14,
      hasRearSeats: true,
    },
    mats,
  );

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.19, W, sillY, 'ev9geo', mats);

  // 비대칭 도어 구성:
  // - 왼쪽(+X, 운전석): 일반 여닫이 앞문 + 일반 여닫이 뒷문
  // - 오른쪽(-X, 조수석): 앞문 + 뒤쪽 슬라이딩 도어 (후측면 검은 슬라이딩 레일 + 인접 도어 손잡이!)
  const halfW = W * 0.5;
  // 왼쪽 (+X) 일반 4도어
  const lx = halfW + 0.015;
  tk.addBox(root, 0.014, 0.72, 0.011, mats.panelLine, [lx, 0.63, 0.92], [0, 0, 0], false);
  tk.addBox(root, 0.014, 0.72, 0.011, mats.panelLine, [lx, 0.63, 0.04], [0, 0, 0], false);
  tk.addBox(root, 0.014, 0.64, 0.011, mats.panelLine, [lx, 0.66, -0.9], [0, 0, 0], false);
  tk.addBox(root, 0.014, 0.012, 1.82, mats.panelLine, [lx, 0.27, 0.01], [0, 0, 0], false);
  // 운전석 앞/뒤 손잡이 (각 문 뒤쪽)
  tk.addBox(root, 0.032, 0.034, 0.14, mats.paint, [halfW + 0.028, 0.87, 0.2], [0, 0, 0], false);
  tk.addBox(root, 0.032, 0.034, 0.14, mats.paint, [halfW + 0.028, 0.87, -0.74], [0, 0, 0], false);

  // 오른쪽 (-X, 조수석) 슬라이딩 도어 + 눈에 띄는 수평 슬라이딩 레일 트랙!
  const rx = -(halfW + 0.015);
  tk.addBox(root, 0.014, 0.72, 0.011, mats.panelLine, [rx, 0.63, 0.92], [0, 0, 0], false);
  tk.addBox(root, 0.016, 0.72, 0.016, mats.panelLine, [rx, 0.63, 0.02], [0, 0, 0], false);
  tk.addBox(root, 0.016, 0.68, 0.016, mats.panelLine, [rx, 0.65, -0.96], [0, 0, 0], false);
  tk.addBox(root, 0.014, 0.012, 1.88, mats.panelLine, [rx, 0.27, -0.02], [0, 0, 0], false);
  // 조수석 앞문 손잡이 & 슬라이딩 뒷문 앞쪽 손잡이 (슬라이딩 도어 특유의 맞대기 배치)
  tk.addBox(root, 0.032, 0.034, 0.14, mats.paint, [-(halfW + 0.028), 0.87, 0.17], [0, 0, 0], false);
  tk.addBox(root, 0.032, 0.034, 0.14, mats.paint, [-(halfW + 0.028), 0.87, -0.14], [0, 0, 0], false);
  // 슬라이딩 도어 후측면 수평 가이드 레일 홈 (블랙 메탈 트랙 + 실버 레일)
  tk.addBox(root, 0.024, 0.044, 0.78, mats.darkTrim, [-(halfW + 0.012), 0.94, -1.35], [0, 0, 0], false);
  tk.addBox(root, 0.026, 0.014, 0.76, mats.panelLine, [-(halfW + 0.016), 0.94, -1.35], [0, 0, 0], false);

  // 전면: 기아 최신 레이 페이스 (타이거 페이스 블랙 가니쉬 + 세로형 스타맵 LED 헤드램프)
  const frontFaceZ = 1.822;
  tk.addBox(root, 1.06, 0.14, 0.038, mats.darkTrim, [0, 0.86, frontFaceZ - 0.008]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.22, 0.34, 0.045, mats.headlightBucket, [side * 0.63, 0.78, frontFaceZ - 0.006], [0, side * 0.08, 0]);
    // ㄷ자 / 세로형 스타맵 LED DRL
    tk.addBox(root, 0.026, 0.28, 0.024, mats.headlight, [side * 0.71, 0.78, frontFaceZ + 0.016], [0, side * 0.08, 0], false);
    tk.addBox(root, 0.16, 0.024, 0.024, mats.headlight, [side * 0.63, 0.91, frontFaceZ + 0.016], [0, side * 0.08, 0], false);
    tk.addBox(root, 0.16, 0.024, 0.024, mats.headlight, [side * 0.63, 0.65, frontFaceZ + 0.016], [0, side * 0.08, 0], false);
    tk.addBox(root, 0.08, 0.12, 0.02, mats.headlight, [side * 0.61, 0.78, frontFaceZ + 0.014], [0, side * 0.08, 0], false);
  }
  tk.addBox(root, 1.26, 0.18, 0.05, mats.grilleMesh, [0, 0.4, frontFaceZ - 0.002]);
  tk.addBox(root, 1.18, 0.06, 0.05, mats.alloy, [0, 0.28, frontFaceZ + 0.005], [0, 0, 0], false);
  tk.addLicensePlate(root, frontFaceZ + 0.026, 0.56, true, mats, 0.38, 0.095);

  // 후면: 세로형 스타맵 테일램프 + 중앙 블랙 가니쉬 바
  const rearFaceZ = -1.812;
  tk.addBox(root, 1.06, 0.14, 0.036, mats.darkTrim, [0, 0.93, rearFaceZ + 0.008], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.22, 0.36, 0.045, mats.taillightHousing, [side * 0.64, 0.88, rearFaceZ + 0.006]);
    tk.addBox(root, 0.032, 0.3, 0.022, mats.taillight, [side * 0.71, 0.88, rearFaceZ - 0.018], [0, 0, 0], false);
    tk.addBox(root, 0.15, 0.028, 0.022, mats.taillight, [side * 0.63, 1.01, rearFaceZ - 0.018], [0, 0, 0], false);
    tk.addBox(root, 0.15, 0.028, 0.022, mats.taillight, [side * 0.63, 0.74, rearFaceZ - 0.018], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.16, 0.14, 0.05, mats.darkTrim, [0, 0.33, rearFaceZ + 0.006]);
  tk.addLicensePlate(root, rearFaceZ - 0.018, 0.6, false, mats, 0.38, 0.095);

  tk.addWingMirrors(root, 0.96, 1.09, halfW - 0.02, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.97, 1.72],
      frontTiltX: -0.7,
      rearPos: [0, 0.93, rearFaceZ - 0.014],
      radius: 0.064,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 22. 기아 카니발 (Kia Carnival)
//     — 길고 넓은 대형 미니밴(RV) + 양쪽 슬라이딩 도어 레일 + C필러 크롬 핀 + 타이거 노즈 그릴
// ============================================================================
function buildKiaCarnival(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.98;
  const wheelR = 0.37;
  const frontWZ = 1.56;
  const rearWZ = -1.52;
  const sillY = 0.2;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.55,
      frontZ: 2.56,
      sillY,
      rearBumperY: 0.27,
      frontChinY: 0.24,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.052,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.038,
      bevelThickness: 0.052,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.04,
      tailTaper: 0.025,
      noseRoundness: 0.06,
      tailRoundness: 0.04,
      sideBarrel: 0.022,
      hoodCrown: 0.022,
      upperProfile: [
        [2.56, 0.34],
        [2.54, 0.94],
        [2.44, 1.06],
        [1.34, 1.1],
        [-2.46, 1.11],
        [-2.55, 1.05],
        [-2.55, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 긴 3열 미니밴 그린하우스
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.36,
      baseFrontY: 1.09,
      roofProfile: [
        [0.68, 1.71],
        [-0.45, 1.74],
        [-2.0, 1.71],
      ],
      baseRearZ: -2.44,
      baseRearY: 1.1,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.32,
      roofRearW: W - 0.32,
      roofThickness: 0.054,
      roofCrownY: 0.024,
      glassCurveZ: 0.06,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.windowTrim,
      trimMat: mats.chrome,
      bPillarZ: 0.12,
      bPillarWidth: 0.085,
      cPillarBaseZ: -1.12,
      cPillarWidth: 0.14,
      dPillarZ: -2.38,
      dPillarWidth: 0.12,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  // 카니발 시그니처: 양쪽 슬라이딩 도어 + 후측면 가이드 레일 + C필러 크롬 핀 + 루프랙
  const halfW = W * 0.5;
  for (const side of [-1, 1]) {
    // 루프랙
    tk.addBox(root, 0.044, 0.046, 2.55, mats.alloy, [side * 0.72, 1.76, -0.68]);
    // C필러 시그니처 실버 크롬 핀
    tk.addBox(root, 0.045, 0.56, 0.24, mats.chrome, [side * (halfW - 0.095), 1.4, -1.14], [0.16, 0, 0]);
    // 하단 크롬 사이드 몰딩
    tk.addBox(root, 0.025, 0.036, 2.24, mats.chrome, [side * (halfW + 0.01), sillY + 0.06, 0.02], [0, 0, 0], false);

    // 양쪽 도어 라인 + 맞대기 크롬 손잡이 (미니밴 슬라이딩 도어 특징)
    const xLine = side * (halfW + 0.015);
    tk.addBox(root, 0.014, 0.8, 0.012, mats.panelLine, [xLine, 0.69, 1.1], [0, 0, 0], false);
    tk.addBox(root, 0.016, 0.8, 0.016, mats.panelLine, [xLine, 0.69, 0.06], [0, 0, 0], false);
    tk.addBox(root, 0.016, 0.76, 0.016, mats.panelLine, [xLine, 0.71, -1.14], [0, 0, 0], false);
    tk.addBox(root, 0.014, 0.012, 2.24, mats.panelLine, [xLine, 0.29, -0.02], [0, 0, 0], false);
    // 앞문 손잡이 & 슬라이딩 문 손잡이 (가까이 인접)
    tk.addBox(root, 0.034, 0.036, 0.15, mats.chrome, [side * (halfW + 0.028), 0.96, 0.24], [0, 0, 0], false);
    tk.addBox(root, 0.034, 0.036, 0.15, mats.chrome, [side * (halfW + 0.028), 0.96, -0.12], [0, 0, 0], false);
    // 슬라이딩 도어 수평 레일 트랙 (3열 창문 하단)
    tk.addBox(root, 0.022, 0.038, 1.18, mats.darkTrim, [side * (halfW + 0.01), 1.07, -1.78], [0, 0, 0], false);
  }
  // 후면 루프 스포일러
  tk.addBox(root, W - 0.3, 0.06, 0.2, mats.paint, [0, 1.71, -2.14]);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.25, W, sillY, 'ev9geo', mats);

  // 전면: 웅장한 와이드 타이거 노즈 그릴 + 세로/ㄱ자 스타맵 LED 헤드램프
  const frontFaceZ = 2.596;
  tk.addBox(root, 1.44, 0.44, 0.055, mats.grilleMesh, [0, 0.74, frontFaceZ - 0.006]);
  tk.addBox(root, 1.48, 0.032, 0.04, mats.chrome, [0, 0.96, frontFaceZ + 0.012], [0, 0, 0], false);
  tk.addBox(root, 1.38, 0.032, 0.04, mats.chrome, [0, 0.52, frontFaceZ + 0.012], [0, 0, 0], false);
  for (let i = 0; i < 4; i++) {
    tk.addBox(root, 1.34, 0.016, 0.018, mats.chrome, [0, 0.87 - i * 0.088, frontFaceZ + 0.02], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.22, 0.36, 0.055, mats.headlightBucket, [side * 0.82, 0.8, frontFaceZ - 0.01], [0, side * 0.14, 0]);
    tk.addBox(root, 0.032, 0.3, 0.024, mats.headlight, [side * 0.87, 0.8, frontFaceZ + 0.016], [0, side * 0.14, 0], false);
    tk.addBox(root, 0.24, 0.028, 0.024, mats.amberLight, [side * 0.76, 0.94, frontFaceZ + 0.018], [0, side * 0.1, 0], false);
    tk.addBox(root, 0.08, 0.16, 0.02, mats.headlight, [side * 0.8, 0.78, frontFaceZ + 0.014], [0, side * 0.14, 0], false);
  }
  tk.addBox(root, 1.56, 0.13, 0.06, mats.alloy, [0, 0.34, frontFaceZ + 0.008]);
  tk.addLicensePlate(root, frontFaceZ + 0.034, 0.45, true, mats, 0.46, 0.1);

  // 후면: 풀와이드 수평 + 양쪽 세로 'ㄱ'자 스타맵 레드 테일램프
  const rearFaceZ = -2.586;
  tk.addBox(root, W - 0.14, 0.068, 0.04, mats.taillightHousing, [0, 1.01, rearFaceZ + 0.006], [0, 0, 0], false);
  tk.addBox(root, W - 0.16, 0.032, 0.024, mats.taillight, [0, 1.01, rearFaceZ - 0.016], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.12, 0.28, 0.04, mats.taillightHousing, [side * 0.85, 0.88, rearFaceZ + 0.006], [0, 0, 0], false);
    tk.addBox(root, 0.034, 0.24, 0.024, mats.taillight, [side * 0.87, 0.88, rearFaceZ - 0.016], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.18, 0.16, 0.06, mats.darkTrim, [0, 0.36, rearFaceZ + 0.01]);
  tk.addBox(root, 1.48, 0.07, 0.05, mats.alloy, [0, 0.31, rearFaceZ - 0.008]);
  tk.addLicensePlate(root, rearFaceZ - 0.018, 0.66, false, mats, 0.46, 0.105);

  tk.addWingMirrors(root, 1.04, 1.15, halfW - 0.02, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 1.04, 2.48],
      frontTiltX: -0.76,
      rearPos: [0, 0.88, rearFaceZ - 0.014],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 23. 기아 EV6 (Kia EV6)
//     — 낮고 넓은 스포티 크로스오버 + 뒤를 가로지르는 아치형 부메랑 풀와이드 테일램프!
// ============================================================================
function buildKiaEV6(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.88;
  const wheelR = 0.36;
  const frontWZ = 1.45;
  const rearWZ = -1.45;
  const sillY = 0.19;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.32,
      frontZ: 2.33,
      sillY,
      rearBumperY: 0.28,
      frontChinY: 0.22,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.05,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.044,
      bevelThickness: 0.062,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.085,
      tailTaper: 0.065,
      noseRoundness: 0.11,
      tailRoundness: 0.09,
      sideBarrel: 0.032,
      hoodCrown: 0.028,
      rearHaunch: 0.036,
      upperProfile: [
        [2.33, 0.3],
        [2.27, 0.66],
        [1.9, 0.85],
        [1.18, 0.96],
        [-0.6, 1.0],
        [-1.6, 1.03],
        [-2.26, 0.98],
        [-2.32, 0.82],
        [-2.32, 0.38],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 낮고 역동적인 패스트백 크로스오버 그린하우스
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.22,
      baseFrontY: 0.95,
      roofProfile: [
        [0.52, 1.47],
        [-0.14, 1.52],
        [-1.04, 1.47],
        [-1.56, 1.38],
      ],
      baseRearZ: -2.14,
      baseRearY: 0.99,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.22,
      roofFrontW: W - 0.44,
      roofRearW: W - 0.48,
      roofThickness: 0.048,
      roofCrownY: 0.034,
      glassCurveZ: 0.08,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.windowTrim,
      bPillarZ: -0.02,
      bPillarWidth: 0.08,
      cPillarBaseZ: -1.16,
      cPillarWidth: 0.14,
      dPillarZ: -2.08,
      dPillarWidth: 0.13,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  // 루프 끝단 트윈 윙 스포일러 & 측면 상향 사선 블랙 블레이드 로커 트림
  tk.addBox(root, W - 0.42, 0.045, 0.24, mats.paint, [0, 1.39, -1.66], [0.14, 0, 0]);
  for (const side of [-1, 1]) {
    const p1 = new THREE.Vector3(side * (W * 0.5 + 0.012), sillY + 0.08, 1.05);
    const p2 = new THREE.Vector3(side * (W * 0.5 + 0.012), sillY + 0.18, -1.05);
    tk.addBeam(root, p1, p2, 0.028, 0.07, mats.darkTrim, false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.25, W, sillY, 'turbine', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.05,
  });

  // 전면: 디지털 타이거 페이스 슬림 상단 그릴 + 날카로운 꺾인 LED 헤드램프 + 대형 하단 흡기구
  const frontFaceZ = 2.36;
  tk.addBox(root, 0.88, 0.065, 0.04, mats.darkTrim, [0, 0.72, frontFaceZ - 0.035], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.36, 0.11, 0.2, mats.headlightBucket, [side * 0.64, 0.72, 2.2], [0.16, side * 0.22, 0]);
    tk.addBox(root, 0.3, 0.026, 0.024, mats.headlight, [side * 0.65, 0.75, 2.3], [0, side * 0.22, side * -0.14], false);
    tk.addBox(root, 0.26, 0.024, 0.024, mats.headlight, [side * 0.63, 0.69, 2.31], [0, side * 0.22, side * 0.08], false);
  }
  tk.addBox(root, 1.54, 0.22, 0.06, mats.grilleMesh, [0, 0.38, frontFaceZ - 0.005]);
  tk.addBox(root, 1.62, 0.04, 0.06, mats.darkTrim, [0, 0.25, frontFaceZ + 0.01], [0, 0, 0], false);
  tk.addLicensePlate(root, frontFaceZ + 0.022, 0.44, true, mats, 0.44, 0.095, -0.06);

  // 후면: EV6 최대 상징 — 뒤 휠아치에서 덕테일 스포일러를 가로지르는 아치형 부메랑 풀와이드 테일램프!
  const boomerangPts = [
    new THREE.Vector3(-0.88, 0.84, -1.94),
    new THREE.Vector3(-0.84, 0.91, -2.2),
    new THREE.Vector3(-0.56, 0.985, -2.355),
    new THREE.Vector3(0, 1.03, -2.385),
    new THREE.Vector3(0.56, 0.985, -2.355),
    new THREE.Vector3(0.84, 0.91, -2.2),
    new THREE.Vector3(0.88, 0.84, -1.94),
  ];
  const boomerangCurve = new THREE.CatmullRomCurve3(boomerangPts);
  // 블랙 아치 하우징 덕테일
  const housingTube = new THREE.TubeGeometry(boomerangCurve, 44, 0.042, 10, false);
  tk.addMesh(root, housingTube, mats.taillightHousing, [0, -0.004, 0.014], [0, 0, 0], false);
  // 발광 레드 LED 부메랑 아치 바
  const glowTube = new THREE.TubeGeometry(boomerangCurve, 48, 0.024, 10, false);
  tk.addMesh(root, glowTube, mats.taillight, [0, 0.002, -0.012], [0, 0, 0], false);
  // 하단 블랙 범퍼 & 크롬 포인트
  tk.addBox(root, W - 0.22, 0.24, 0.07, mats.darkTrim, [0, 0.4, -2.32]);
  tk.addBox(root, W - 0.32, 0.026, 0.03, mats.chrome, [0, 0.51, -2.358], [0, 0, 0], false);
  tk.addLicensePlate(root, -2.362, 0.43, false, mats, 0.44, 0.1);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.04,
      midZ: 0.0,
      rearZ: -1.04,
      bottomY: 0.27,
      topY: 0.97,
      handleY: 0.86,
      halfW: W * 0.5,
      flushHandles: true,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.96, 1.04, W * 0.5 - 0.03, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.785, 2.2],
      frontTiltX: -0.68,
      rearPos: [0, 0.87, -2.368],
      radius: 0.068,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 24. 제네시스 G90 (Genesis G90)
//     — 대형 플래그십 세단 + 방패 모양 크레스트 그릴 + 앞·옆·뒤 시그니처 '두 줄' 램프 + 날개 엠블럼
// ============================================================================
function buildGenesisG90(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.93;
  const wheelR = 0.36;
  const frontWZ = 1.6;
  const rearWZ = -1.56;
  const sillY = 0.17;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.6,
      frontZ: 2.62,
      sillY,
      rearBumperY: 0.25,
      frontChinY: 0.21,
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
      noseTaper: 0.068,
      tailTaper: 0.068,
      noseRoundness: 0.088,
      tailRoundness: 0.082,
      sideBarrel: 0.03,
      hoodCrown: 0.028,
      upperProfile: [
        [2.62, 0.34],
        [2.58, 0.78],
        [2.44, 0.92],
        [1.44, 1.0],
        [1.04, 1.02],
        [-1.78, 1.02],
        [-2.52, 0.96],
        [-2.6, 0.84],
        [-2.6, 0.35],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.08,
      baseFrontY: 1.01,
      roofProfile: [
        [0.42, 1.45],
        [-0.28, 1.48],
        [-1.16, 1.43],
      ],
      baseRearZ: -2.04,
      baseRearY: 1.0,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.2,
      roofFrontW: W - 0.44,
      roofRearW: W - 0.48,
      roofThickness: 0.052,
      roofCrownY: 0.034,
      glassCurveZ: 0.08,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: -0.1,
      bPillarWidth: 0.082,
      cPillarBaseZ: -1.86,
      cPillarWidth: 0.22,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.25, W, sillY, 'spoke10', mats);

  // 측면: 크롬 로커 몰딩 + 제네시스 시그니처 '두 줄' 프런트 휀더 방향지시등!
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.024, 0.028, 2.34, mats.chrome, [side * (W * 0.5 + 0.01), sillY + 0.055, 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.022, 0.018, 0.24, mats.headlight, [side * (W * 0.5 + 0.014), 0.785, 1.04], [0, 0, 0], false);
    tk.addBox(root, 0.022, 0.018, 0.24, mats.headlight, [side * (W * 0.5 + 0.014), 0.725, 1.04], [0, 0, 0], false);
  }

  // 전면: 방패 모양 크레스트 그릴 + 초슬림 MLA '두 줄' LED 헤드램프!
  const frontFaceZ = 2.652;
  addGenesisCrestGrille(root, 1.04, 0.44, 0.62, frontFaceZ, mats, tk);

  for (const side of [-1, 1]) {
    // 상·하 초슬림 두 줄 LED 헤드램프 (전면에서 펜더 옆면으로 감싸는 구조)
    tk.addBox(root, 0.36, 0.022, 0.03, mats.headlight, [side * 0.71, 0.785, frontFaceZ - 0.03], [0, side * 0.24, 0], false);
    tk.addBox(root, 0.36, 0.022, 0.03, mats.headlight, [side * 0.71, 0.72, frontFaceZ - 0.03], [0, side * 0.24, 0], false);
    // 하단 크롬 윙 에어인테이크
    tk.addBox(root, 0.42, 0.14, 0.045, mats.grilleMesh, [side * 0.64, 0.42, frontFaceZ - 0.03], [0, side * 0.18, 0], false);
    tk.addBox(root, 0.44, 0.02, 0.03, mats.chrome, [side * 0.64, 0.49, frontFaceZ - 0.012], [0, side * 0.18, 0], false);
  }
  tk.addLicensePlate(root, frontFaceZ + 0.036, 0.44, true, mats, 0.46, 0.1);

  // 후면: 풀와이드 '두 줄' 레드 LED 테일램프 + 실드형 듀얼 배기구!
  const rearFaceZ = -2.636;
  // 상단 1줄 풀와이드 레드 LED
  tk.addBox(root, W - 0.18, 0.028, 0.026, mats.taillight, [0, 0.87, rearFaceZ - 0.01], [0, 0, 0], false);
  // 하단 2줄 풀와이드 레드 LED
  tk.addBox(root, W - 0.22, 0.028, 0.026, mats.taillight, [0, 0.78, rearFaceZ - 0.01], [0, 0, 0], false);
  // 좌·우 외곽 두 줄 윙 램프 블록
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.34, 0.046, 0.04, mats.taillightHousing, [side * 0.72, 0.87, rearFaceZ + 0.008], [0, side * -0.14, 0], false);
    tk.addBox(root, 0.34, 0.046, 0.04, mats.taillightHousing, [side * 0.72, 0.78, rearFaceZ + 0.008], [0, side * -0.14, 0], false);
  }
  tk.addBox(root, W - 0.24, 0.16, 0.06, mats.darkTrim, [0, 0.33, rearFaceZ + 0.015]);
  tk.addBox(root, W - 0.3, 0.024, 0.03, mats.chrome, [0, 0.4, rearFaceZ - 0.014], [0, 0, 0], false);
  tk.addExhaustTips(root, [-0.58, 0.58], rearFaceZ - 0.01, 0.3, 0.048, mats, 2.2);
  tk.addLicensePlate(root, rearFaceZ - 0.014, 0.56, false, mats, 0.46, 0.105);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.98,
      midZ: -0.1,
      rearZ: -1.24,
      bottomY: 0.25,
      topY: 1.0,
      handleY: 0.88,
      halfW: W * 0.5,
      flushHandles: true,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.9, 1.08, W * 0.5 - 0.03, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.92, 2.5],
      frontTiltX: -0.82,
      rearPos: [0, 0.825, rearFaceZ - 0.016],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 25. 제네시스 GV80 (Genesis GV80)
//     — 대형 럭셔리 SUV + 대형 방패 모양 크레스트 그릴 + 앞·옆·뒤 '두 줄' 쿼드램프 + 날개 엠블럼
// ============================================================================
function buildGenesisGV80(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.97;
  const wheelR = 0.4;
  const frontWZ = 1.49;
  const rearWZ = -1.46;
  const sillY = 0.24;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.45,
      frontZ: 2.46,
      sillY,
      rearBumperY: 0.32,
      frontChinY: 0.29,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.056,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.042,
      bevelThickness: 0.06,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.058,
      tailTaper: 0.052,
      noseRoundness: 0.08,
      tailRoundness: 0.072,
      sideBarrel: 0.032,
      hoodCrown: 0.03,
      rearHaunch: 0.032,
      upperProfile: [
        [2.46, 0.38],
        [2.44, 0.96],
        [2.34, 1.11],
        [1.28, 1.16],
        [-2.24, 1.15],
        [-2.42, 1.08],
        [-2.45, 0.4],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.3,
      baseFrontY: 1.14,
      roofProfile: [
        [0.64, 1.67],
        [-0.28, 1.71],
        [-1.56, 1.65],
      ],
      baseRearZ: -2.26,
      baseRearY: 1.13,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.2,
      roofFrontW: W - 0.4,
      roofRearW: W - 0.44,
      roofThickness: 0.054,
      roofCrownY: 0.03,
      glassCurveZ: 0.07,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: 0.02,
      bPillarWidth: 0.085,
      cPillarBaseZ: -1.16,
      cPillarWidth: 0.16,
      dPillarZ: -2.2,
      dPillarWidth: 0.18,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  // 루프랙 & 리어 스포일러 & 측면 크롬 로커 몰딩 + 두 줄 휀더 램프
  tk.addBox(root, W - 0.36, 0.055, 0.22, mats.paint, [0, 1.65, -1.72], [0.08, 0, 0]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.044, 0.044, 2.26, mats.chrome, [side * 0.68, 1.72, -0.52]);
    tk.addBox(root, 0.026, 0.038, 2.02, mats.chrome, [side * (W * 0.5 + 0.012), sillY + 0.07, 0.02], [0, 0, 0], false);
    // 제네시스 시그니처 '두 줄' 측면 방향지시등
    tk.addBox(root, 0.024, 0.02, 0.24, mats.headlight, [side * (W * 0.5 + 0.014), 0.94, 0.96], [0, 0, 0], false);
    tk.addBox(root, 0.024, 0.02, 0.24, mats.headlight, [side * (W * 0.5 + 0.014), 0.87, 0.96], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.27, W, sillY, 'spoke10', mats);

  // 전면: 대형 방패 모양 크레스트 그릴 + 시그니처 '두 줄' 쿼드 LED 헤드램프!
  const frontFaceZ = 2.495;
  addGenesisCrestGrille(root, 1.1, 0.54, 0.74, frontFaceZ, mats, tk);

  for (const side of [-1, 1]) {
    // 두 줄 쿼드램프
    tk.addBox(root, 0.36, 0.032, 0.034, mats.headlight, [side * 0.74, 0.94, frontFaceZ - 0.026], [0, side * 0.22, 0], false);
    tk.addBox(root, 0.36, 0.032, 0.034, mats.headlight, [side * 0.74, 0.85, frontFaceZ - 0.026], [0, side * 0.22, 0], false);
    // 하단 에어 커튼 흡기구
    tk.addBox(root, 0.4, 0.18, 0.048, mats.grilleMesh, [side * 0.68, 0.52, frontFaceZ - 0.03], [0, side * 0.18, 0], false);
    tk.addBox(root, 0.42, 0.022, 0.03, mats.chrome, [side * 0.68, 0.61, frontFaceZ - 0.01], [0, side * 0.18, 0], false);
  }
  tk.addBox(root, 1.46, 0.08, 0.06, mats.alloy, [0, 0.34, frontFaceZ - 0.005]);
  tk.addLicensePlate(root, frontFaceZ + 0.038, 0.48, true, mats, 0.46, 0.1);

  // 후면: 제네시스 시그니처 좌우 분리형 '두 줄' 레드 LED 리어 쿼드램프!
  const rearFaceZ = -2.482;
  for (const side of [-1, 1]) {
    // 윗줄 레드 LED
    tk.addBox(root, 0.48, 0.048, 0.045, mats.taillightHousing, [side * 0.66, 1.02, rearFaceZ + 0.008], [0, side * -0.12, 0], false);
    tk.addBox(root, 0.46, 0.028, 0.026, mats.taillight, [side * 0.66, 1.02, rearFaceZ - 0.016], [0, side * -0.12, 0], false);
    // 아랫줄 레드 LED
    tk.addBox(root, 0.46, 0.048, 0.045, mats.taillightHousing, [side * 0.66, 0.92, rearFaceZ + 0.008], [0, side * -0.12, 0], false);
    tk.addBox(root, 0.44, 0.028, 0.026, mats.taillight, [side * 0.66, 0.92, rearFaceZ - 0.016], [0, side * -0.12, 0], false);
  }
  tk.addBox(root, W - 0.22, 0.18, 0.07, mats.darkTrim, [0, 0.38, rearFaceZ + 0.012]);
  tk.addBox(root, W - 0.3, 0.026, 0.03, mats.chrome, [0, 0.46, rearFaceZ - 0.018], [0, 0, 0], false);
  tk.addExhaustTips(root, [-0.62, 0.62], rearFaceZ - 0.01, 0.36, 0.052, mats, 2.0);
  tk.addLicensePlate(root, rearFaceZ - 0.018, 0.68, false, mats, 0.46, 0.105);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.02,
      midZ: 0.0,
      rearZ: -1.06,
      bottomY: 0.32,
      topY: 1.13,
      handleY: 1.0,
      halfW: W * 0.5,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.94, 1.19, W * 0.5 - 0.03, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 1.09, 2.36],
      frontTiltX: -0.82,
      rearPos: [0, 0.97, rearFaceZ - 0.016],
      radius: 0.074,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 한국 차종 10대 라우터
// ============================================================================
export function buildKoreanCar(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
): boolean {
  switch (car.bodyType) {
    case 'grandeur_gn7':
      buildGrandeurGN7(root, car, mats, maxAniso, tk);
      return true;
    case 'casper_micro':
      buildCasper(root, car, mats, maxAniso, tk);
      return true;
    case 'porter_truck':
      buildPorter2(root, car, mats, maxAniso, tk);
      return true;
    case 'santafe_mx5':
      buildSantaFeMX5(root, car, mats, maxAniso, tk);
      return true;
    case 'ioniq6_streamliner':
      buildIoniq6(root, car, mats, maxAniso, tk);
      return true;
    case 'kia_ray':
      buildKiaRay(root, car, mats, maxAniso, tk);
      return true;
    case 'kia_carnival':
      buildKiaCarnival(root, car, mats, maxAniso, tk);
      return true;
    case 'kia_ev6':
      buildKiaEV6(root, car, mats, maxAniso, tk);
      return true;
    case 'genesis_g90':
      buildGenesisG90(root, car, mats, maxAniso, tk);
      return true;
    case 'genesis_gv80':
      buildGenesisGV80(root, car, mats, maxAniso, tk);
      return true;
    default:
      return false;
  }
}
