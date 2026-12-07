import * as THREE from 'three';
import type { CarSpec } from '../data/carsData';
import type { CarMaterialSet } from './carMaterials';
import type { CarBuilderToolkit } from './carToolkitTypes';

// ============================================================================
// 26. 랜드로버 디펜더 (Land Rover Defender L663)
//     — 신형 각진 박스형 + 대비 색상 화이트 루프 & 알파인 창문 + 뒷문 외장 스페어타이어
// ============================================================================
function buildDefenderL663(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.98;
  const wheelR = 0.43;
  const frontWZ = 1.48;
  const rearWZ = -1.5;
  const sillY = 0.28;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.32,
      frontZ: 2.34,
      sillY,
      rearBumperY: 0.36,
      frontChinY: 0.36,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.064,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.032,
      bevelThickness: 0.044,
      bevelSegments: 4,
      widthSteps: 6,
      noseTaper: 0.025,
      tailTaper: 0.015,
      noseRoundness: 0.045,
      tailRoundness: 0.02,
      sideBarrel: 0.015,
      hoodCrown: 0.018,
      upperProfile: [
        [2.34, 0.42],
        [2.33, 1.12],
        [2.22, 1.24],
        [1.16, 1.26],
        [-2.26, 1.27],
        [-2.32, 1.22],
        [-2.32, 0.42],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 신형 디펜더 시그니처: 화이트 대비 루프 + 블랙 A/B/D 필러 + C필러 사각 시그니처 패널
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.18,
      baseFrontY: 1.25,
      roofProfile: [
        [0.72, 1.9],
        [-0.5, 1.92],
        [-2.14, 1.9],
      ],
      baseRearZ: -2.28,
      baseRearY: 1.26,
      beltFrontW: W - 0.14,
      beltRearW: W - 0.14,
      roofFrontW: W - 0.34,
      roofRearW: W - 0.34,
      roofThickness: 0.062,
      roofCrownY: 0.024,
      glassCurveZ: 0.036,
      smooth: true,
      roofMat: mats.whiteTrim,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.windowTrim,
      bPillarZ: 0.08,
      bPillarWidth: 0.09,
      cPillarBaseZ: -1.14,
      cPillarWidth: 0.22,
      dPillarZ: -2.24,
      dPillarWidth: 0.14,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  // 디펜더 시그니처: C필러 바디컬러 플로팅 사각 패널 + 지붕 모서리 알파인 라이트(작은 유리창) + 본넷 체커플레이트
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.044, 0.44, 0.42, mats.paint, [side * (W * 0.5 - 0.1), 1.56, -1.24]);
    // 알파인 라이트 채광창 (지붕 양옆 곡면부)
    tk.addBox(root, 0.06, 0.075, 0.44, mats.glass, [side * (W * 0.5 - 0.18), 1.855, -1.52], [0, 0, side * 0.55], false);
    // 루프랙 & 보닛 상단 블랙 오프로드 체커 플레이트
    tk.addBox(root, 0.045, 0.045, 2.52, mats.darkTrim, [side * 0.68, 1.95, -0.7]);
    tk.addBox(root, 0.32, 0.022, 0.54, mats.darkTrim, [side * 0.66, 1.265, 1.72], [0, 0, 0], false);
    // 하단 블랙 오프로드 사이드 실
    tk.addBox(root, 0.04, 0.14, 1.9, mats.darkTrim, [side * (W * 0.5 + 0.01), sillY + 0.06, 0], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.28, W, sillY, 'offroad', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.064,
  });

  // 전면: 신형 디펜더 가로 슬롯 그릴 + 사각 하우징 속 반원/원형 LED 헤드램프
  const frontFaceZ = 2.37;
  tk.addBox(root, 1.04, 0.28, 0.05, mats.grilleMesh, [0, 1.0, frontFaceZ - 0.008]);
  tk.addBox(root, 1.0, 0.052, 0.036, mats.paint, [0, 1.04, frontFaceZ + 0.016], [0, 0, 0], false);
  tk.addBox(root, 1.0, 0.042, 0.036, mats.paint, [0, 0.94, frontFaceZ + 0.016], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.34, 0.24, 0.055, mats.headlightBucket, [side * 0.72, 1.0, frontFaceZ - 0.006]);
    const ring = new THREE.TorusGeometry(0.082, 0.015, 8, 22);
    tk.addMesh(root, ring, mats.headlight, [side * 0.72, 1.0, frontFaceZ + 0.024], [0, 0, 0], false);
    tk.addBox(root, 0.075, 0.075, 0.024, mats.headlight, [side * 0.72, 1.0, frontFaceZ + 0.022], [0, 0, 0], false);
    tk.addBox(root, 0.042, 0.14, 0.02, mats.amberLight, [side * 0.85, 1.0, frontFaceZ + 0.02], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.08, 0.26, 0.1, mats.darkTrim, [0, 0.56, frontFaceZ + 0.01]);
  tk.addBox(root, 1.18, 0.18, 0.07, mats.alloy, [0, 0.44, frontFaceZ + 0.038]);
  tk.addLicensePlate(root, frontFaceZ + 0.078, 0.58, true, mats, 0.44, 0.1);

  // 후면: 4구 사각 LED 리어램프 + 뒷문 중앙 대형 외장 스페어타이어!
  const rearFaceZ = -2.35;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.16, 0.48, 0.045, mats.darkTrim, [side * 0.84, 0.98, rearFaceZ + 0.006]);
    for (const ly of [1.08, 0.88]) {
      tk.addBox(root, 0.095, 0.11, 0.024, mats.taillight, [side * 0.84, ly, rearFaceZ - 0.02], [0, 0, 0], false);
    }
  }
  // 뒷문 대형 외장 스페어타이어 (디펜더 핵심 시그니처)
  const spareWheel = tk.createDetailedWheel(wheelR * 0.96, 0.25, 'offroad', mats);
  spareWheel.rotation.y = Math.PI / 2;
  spareWheel.position.set(0, 1.06, rearFaceZ - 0.15);
  root.add(spareWheel);
  tk.addBox(root, W - 0.1, 0.2, 0.09, mats.darkTrim, [0, 0.46, rearFaceZ - 0.01]);
  tk.addLicensePlate(root, rearFaceZ - 0.06, 0.48, false, mats, 0.42, 0.1);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.02,
      midZ: 0.06,
      rearZ: -0.96,
      bottomY: 0.36,
      topY: 1.24,
      handleY: 1.08,
      halfW: W * 0.5,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.96, 1.32, W * 0.5 - 0.02, mats.darkTrim, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [-0.34, 1.04, frontFaceZ + 0.04],
      rearPos: [0.58, 0.72, rearFaceZ - 0.016],
      radius: 0.064,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 27. 포드 F-150 (Ford F-150)
//     — 대형 풀사이즈 픽업트럭 + C자형 LED 헤드램프 + 4도어 크루캡 + 개방형 대형 픽업 적재함
// ============================================================================
function buildFordF150(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 2.02;
  const wheelR = 0.44;
  const frontWZ = 1.82;
  const rearWZ = -1.72;
  const sillY = 0.3;

  // 하부 차체: 뒤쪽 적재함 구역(z = -0.96 ~ -2.76)은 y = 0.98(바닥 높이, 후륜 아치 위)로 낮춰 진짜 개방형 적재함 확보!
  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.84,
      frontZ: 2.84,
      sillY,
      rearBumperY: 0.38,
      frontChinY: 0.34,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.062,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.032,
      bevelThickness: 0.044,
      bevelSegments: 4,
      widthSteps: 6,
      noseTaper: 0.028,
      tailTaper: 0.012,
      noseRoundness: 0.04,
      tailRoundness: 0.018,
      sideBarrel: 0.018,
      hoodCrown: 0.025,
      upperProfile: [
        [2.84, 0.44],
        [2.82, 1.18],
        [2.72, 1.28],
        [1.42, 1.3],
        [-0.96, 1.3],
        [-1.02, 0.98],
        [-2.78, 0.98],
        [-2.84, 0.96],
        [-2.84, 0.42],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 개방형 대형 픽업 적재함(Cargo Bed): 좌·우 높은 측판 + 테일게이트 + 검은 베드라이너 바닥 + 상단 블랙 레일 캡
  const bedLen = 1.86;
  const bedCenterZ = -1.91;
  const bedWallH = 0.36;
  const bedWallY = 1.15;
  // 리브드 블랙 베드라이너 바닥
  tk.addBox(root, W - 0.18, 0.035, bedLen - 0.06, mats.darkTrim, [0, 1.0, bedCenterZ], [0, 0, 0], false);
  for (let gx = -0.74; gx <= 0.74; gx += 0.24) {
    tk.addBox(root, 0.05, 0.018, bedLen - 0.14, mats.panelLine, [gx, 1.022, bedCenterZ], [0, 0, 0], false);
  }
  // 좌·우 픽업 측벽 + 블랙 상단 캡
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.12, bedWallH, bedLen, mats.paint, [side * (W * 0.5 - 0.06), bedWallY, bedCenterZ]);
    tk.addBox(root, 0.13, 0.032, bedLen + 0.02, mats.darkTrim, [side * (W * 0.5 - 0.06), bedWallY + bedWallH * 0.5 + 0.014, bedCenterZ], [0, 0, 0], false);
    // 사이드 러닝보드 발판
    tk.addBox(root, 0.16, 0.045, 2.24, mats.darkTrim, [side * (W * 0.5 + 0.05), sillY + 0.02, 0.14]);
  }
  // 후면 테일게이트
  tk.addBox(root, W - 0.02, bedWallH + 0.02, 0.1, mats.paint, [0, bedWallY, -2.81]);
  tk.addBox(root, W, 0.036, 0.11, mats.darkTrim, [0, bedWallY + bedWallH * 0.5 + 0.018, -2.81], [0, 0, 0], false);
  // 캡 뒤 적재함 전면 벽
  tk.addBox(root, W - 0.14, bedWallH, 0.08, mats.darkTrim, [0, bedWallY, -1.0], [0, 0, 0], false);

  // 4도어 슈퍼크루 캡 그린하우스
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.44,
      baseFrontY: 1.29,
      roofProfile: [
        [0.86, 1.92],
        [-0.08, 1.95],
        [-0.94, 1.92],
      ],
      baseRearZ: -1.0,
      baseRearY: 1.29,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.34,
      roofRearW: W - 0.34,
      roofThickness: 0.058,
      roofCrownY: 0.026,
      glassCurveZ: 0.055,
      smooth: true,
      bPillarZ: 0.14,
      bPillarWidth: 0.095,
      cPillarBaseZ: -0.96,
      cPillarWidth: 0.18,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.3, W, sillY, 'offroad', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.062,
  });

  // 전면: 대형 수평 바 그릴 + F-150 상징 C자형(C-Clamp) 발광 LED 헤드램프!
  const frontFaceZ = 2.874;
  tk.addBox(root, 1.32, 0.52, 0.06, mats.grilleMesh, [0, 0.94, frontFaceZ - 0.008]);
  tk.addBox(root, 1.36, 0.055, 0.04, mats.chrome, [0, 1.06, frontFaceZ + 0.018], [0, 0, 0], false);
  tk.addBox(root, 1.36, 0.055, 0.04, mats.chrome, [0, 0.82, frontFaceZ + 0.018], [0, 0, 0], false);
  // 좌·우 C자형 LED 클램프 램프
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.32, 0.5, 0.06, mats.headlightBucket, [side * 0.81, 0.94, frontFaceZ - 0.008]);
    // 바깥 세로 줄
    tk.addBox(root, 0.038, 0.44, 0.026, mats.headlight, [side * 0.93, 0.94, frontFaceZ + 0.022], [0, 0, 0], false);
    // 위·아래 가로 팔 (C자 완성!)
    tk.addBox(root, 0.24, 0.036, 0.026, mats.headlight, [side * 0.82, 1.14, frontFaceZ + 0.022], [0, 0, 0], false);
    tk.addBox(root, 0.24, 0.036, 0.026, mats.headlight, [side * 0.82, 0.74, frontFaceZ + 0.022], [0, 0, 0], false);
    // 내부 상·하 듀얼 LED 프로젝터
    tk.addBox(root, 0.14, 0.11, 0.022, mats.headlight, [side * 0.8, 1.01, frontFaceZ + 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.14, 0.11, 0.022, mats.headlight, [side * 0.8, 0.86, frontFaceZ + 0.02], [0, 0, 0], false);
    // 범퍼 안개등
    tk.addBox(root, 0.14, 0.075, 0.024, mats.headlight, [side * 0.74, 0.52, frontFaceZ + 0.045], [0, 0, 0], false);
  }
  tk.addBox(root, W + 0.02, 0.26, 0.11, mats.chrome, [0, 0.54, frontFaceZ + 0.018]);
  tk.addBox(root, 0.94, 0.14, 0.06, mats.darkTrim, [0, 0.54, frontFaceZ + 0.056], [0, 0, 0], false);
  tk.addLicensePlate(root, frontFaceZ + 0.088, 0.54, true, mats, 0.42, 0.1);

  // 후면: 대형 C자형 수직 레드 테일램프 + 크롬 스텝 범퍼 + 테일게이트 핸들
  const rearFaceZ = -2.865;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.19, 0.48, 0.05, mats.taillightHousing, [side * 0.9, 1.02, rearFaceZ + 0.008]);
    tk.addBox(root, 0.036, 0.42, 0.026, mats.taillight, [side * 0.96, 1.02, rearFaceZ - 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.14, 0.036, 0.026, mats.taillight, [side * 0.89, 1.21, rearFaceZ - 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.14, 0.036, 0.026, mats.taillight, [side * 0.89, 0.83, rearFaceZ - 0.02], [0, 0, 0], false);
    tk.addBox(root, 0.09, 0.24, 0.022, mats.taillight, [side * 0.88, 1.02, rearFaceZ - 0.016], [0, 0, 0], false);
  }
  tk.addBox(root, W + 0.02, 0.22, 0.12, mats.chrome, [0, 0.48, rearFaceZ - 0.015]);
  tk.addBox(root, 0.72, 0.09, 0.06, mats.darkTrim, [0, 0.52, rearFaceZ - 0.055], [0, 0, 0], false);
  tk.addLicensePlate(root, rearFaceZ - 0.082, 0.48, false, mats, 0.42, 0.105);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.22,
      midZ: 0.12,
      rearZ: -0.92,
      bottomY: 0.4,
      topY: 1.28,
      handleY: 1.12,
      halfW: W * 0.5,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 1.18, 1.38, W * 0.5 - 0.02, mats.darkTrim, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.94, frontFaceZ + 0.042],
      rearPos: [0, 1.02, rearFaceZ - 0.014],
      radius: 0.088,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 28. 폭스바겐 ID. 버즈 (Volkswagen ID. Buzz)
//     — 아래 선명한 옐로우 + 위 화이트 V자 투톤 미니버스 + 대형 전면 엠블럼 + 슬라이딩 도어
// ============================================================================
function buildVWIDBuzz(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.98;
  const wheelR = 0.4;
  const frontWZ = 1.52;
  const rearWZ = -1.45;
  const sillY = 0.2;

  // 하부 컬러(옐로우) 차체: 벨트라인(y=1.06)까지 매끈한 미니버스 하부
  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.33,
      frontZ: 2.34,
      sillY,
      rearBumperY: 0.28,
      frontChinY: 0.25,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.055,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.044,
      bevelThickness: 0.06,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.045,
      tailTaper: 0.025,
      noseRoundness: 0.075,
      tailRoundness: 0.045,
      sideBarrel: 0.026,
      hoodCrown: 0.02,
      upperProfile: [
        [2.34, 0.34],
        [2.32, 0.88],
        [2.24, 1.06],
        [1.76, 1.15],
        [-2.24, 1.16],
        [-2.33, 1.08],
        [-2.33, 0.34],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 상단 화이트 투톤 루프 & 필러 그린하우스 (위 흰색, 아래 컬러!)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.84,
      baseFrontY: 1.14,
      roofProfile: [
        [1.24, 1.88],
        [0.0, 1.91],
        [-1.98, 1.89],
      ],
      baseRearZ: -2.28,
      baseRearY: 1.15,
      beltFrontW: W - 0.12,
      beltRearW: W - 0.14,
      roofFrontW: W - 0.3,
      roofRearW: W - 0.3,
      roofThickness: 0.064,
      roofCrownY: 0.032,
      glassCurveZ: 0.072,
      smooth: true,
      roofMat: mats.whiteTrim,
      aPillarMat: mats.whiteTrim,
      cPillarMat: mats.whiteTrim,
      bPillarZ: 0.36,
      bPillarWidth: 0.085,
      cPillarBaseZ: -0.96,
      cPillarWidth: 0.14,
      dPillarZ: -2.24,
      dPillarWidth: 0.22,
      hasRearSeats: true,
    },
    mats,
  );

  // ID. Buzz 핵심 시그니처: 전면 화이트 V자 투톤 패널 + 상단 화이트 투톤 벨트라인 + D필러 3줄 에어벤트!
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.88, 0.18);
  vShape.lineTo(0.88, 0.18);
  vShape.lineTo(0.74, -0.02);
  vShape.lineTo(0, -0.34);
  vShape.lineTo(-0.74, -0.02);
  vShape.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    bevelSegments: 2,
  });
  vGeo.translate(0, 0, -0.018);
  tk.ensureOutwardWinding(vGeo);
  vGeo.computeVertexNormals();
  tk.addMesh(root, vGeo, mats.whiteTrim, [0, 1.0, 2.375], [-0.14, 0, 0], false);

  // 측면 상단 화이트 투톤 숄더 스트립 & 슬라이딩 도어 레일 & D필러 3줄 가로 장식
  const halfW = W * 0.5;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.026, 0.13, 4.38, mats.whiteTrim, [side * (halfW + 0.005), 1.11, -0.04], [0, 0, 0], false);
    // 양쪽 슬라이딩 도어 가이드 레일
    tk.addBox(root, 0.024, 0.038, 1.18, mats.darkTrim, [side * (halfW + 0.012), 1.03, -1.62], [0, 0, 0], false);
    // D필러 3줄 레트로 화이트/블랙 루버 벤트 (T1 버스 오마주!)
    for (let v = 0; v < 3; v++) {
      tk.addBox(root, 0.032, 0.026, 0.24, mats.darkTrim, [side * (halfW - 0.1), 1.62 - v * 0.068, -2.02], [0, 0, 0], false);
    }
    // 미니밴 도어 라인 + 맞대기 손잡이
    const xl = side * (halfW + 0.015);
    tk.addBox(root, 0.014, 0.78, 0.012, mats.panelLine, [xl, 0.68, 1.38], [0, 0, 0], false);
    tk.addBox(root, 0.016, 0.78, 0.016, mats.panelLine, [xl, 0.68, 0.3], [0, 0, 0], false);
    tk.addBox(root, 0.016, 0.74, 0.016, mats.panelLine, [xl, 0.7, -0.96], [0, 0, 0], false);
    tk.addBox(root, 0.032, 0.036, 0.145, mats.paint, [side * (halfW + 0.026), 0.94, 0.46], [0, 0, 0], false);
    tk.addBox(root, 0.032, 0.036, 0.145, mats.paint, [side * (halfW + 0.026), 0.94, 0.12], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.25, W, sillY, 'ev9geo', mats);

  // 전면: 풀와이드 LED 라이트바 + 날렵한 LED 헤드램프 + 다이아몬드 하단 범퍼 그릴
  const frontFaceZ = 2.382;
  tk.addBox(root, W - 0.22, 0.026, 0.024, mats.headlight, [0, 0.96, frontFaceZ + 0.018], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.34, 0.1, 0.045, mats.headlightBucket, [side * 0.72, 0.96, frontFaceZ], [0, side * 0.14, 0]);
    tk.addBox(root, 0.28, 0.055, 0.024, mats.headlight, [side * 0.72, 0.96, frontFaceZ + 0.022], [0, side * 0.14, 0], false);
  }
  tk.addBox(root, 1.56, 0.28, 0.05, mats.grilleMesh, [0, 0.46, frontFaceZ - 0.004]);
  tk.addLicensePlate(root, frontFaceZ + 0.026, 0.46, true, mats, 0.44, 0.1);

  // 후면: 상단 화이트/하단 옐로우 투톤 + 풀와이드 슬림 레드 LED 테일램프 바
  const rearFaceZ = -2.37;
  tk.addBox(root, W - 0.14, 0.08, 0.042, mats.taillightHousing, [0, 1.05, rearFaceZ + 0.006], [0, 0, 0], false);
  tk.addBox(root, W - 0.16, 0.034, 0.024, mats.taillight, [0, 1.05, rearFaceZ - 0.016], [0, 0, 0], false);
  tk.addBox(root, W - 0.16, 0.16, 0.06, mats.darkTrim, [0, 0.34, rearFaceZ + 0.01]);
  tk.addLicensePlate(root, rearFaceZ - 0.018, 0.62, false, mats, 0.44, 0.105);

  tk.addWingMirrors(root, 1.38, 1.24, halfW - 0.02, mats.whiteTrim, mats);
  // ID. Buzz 특유의 대형 전면 엠블럼!
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.92, frontFaceZ + 0.034],
      frontTiltX: -0.14,
      rearPos: [0, 0.92, rearFaceZ - 0.014],
      radius: 0.125,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 29. 피아트 500 (Fiat 500 / 친퀘첸토)
//     — 작고 동글동글한 이탈리안 해치백 + 원형 헤드램프·보조등 + 전면 크롬 수염 바
// ============================================================================
function buildFiat500(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.63;
  const wheelR = 0.3;
  const frontWZ = 1.14;
  const rearWZ = -1.14;
  const sillY = 0.17;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -1.75,
      frontZ: 1.77,
      sillY,
      rearBumperY: 0.25,
      frontChinY: 0.23,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.05,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.05,
      bevelThickness: 0.072,
      bevelSegments: 6,
      widthSteps: 10,
      noseTaper: 0.085,
      tailTaper: 0.075,
      noseRoundness: 0.15,
      tailRoundness: 0.13,
      sideBarrel: 0.044,
      hoodCrown: 0.034,
      upperProfile: [
        [1.77, 0.32],
        [1.74, 0.66],
        [1.56, 0.86],
        [1.04, 0.95],
        [-1.24, 0.96],
        [-1.68, 0.88],
        [-1.75, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 동글동글한 아치형 500 그린하우스
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.04,
      baseFrontY: 0.94,
      roofProfile: [
        [0.54, 1.41],
        [-0.06, 1.48],
        [-0.76, 1.43],
        [-1.18, 1.32],
      ],
      baseRearZ: -1.58,
      baseRearY: 0.93,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.2,
      roofFrontW: W - 0.44,
      roofRearW: W - 0.46,
      roofThickness: 0.05,
      roofCrownY: 0.05,
      glassCurveZ: 0.09,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: -0.1,
      bPillarWidth: 0.07,
      cPillarBaseZ: -1.42,
      cPillarWidth: 0.16,
      sunroofInset: true,
      hasRearSeats: true,
    },
    mats,
  );

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.2, W, sillY, 'spoke10', mats);

  // 전면: 친퀘첸토 핵심 시그니처 — 크롬 수염 바 + 큰 원형 헤드램프 + 아래 작은 원형 보조등!
  const frontFaceZ = 1.81;
  // 크롬 수염(휘스커) 바
  tk.addBox(root, 0.72, 0.024, 0.03, mats.chrome, [0, 0.72, frontFaceZ - 0.01], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    // 메인 동그란 헤드램프
    const mainLamp = new THREE.Group();
    mainLamp.position.set(side * 0.54, 0.74, 1.72);
    mainLamp.rotation.set(0.24, side * 0.26, 0);
    const bezel = new THREE.TorusGeometry(0.118, 0.015, 10, 24);
    tk.addMesh(mainLamp, bezel, mats.chrome, [0, 0, 0.012], [0, 0, 0], false);
    const lens = new THREE.SphereGeometry(0.106, 16, 12);
    lens.scale(1, 1, 0.42);
    tk.addMesh(mainLamp, lens, mats.headlight, [0, 0, 0.01], [0, 0, 0], false);
    root.add(mainLamp);

    // 바로 아래 작은 원형 주간등/방향지시등
    const subLamp = new THREE.Group();
    subLamp.position.set(side * 0.49, 0.56, 1.77);
    subLamp.rotation.set(0.08, side * 0.2, 0);
    const subRing = new THREE.TorusGeometry(0.056, 0.011, 8, 18);
    tk.addMesh(subLamp, subRing, mats.chrome, [0, 0, 0.01], [0, 0, 0], false);
    const subCore = new THREE.SphereGeometry(0.048, 12, 10);
    subCore.scale(1, 1, 0.4);
    tk.addMesh(subLamp, subCore, mats.headlight, [0, 0, 0.008], [0, 0, 0], false);
    root.add(subLamp);
  }
  // 웃는 하단 공기흡입구 & 크롬 바
  tk.addBox(root, 0.94, 0.14, 0.05, mats.grilleMesh, [0, 0.34, frontFaceZ - 0.005]);
  tk.addBox(root, 0.98, 0.022, 0.03, mats.chrome, [0, 0.41, frontFaceZ + 0.015], [0, 0, 0], false);
  tk.addLicensePlate(root, frontFaceZ + 0.022, 0.45, true, mats, 0.38, 0.09);

  // 후면: 세로형 링 테일램프(안쪽 차체색 인서트) + 크롬 트렁크 바
  const rearFaceZ = -1.79;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.18, 0.28, 0.045, mats.chrome, [side * 0.62, 0.72, rearFaceZ + 0.02], [0, side * -0.18, 0], false);
    tk.addBox(root, 0.15, 0.24, 0.03, mats.taillight, [side * 0.62, 0.72, rearFaceZ + 0.004], [0, side * -0.18, 0], false);
    tk.addBox(root, 0.075, 0.13, 0.022, mats.paint, [side * 0.62, 0.72, rearFaceZ - 0.006], [0, side * -0.18, 0], false);
  }
  tk.addBox(root, 0.56, 0.032, 0.032, mats.chrome, [0, 0.66, rearFaceZ - 0.008], [0, 0, 0], false);
  tk.addBox(root, 0.94, 0.024, 0.03, mats.chrome, [0, 0.32, rearFaceZ - 0.006], [0, 0, 0], false);
  tk.addExhaustTips(root, [-0.46], rearFaceZ - 0.008, 0.24, 0.036, mats);
  tk.addLicensePlate(root, rearFaceZ - 0.015, 0.54, false, mats, 0.38, 0.095);

  tk.addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.76,
      midZ: -0.44,
      bottomY: 0.26,
      topY: 0.93,
      handleY: 0.81,
      halfW: W * 0.5,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.76, 0.99, W * 0.5 - 0.03, mats.chrome, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.72, frontFaceZ + 0.01],
      frontTiltX: -0.18,
      rearPos: [0, 0.78, rearFaceZ - 0.012],
      radius: 0.064,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 30. 시트로엥 2CV (Citroën 2CV)
//     — 우산처럼 둥글게 아치진 캔버스 지붕 + 차체 밖 독립형 전·후륜 펜더 + 독립 원형 헤드램프
// ============================================================================
function buildCitroen2CV(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const coreW = 1.24; // 좁은 중앙 보디 (양옆 독립 펜더가 밖으로 뚜렷하게 돌출!)
  const fullW = 1.54;
  const wheelR = 0.31;
  const frontWZ = 1.24;
  const rearWZ = -1.16;
  const sillY = 0.24;

  // 1. 좁은 중앙 본체 (경사진 클래식 보닛 + 둥근 패스트백 트렁크)
  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -1.86,
      frontZ: 1.88,
      sillY,
      rearBumperY: 0.3,
      frontChinY: 0.3,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR: wheelR * 0.75,
      archClearance: 0.03,
      width: coreW,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.038,
      bevelThickness: 0.052,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.24,
      tailTaper: 0.06,
      noseRoundness: 0.1,
      tailRoundness: 0.08,
      sideBarrel: 0.02,
      hoodCrown: 0.055,
      upperProfile: [
        [1.88, 0.42],
        [1.82, 0.76],
        [1.36, 0.9],
        [0.86, 0.98],
        [-1.34, 0.98],
        [-1.76, 0.84],
        [-1.86, 0.42],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 보닛 주름 리브 (2CV 상징 굴곡 보닛)
  for (let r = -2; r <= 2; r++) {
    tk.addBox(root, 0.026, 0.022, 0.86, mats.paint, [r * 0.14, 0.9 + (2 - Math.abs(r)) * 0.012, 1.32], [0.16, 0, 0], false);
  }

  // 2. 우산처럼 크게 아치진 캔버스 롤백 지붕 그린하우스!
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 0.88,
      baseFrontY: 0.97,
      roofProfile: [
        [0.54, 1.44],
        [0.02, 1.59],
        [-0.58, 1.56],
        [-1.18, 1.38],
        [-1.56, 1.12],
      ],
      baseRearZ: -1.78,
      baseRearY: 0.86,
      beltFrontW: coreW - 0.06,
      beltRearW: coreW - 0.08,
      roofFrontW: coreW - 0.18,
      roofRearW: coreW - 0.2,
      roofThickness: 0.056,
      roofCrownY: 0.06,
      glassCurveZ: 0.04,
      smooth: true,
      roofMat: mats.darkTrim, // 롤백 캔버스 천 지붕!
      bPillarZ: -0.02,
      bPillarWidth: 0.06,
      cPillarBaseZ: -0.94,
      cPillarWidth: 0.075,
      dPillarZ: -1.68,
      dPillarWidth: 0.11,
      hasRearSeats: true,
    },
    mats,
  );

  // 3. 차체 밖으로 뚜렷하게 튀어나온 2CV 독립형 전·후륜 펜더 (좌·우)!
  const makeStandaloneFender = (isFront: boolean): THREE.BufferGeometry => {
    const fShape = new THREE.Shape();
    if (isFront) {
      // 앞바퀴 위를 크게 감싸고 뒤쪽 도어 앞까지 흐르는 클래식 물결형 독립 프런트 펜더
      fShape.moveTo(frontWZ - 0.56, sillY + 0.06);
      fShape.lineTo(frontWZ - 0.36, sillY + 0.1);
      fShape.absarc(frontWZ, wheelR, wheelR + 0.06, Math.PI, 0.08, true);
      fShape.lineTo(frontWZ + 0.44, sillY + 0.14);
      fShape.lineTo(frontWZ + 0.42, sillY + 0.28);
      fShape.absarc(frontWZ, wheelR + 0.02, wheelR + 0.17, 0.12, Math.PI - 0.05, false);
      fShape.lineTo(frontWZ - 0.56, sillY + 0.16);
      fShape.closePath();
    } else {
      // 뒷바퀴 상단을 감싸는 2CV 특유의 반원형 독립 리어 펜더(세미 스커트)
      fShape.moveTo(rearWZ - 0.44, sillY + 0.12);
      fShape.lineTo(rearWZ + 0.42, sillY + 0.12);
      fShape.lineTo(rearWZ + 0.42, sillY + 0.26);
      fShape.absarc(rearWZ, wheelR + 0.01, wheelR + 0.16, 0.1, Math.PI - 0.1, false);
      fShape.lineTo(rearWZ - 0.44, sillY + 0.24);
      fShape.closePath();
    }
    const raw = new THREE.ExtrudeGeometry(fShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.022,
      bevelThickness: 0.028,
      curveSegments: 22,
    });
    raw.translate(0, 0, -0.11);
    raw.rotateY(-Math.PI / 2);
    return tk.finalizeBodyGeometry(raw, true);
  };

  const frontFenderGeo = makeStandaloneFender(true);
  const rearFenderGeo = makeStandaloneFender(false);
  for (const side of [-1, 1]) {
    tk.addMesh(root, frontFenderGeo, mats.paint, [side * (coreW * 0.5 + 0.07), 0, 0]);
    tk.addMesh(root, rearFenderGeo, mats.paint, [side * (coreW * 0.5 + 0.06), 0, 0]);
    // 좁은 스텝 러닝보드
    tk.addBox(root, 0.16, 0.036, 1.56, mats.darkTrim, [side * (coreW * 0.5 + 0.05), sillY + 0.06, 0.02], [0, 0, 0], false);
  }

  // 4. 바퀴 (가느다란 클래식 2CV 타이어, 독립 펜더 안쪽에 정교하게 위치)
  const trackHalf = fullW * 0.5 - 0.13;
  for (const wz of [frontWZ, rearWZ]) {
    const axleGeo = new THREE.CylinderGeometry(0.032, 0.032, trackHalf * 2, 10);
    axleGeo.rotateZ(Math.PI / 2);
    tk.addMesh(root, axleGeo, mats.darkTrim, [0, wheelR, wz], [0, 0, 0], false);
    for (const side of [-1, 1]) {
      const w = tk.createDetailedWheel(wheelR, 0.15, 'dish', mats);
      w.position.set(side * trackHalf, wheelR, wz);
      if (side < 0) w.rotation.y = Math.PI;
      root.add(w);
    }
  }

  // 5. 전면: 독립 버그아이 원형 헤드램프 + 램프 지지 크롬 바 + 좁은 세로 그릴 + 얇은 크롬 범퍼
  tk.addBox(root, 1.18, 0.022, 0.022, mats.chrome, [0, 0.78, 1.62], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    const pod = new THREE.Group();
    pod.position.set(side * 0.5, 0.84, 1.65);
    const bodyGeo = new THREE.SphereGeometry(0.105, 16, 12);
    bodyGeo.scale(1, 1, 1.35);
    tk.addMesh(pod, bodyGeo, mats.paint, [0, 0, -0.02]);
    const bezel = new THREE.TorusGeometry(0.102, 0.014, 8, 22);
    tk.addMesh(pod, bezel, mats.chrome, [0, 0, 0.07], [0, 0, 0], false);
    const lens = new THREE.SphereGeometry(0.095, 14, 10);
    lens.scale(1, 1, 0.35);
    tk.addMesh(pod, lens, mats.headlight, [0, 0, 0.072], [0, 0, 0], false);
    root.add(pod);
  }
  // 좁은 사다리꼴 2CV 전면 그릴
  tk.addBox(root, 0.54, 0.32, 0.045, mats.grilleMesh, [0, 0.6, 1.9]);
  tk.addBox(root, 0.58, 0.022, 0.03, mats.chrome, [0, 0.76, 1.915], [0, 0, 0], false);
  for (let i = 0; i < 4; i++) {
    tk.addBox(root, 0.5, 0.012, 0.018, mats.chrome, [0, 0.7 - i * 0.062, 1.922], [0, 0, 0], false);
  }
  tk.addBox(root, fullW - 0.16, 0.065, 0.06, mats.chrome, [0, 0.38, 1.96]);
  tk.addLicensePlate(root, 1.995, 0.38, true, mats, 0.36, 0.085);

  // 후면: 클래식 소형 사각/타원형 레드 테일램프 + 얇은 크롬 범퍼
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.07, 0.14, 0.045, mats.darkTrim, [side * 0.56, 0.56, -1.84], [0, 0, 0], false);
    tk.addBox(root, 0.055, 0.11, 0.022, mats.taillight, [side * 0.56, 0.56, -1.868], [0, 0, 0], false);
  }
  tk.addBox(root, fullW - 0.18, 0.065, 0.06, mats.chrome, [0, 0.38, -1.94]);
  tk.addLicensePlate(root, -1.89, 0.62, false, mats, 0.36, 0.09);

  tk.addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.72,
      midZ: -0.02,
      rearZ: -0.82,
      bottomY: 0.32,
      topY: 0.96,
      handleY: 0.86,
      halfW: coreW * 0.5,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.72, 1.04, coreW * 0.5 - 0.02, mats.chrome, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.62, 1.932],
      rearPos: [0, 0.8, -1.86],
      rearTiltX: 0.28,
      radius: 0.065,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 31. 쉐보레 콜벳 C8 스팅레이 (Chevrolet Corvette C8)
//     — 캡-포워드 미드십 슈퍼카 + 옆면 거대한 검은 부메랑 공기흡입구 + 유리 엔진 커버 + 4구 배기구
// ============================================================================
function buildCorvetteC8(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.93;
  const wheelR = 0.34;
  const frontWZ = 1.36;
  const rearWZ = -1.36;
  const sillY = 0.13;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.29,
      frontZ: 2.31,
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.15,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.032,
      bevelThickness: 0.044,
      bevelSegments: 4,
      widthSteps: 8,
      noseTaper: 0.13,
      tailTaper: 0.04,
      noseRoundness: 0.14,
      tailRoundness: 0.04,
      sideBarrel: 0.028,
      hoodCrown: 0.026,
      rearHaunch: 0.042,
      upperProfile: [
        [2.31, 0.28],
        [2.24, 0.52],
        [1.76, 0.72],
        [1.18, 0.8],
        [-0.36, 0.86],
        [-1.48, 0.92],
        [-2.24, 0.91],
        [-2.29, 0.78],
        [-2.29, 0.32],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 캡-포워드 전투기 캐노피 그린하우스 + 투명 리어 엔진 데크
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.24,
      baseFrontY: 0.79,
      roofProfile: [
        [0.42, 1.19],
        [-0.08, 1.21],
        [-0.56, 1.18],
      ],
      baseRearZ: -1.94,
      baseRearY: 0.92,
      beltFrontW: W - 0.24,
      beltRearW: W - 0.34,
      roofFrontW: W - 0.56,
      roofRearW: W - 0.62,
      roofThickness: 0.044,
      roofCrownY: 0.022,
      glassCurveZ: 0.08,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: -0.26,
      bPillarWidth: 0.07,
      cPillarBaseZ: -1.86,
      cPillarWidth: 0.16,
      hasRearSeats: false,
    },
    mats,
  );

  // 미드십 V8 레드 엔진 매니폴드 (유리 해치 안쪽으로 살짝 비침) + 플라잉 버트레스 벤트
  const v8RedMat = new THREE.MeshStandardMaterial({
    color: '#b91c1c',
    roughness: 0.35,
    metalness: 0.55,
  });
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.18, 0.08, 0.66, v8RedMat, [side * 0.19, 0.92, -1.16], [0, 0, 0], false);
    // C8 최대 시그니처: 옆면 도어 뒤 거대한 검은 부메랑 사이드 공기흡입구!
    tk.addBox(
      root,
      0.11,
      0.44,
      0.66,
      mats.darkTrim,
      [side * (W * 0.5 - 0.005), 0.57, -0.58],
      [0, side * 0.08, 0],
    );
    tk.addBox(
      root,
      0.08,
      0.34,
      0.52,
      mats.grilleMesh,
      [side * (W * 0.5 + 0.024), 0.57, -0.58],
      [0, side * 0.08, 0],
      false,
    );
    // 부메랑 인테이크 블레이드 트림 (상단에서 대각선으로 꺾이는 검은 블레이드)
    const bp1 = new THREE.Vector3(side * (W * 0.5 + 0.032), 0.84, -0.22);
    const bp2 = new THREE.Vector3(side * (W * 0.5 + 0.044), 0.58, -0.44);
    const bp3 = new THREE.Vector3(side * (W * 0.5 + 0.032), 0.32, -0.26);
    tk.addBeam(root, bp1, bp2, 0.042, 0.068, mats.darkTrim, false);
    tk.addBeam(root, bp2, bp3, 0.042, 0.068, mats.darkTrim, false);
  }

  // 저상형 리어 윙 스포일러
  tk.addBox(root, W - 0.2, 0.038, 0.2, mats.paint, [0, 0.98, -2.2], [0.08, 0, 0]);
  for (const sx of [-0.54, 0.54]) {
    tk.addBox(root, 0.045, 0.1, 0.14, mats.darkTrim, [sx, 0.93, -2.18], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.28, W, sillY, 'yspoke', mats);

  // 전면: 날카로운 C8 프런트 인테이크 + 쐐기형 LED 헤드램프 + 프런트 스플리터
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.34, 0.1, 0.28, mats.headlightBucket, [side * 0.64, 0.63, 1.98], [0.22, side * 0.24, 0]);
    tk.addBox(root, 0.28, 0.026, 0.026, mats.headlight, [side * 0.64, 0.63, 2.12], [0, side * 0.24, side * -0.14], false);
    tk.addBox(root, 0.62, 0.18, 0.08, mats.grilleMesh, [side * 0.52, 0.32, 2.25], [0, side * 0.14, 0]);
  }
  tk.addBox(root, W - 0.18, 0.036, 0.14, mats.darkTrim, [0, 0.18, 2.29]);
  tk.addLicensePlate(root, 2.34, 0.34, true, mats, 0.4, 0.09, -0.06);

  // 후면: 콜벳 C8 4구 각진 체크무늬 레드 LED 테일램프 + 4구 크롬 배기구
  const rearFaceZ = -2.315;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.52, 0.15, 0.045, mats.taillightHousing, [side * 0.64, 0.72, rearFaceZ + 0.01], [0, side * -0.08, 0]);
    for (const off of [0.54, 0.74]) {
      tk.addBox(root, 0.14, 0.028, 0.024, mats.taillight, [side * off, 0.75, rearFaceZ - 0.014], [0, side * -0.08, side * 0.22], false);
      tk.addBox(root, 0.14, 0.028, 0.024, mats.taillight, [side * off, 0.69, rearFaceZ - 0.014], [0, side * -0.08, side * -0.22], false);
    }
    // 리어 범퍼 수직 에어벤트
    tk.addBox(root, 0.16, 0.24, 0.04, mats.grilleMesh, [side * 0.78, 0.48, rearFaceZ + 0.01], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.24, 0.22, 0.07, mats.darkTrim, [0, 0.3, rearFaceZ + 0.01]);
  tk.addExhaustTips(root, [-0.72, -0.58, 0.58, 0.72], rearFaceZ - 0.016, 0.27, 0.042, mats);
  tk.addLicensePlate(root, rearFaceZ - 0.014, 0.56, false, mats, 0.4, 0.095);

  tk.addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.94,
      midZ: -0.24,
      bottomY: 0.24,
      topY: 0.82,
      handleY: 0.68,
      halfW: W * 0.5,
      flushHandles: true,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.86, 0.9, W * 0.5 - 0.04, mats.darkTrim, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.54, 2.24],
      frontTiltX: -0.55,
      rearPos: [0, 0.76, rearFaceZ - 0.014],
      radius: 0.068,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 32. 닛산 GT-R (Nissan GT-R R35)
//     — 근육질 와이드 쿠페 + 대형 리어 윙 + 뒷면 상징적인 동그란 발광 레드 테일램프 4개!
// ============================================================================
function buildNissanGTR(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.9;
  const wheelR = 0.35;
  const frontWZ = 1.4;
  const rearWZ = -1.38;
  const sillY = 0.15;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.33,
      frontZ: 2.34,
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.17,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.032,
      bevelThickness: 0.046,
      bevelSegments: 4,
      widthSteps: 8,
      noseTaper: 0.065,
      tailTaper: 0.04,
      noseRoundness: 0.075,
      tailRoundness: 0.045,
      sideBarrel: 0.026,
      hoodCrown: 0.026,
      rearHaunch: 0.036,
      upperProfile: [
        [2.34, 0.28],
        [2.3, 0.7],
        [2.06, 0.84],
        [1.06, 0.92],
        [-1.32, 0.96],
        [-2.28, 0.95],
        [-2.33, 0.86],
        [-2.33, 0.32],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // R35 각진 플로팅 A필러 스포츠 쿠페 그린하우스
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.08,
      baseFrontY: 0.91,
      roofProfile: [
        [0.42, 1.34],
        [-0.24, 1.36],
        [-0.94, 1.32],
      ],
      baseRearZ: -1.86,
      baseRearY: 0.95,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.2,
      roofFrontW: W - 0.44,
      roofRearW: W - 0.48,
      roofThickness: 0.046,
      roofCrownY: 0.022,
      glassCurveZ: 0.068,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: -0.22,
      bPillarWidth: 0.07,
      cPillarBaseZ: -1.68,
      cPillarWidth: 0.22,
      hasRearSeats: true,
    },
    mats,
  );

  // GT-R 대형 리어 윙 스포일러 + 보닛 NACA 덕트 + 프런트 펜더 사이드 벤트
  tk.addBox(root, W - 0.18, 0.044, 0.22, mats.paint, [0, 1.1, -2.14], [0.06, 0, 0]);
  for (const sx of [-0.66, 0.66]) {
    tk.addBox(root, 0.055, 0.15, 0.18, mats.paint, [sx, 1.02, -2.14]);
  }
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.16, 0.022, 0.24, mats.darkTrim, [side * 0.42, 0.895, 1.66], [0.1, 0, 0], false);
    tk.addBox(root, 0.036, 0.16, 0.22, mats.darkTrim, [side * (W * 0.5 + 0.006), 0.62, 0.86], [0, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.27, W, sillY, 'yspoke', mats);

  // 전면: V-모션 와이드 블랙 그릴 + 번개형 LED 헤드램프 + 프런트 립
  const frontFaceZ = 2.368;
  tk.addBox(root, 1.18, 0.42, 0.055, mats.grilleMesh, [0, 0.5, frontFaceZ - 0.008]);
  tk.addBox(root, 1.24, 0.036, 0.038, mats.darkTrim, [0, 0.6, frontFaceZ + 0.016], [0, 0, 0], false);
  // 크롬 V-모션 엣지
  const vpL1 = new THREE.Vector3(-0.46, 0.72, frontFaceZ + 0.018);
  const vpL2 = new THREE.Vector3(-0.34, 0.52, frontFaceZ + 0.018);
  const vpR1 = new THREE.Vector3(0.46, 0.72, frontFaceZ + 0.018);
  const vpR2 = new THREE.Vector3(0.34, 0.52, frontFaceZ + 0.018);
  tk.addBeam(root, vpL1, vpL2, 0.026, 0.024, mats.chrome, false);
  tk.addBeam(root, vpR1, vpR2, 0.026, 0.024, mats.chrome, false);
  tk.addBox(root, 0.68, 0.026, 0.024, mats.chrome, [0, 0.52, frontFaceZ + 0.018], [0, 0, 0], false);

  for (const side of [-1, 1]) {
    tk.addBox(root, 0.24, 0.15, 0.34, mats.headlightBucket, [side * 0.7, 0.72, 2.12], [0.2, side * 0.2, 0]);
    tk.addBox(root, 0.18, 0.028, 0.026, mats.headlight, [side * 0.7, 0.73, 2.28], [0, side * 0.2, side * -0.18], false);
    tk.addBox(root, 0.14, 0.06, 0.024, mats.headlight, [side * 0.68, 0.68, 2.29], [0, side * 0.2, 0], false);
    // 사이드 에어커튼
    tk.addBox(root, 0.26, 0.22, 0.045, mats.grilleMesh, [side * 0.74, 0.39, frontFaceZ - 0.012], [0, side * 0.12, 0], false);
  }
  tk.addBox(root, W - 0.14, 0.04, 0.1, mats.darkTrim, [0, 0.2, frontFaceZ + 0.01]);
  tk.addLicensePlate(root, frontFaceZ + 0.032, 0.42, true, mats, 0.42, 0.095);

  // 후면: GT-R 최대 상징 — 원형 발광 레드 링 테일램프 4구 (좌2·우2) + 대구경 4구 머플러!
  const rearFaceZ = -2.356;
  const tailRings: [number, number][] = [
    [-0.69, 0.105],
    [-0.43, 0.088],
    [0.43, 0.088],
    [0.69, 0.105],
  ];
  for (const [tx, tr] of tailRings) {
    const housing = new THREE.CylinderGeometry(tr + 0.016, tr + 0.018, 0.042, 24);
    housing.rotateX(Math.PI / 2);
    tk.addMesh(root, housing, mats.taillightHousing, [tx, 0.81, rearFaceZ + 0.008], [0, 0, 0], false);

    const glowRing = new THREE.TorusGeometry(tr * 0.84, 0.022, 10, 26);
    tk.addMesh(root, glowRing, mats.taillight, [tx, 0.81, rearFaceZ - 0.016], [0, 0, 0], false);

    const centerDot = new THREE.CylinderGeometry(tr * 0.34, tr * 0.34, 0.02, 16);
    centerDot.rotateX(Math.PI / 2);
    tk.addMesh(root, centerDot, mats.taillight, [tx, 0.81, rearFaceZ - 0.014], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.18, 0.24, 0.08, mats.darkTrim, [0, 0.31, rearFaceZ + 0.012]);
  tk.addExhaustTips(root, [-0.71, -0.54, 0.54, 0.71], rearFaceZ - 0.022, 0.27, 0.056, mats);
  tk.addLicensePlate(root, rearFaceZ - 0.014, 0.56, false, mats, 0.42, 0.1);

  tk.addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.86,
      midZ: -0.44,
      bottomY: 0.25,
      topY: 0.92,
      handleY: 0.82,
      halfW: W * 0.5,
      flushHandles: true,
      handleMat: mats.chrome,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.82, 0.97, W * 0.5 - 0.03, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.62, frontFaceZ + 0.036],
      rearPos: [0, 0.82, rearFaceZ - 0.014],
      radius: 0.066,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 33. 부가티 시롱 (Bugatti Chiron)
//     — 전면 말발굽 그릴 + 측면을 감싸는 거대한 은색 C자 라인 + 앞(블루)/뒤(블랙) 투톤 하이퍼카!
// ============================================================================
function buildBugattiChiron(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 2.04;
  const wheelR = 0.35;
  const frontWZ = 1.35;
  const rearWZ = -1.35;
  const sillY = 0.12;

  // 1. 시롱 투톤 차체: 버텍스 컬러로 C-라인 기준 앞(프렌치 블루) / 뒤(카본 블랙) 완벽 분할 (Z-fighting 0!)
  const twoToneMat = mats.paint.clone();
  twoToneMat.color.set('#ffffff');
  twoToneMat.vertexColors = true;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.25,
      frontZ: 2.26,
      sillY,
      rearBumperY: 0.22,
      frontChinY: 0.14,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.042,
      bevelThickness: 0.06,
      bevelSegments: 5,
      widthSteps: 10,
      noseTaper: 0.12,
      tailTaper: 0.05,
      noseRoundness: 0.14,
      tailRoundness: 0.07,
      sideBarrel: 0.038,
      hoodCrown: 0.032,
      rearHaunch: 0.048,
      upperProfile: [
        [2.26, 0.25],
        [2.18, 0.54],
        [1.64, 0.72],
        [1.02, 0.8],
        [-0.3, 0.85],
        [-1.46, 0.9],
        [-2.2, 0.87],
        [-2.25, 0.72],
        [-2.25, 0.3],
      ],
    },
    twoToneMat,
  );

  // 버텍스 컬러 할당 (C-라인 곡선 zSplit(y) 뒤쪽은 다크 카본 블랙, 앞쪽은 프렌치 레이싱 블루!)
  const posAttr = lower.geometry.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const blueCol = new THREE.Color(car.primaryColor);
  const darkCol = new THREE.Color(car.accentColor);
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    // 측면 C-아치의 뒤쪽 굽이 곡선
    const t = THREE.MathUtils.clamp((y - 0.16) / 0.74, 0, 1);
    const cSplitZ = -0.34 - Math.sin(t * Math.PI) * 0.24;
    const c = z >= cSplitZ ? blueCol : darkCol;
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  lower.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  root.add(lower);

  // 그린하우스 (다크 루프 + 중앙 은색 등뼈 핀)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.12,
      baseFrontY: 0.79,
      roofProfile: [
        [0.34, 1.19],
        [-0.18, 1.21],
        [-0.74, 1.16],
      ],
      baseRearZ: -1.96,
      baseRearY: 0.89,
      beltFrontW: W - 0.28,
      beltRearW: W - 0.38,
      roofFrontW: W - 0.62,
      roofRearW: W - 0.68,
      roofThickness: 0.044,
      roofCrownY: 0.028,
      glassCurveZ: 0.09,
      smooth: true,
      roofMat: mats.accent,
      aPillarMat: mats.chrome,
      cPillarMat: mats.accent,
      bPillarZ: -0.34,
      bPillarWidth: 0.065,
      cPillarBaseZ: -1.84,
      cPillarWidth: 0.18,
      hasRearSeats: false,
    },
    mats,
  );

  // 시롱 시그니처 1: 측면을 크게 감싸는 거대한 은색 C자 라인 (Bugatti Line) + 중앙 등뼈 크롬 스파인!
  for (const side of [-1, 1]) {
    const cPts = [
      new THREE.Vector3(side * (W * 0.5 - 0.34), 1.16, 0.36),
      new THREE.Vector3(side * (W * 0.5 - 0.14), 1.14, -0.24),
      new THREE.Vector3(side * (W * 0.5 + 0.025), 0.86, -0.58),
      new THREE.Vector3(side * (W * 0.5 + 0.032), 0.52, -0.62),
      new THREE.Vector3(side * (W * 0.5 + 0.018), 0.22, -0.34),
      new THREE.Vector3(side * (W * 0.5 + 0.008), 0.18, 0.44),
    ];
    const cCurve = new THREE.CatmullRomCurve3(cPts);
    const cTube = new THREE.TubeGeometry(cCurve, 40, 0.024, 10, false);
    tk.addMesh(root, cTube, mats.chrome, [0, 0, 0], [0, 0, 0], false);
    // C라인 안쪽 블랙 사이드 인테이크
    tk.addBox(root, 0.08, 0.44, 0.24, mats.grilleMesh, [side * (W * 0.5 - 0.02), 0.54, -0.44], [0, 0, 0], false);
  }
  // 지붕~엔진커버 중앙 은색 스파인
  tk.addBox(root, 0.028, 0.032, 2.36, mats.chrome, [0, 1.12, -0.84], [0.16, 0, 0], false);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.3, W, sillY, 'turbine', mats);

  // 시롱 시그니처 2: 전면 중앙 말발굽(Horseshoe) 크롬 그릴 + 좌우 4구 사각 쿼드 LED 헤드램프!
  const frontFaceZ = 2.275;
  const makeHorseshoe = (w: number, h: number) => {
    const hw = w * 0.5;
    const s = new THREE.Shape();
    s.moveTo(-hw, -h * 0.44);
    s.lineTo(-hw * 0.94, h * 0.12);
    s.absarc(0, h * 0.12, hw * 0.94, Math.PI, 0, true);
    s.lineTo(hw, -h * 0.44);
    s.quadraticCurveTo(0, -h * 0.56, -hw, -h * 0.44);
    s.closePath();
    return s;
  };
  const hsOuter = new THREE.ExtrudeGeometry(makeHorseshoe(0.56, 0.44), {
    depth: 0.048,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
    curveSegments: 22,
  });
  hsOuter.translate(0, 0, -0.024);
  tk.ensureOutwardWinding(hsOuter);
  hsOuter.computeVertexNormals();
  tk.addMesh(root, hsOuter, mats.chrome, [0, 0.42, frontFaceZ], [0, 0, 0], false);

  const hsInner = new THREE.ExtrudeGeometry(makeHorseshoe(0.47, 0.36), {
    depth: 0.052,
    bevelEnabled: false,
    curveSegments: 20,
  });
  hsInner.translate(0, 0, -0.024);
  tk.ensureOutwardWinding(hsInner);
  hsInner.computeVertexNormals();
  tk.addMesh(root, hsInner, mats.grilleMesh, [0, 0.42, frontFaceZ + 0.008], [0, 0, 0], false);

  // 좌·우 대형 인테이크 + 4구 사각 쿼드 LED 헤드램프
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.56, 0.24, 0.06, mats.grilleMesh, [side * 0.62, 0.34, frontFaceZ - 0.05], [0, side * 0.18, 0]);
    tk.addBox(root, 0.44, 0.095, 0.06, mats.headlightBucket, [side * 0.66, 0.58, frontFaceZ - 0.06], [0, side * 0.18, 0]);
    for (let q = 0; q < 4; q++) {
      tk.addBox(
        root,
        0.062,
        0.052,
        0.024,
        mats.headlight,
        [side * (0.5 + q * 0.095), 0.58, frontFaceZ - 0.025 - q * 0.018],
        [0, side * 0.18, 0],
        false,
      );
    }
  }

  // 후면: 시롱 초슬림 풀와이드 일자형 레드 LED 라이트바 + 리어 메쉬 + 리어 윙 + 4구 배기구
  const rearFaceZ = -2.278;
  tk.addBox(root, W - 0.22, 0.42, 0.055, mats.grilleMesh, [0, 0.58, rearFaceZ + 0.014]);
  tk.addBox(root, W - 0.2, 0.026, 0.028, mats.taillight, [0, 0.72, rearFaceZ - 0.016], [0, 0, 0], false);
  // 액티브 리어 윙
  tk.addBox(root, W - 0.44, 0.036, 0.24, mats.accent, [0, 0.94, -2.12], [0.1, 0, 0]);
  tk.addBox(root, W - 0.24, 0.18, 0.08, mats.darkTrim, [0, 0.24, rearFaceZ + 0.01]);
  tk.addExhaustTips(root, [-0.28, -0.14, 0.14, 0.28], rearFaceZ - 0.018, 0.24, 0.044, mats);

  tk.addWingMirrors(root, 0.76, 0.9, W * 0.5 - 0.05, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.62, frontFaceZ + 0.024],
      frontTiltX: -0.22,
      rearPos: [0, 0.81, rearFaceZ - 0.014],
      radius: 0.064,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 34. 롤스로이스 팬텀 (Rolls-Royce Phantom)
//     — 길고 높은 초호화 세단 + 거대한 세로 크롬 판테온 그릴 + 보닛 끝 '환희의 여신상'!
// ============================================================================
function buildRollsRoycePhantom(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 2.0;
  const wheelR = 0.4;
  const frontWZ = 1.76;
  const rearWZ = -1.72;
  const sillY = 0.2;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.82,
      frontZ: 2.84,
      sillY,
      rearBumperY: 0.28,
      frontChinY: 0.25,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.054,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.036,
      bevelThickness: 0.052,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.035,
      tailTaper: 0.055,
      noseRoundness: 0.045,
      tailRoundness: 0.075,
      sideBarrel: 0.024,
      hoodCrown: 0.024,
      upperProfile: [
        [2.84, 0.36],
        [2.82, 1.06],
        [2.76, 1.15],
        [0.96, 1.17],
        [-1.82, 1.14],
        [-2.74, 1.04],
        [-2.82, 0.9],
        [-2.82, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 위엄 있는 높고 긴 그린하우스 + 두꺼운 프라이버시 C필러 + 새틴 실버 투톤 보닛 인레이
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.0,
      baseFrontY: 1.16,
      roofProfile: [
        [0.44, 1.63],
        [-0.4, 1.65],
        [-1.44, 1.62],
      ],
      baseRearZ: -2.1,
      baseRearY: 1.13,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.2,
      roofFrontW: W - 0.4,
      roofRearW: W - 0.42,
      roofThickness: 0.058,
      roofCrownY: 0.026,
      glassCurveZ: 0.055,
      smooth: true,
      aPillarMat: mats.chrome,
      trimMat: mats.chrome,
      bPillarZ: -0.22,
      bPillarWidth: 0.095,
      cPillarBaseZ: -1.86,
      cPillarWidth: 0.42, // 롤스로이스 특유의 두꺼운 프라이버시 C필러!
      hasRearSeats: true,
    },
    mats,
  );

  // 비스포크 새틴 실버 투톤 보닛 상판
  tk.addBox(root, 1.24, 0.024, 1.76, mats.alloy, [0, 1.175, 1.88], [-0.01, 0, 0], false);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.26, W, sillY, 'dish', mats);

  // 팬텀 코치 도어(중앙에서 맞닿는 크롬 손잡이!) + 측면 크롬 웨이스트·로커 몰딩
  const halfW = W * 0.5;
  for (const side of [-1, 1]) {
    const xl = side * (halfW + 0.016);
    tk.addBox(root, 0.014, 0.84, 0.012, mats.panelLine, [xl, 0.72, 0.94], [0, 0, 0], false);
    tk.addBox(root, 0.014, 0.84, 0.012, mats.panelLine, [xl, 0.72, -0.24], [0, 0, 0], false);
    tk.addBox(root, 0.014, 0.8, 0.012, mats.panelLine, [xl, 0.74, -1.44], [0, 0, 0], false);
    // 코치 도어 맞대기 크롬 핸들 (앞문 뒤쪽 + 뒷문 앞쪽이 중앙에서 마주봄!)
    tk.addBox(root, 0.036, 0.036, 0.16, mats.chrome, [side * (halfW + 0.028), 1.02, -0.06], [0, 0, 0], false);
    tk.addBox(root, 0.036, 0.036, 0.16, mats.chrome, [side * (halfW + 0.028), 1.02, -0.42], [0, 0, 0], false);
    tk.addBox(root, 0.024, 0.03, 2.54, mats.chrome, [side * (halfW + 0.01), sillY + 0.06, 0.02], [0, 0, 0], false);
  }

  // 전면: 롤스로이스 핵심 시그니처 — 거대한 세로 크롬 판테온 그릴 + 보닛 끝 '환희의 여신상'!
  const frontFaceZ = 2.875;
  // 판테온 신전 크롬 외곽 프레임 + 상단 페디먼트
  tk.addBox(root, 0.92, 0.74, 0.075, mats.chrome, [0, 0.82, frontFaceZ]);
  tk.addBox(root, 0.82, 0.64, 0.065, mats.grilleMesh, [0, 0.81, frontFaceZ + 0.012], [0, 0, 0], false);
  // 13개의 수직 판테온 크롬 바(기둥)
  for (let i = -6; i <= 6; i++) {
    tk.addBox(root, 0.02, 0.64, 0.032, mats.chrome, [i * 0.062, 0.81, frontFaceZ + 0.036], [0, 0, 0], false);
  }
  // 환희의 여신상 (Spirit of Ecstasy) 은빛 조각상 (판테온 그릴 최상단!)
  const spirit = new THREE.Group();
  spirit.position.set(0, 1.2, frontFaceZ - 0.01);
  // 원형 받침대
  const ped = new THREE.CylinderGeometry(0.036, 0.044, 0.03, 14);
  tk.addMesh(spirit, ped, mats.chrome, [0, 0.015, 0], [0, 0, 0], false);
  // 앞으로 숙인 여신 몸통 & 머리
  const torso = new THREE.CylinderGeometry(0.012, 0.02, 0.095, 10);
  tk.addMesh(spirit, torso, mats.chrome, [0, 0.072, 0.014], [0.34, 0, 0], false);
  tk.addMesh(spirit, new THREE.SphereGeometry(0.016, 10, 8), mats.chrome, [0, 0.122, 0.03], [0, 0, 0], false);
  // 뒤로 펼쳐진 날개(드레스 자락) 좌·우
  for (const side of [-1, 1]) {
    tk.addBox(spirit, 0.01, 0.056, 0.095, mats.chrome, [side * 0.022, 0.092, -0.022], [0.22, side * 0.24, side * -0.18], false);
  }
  root.add(spirit);

  // 직사각형 레이저 LED 헤드램프 (화이트 사각 링 DRL)
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.4, 0.16, 0.055, mats.headlightBucket, [side * 0.72, 0.96, frontFaceZ - 0.012]);
    tk.addBox(root, 0.36, 0.022, 0.024, mats.headlight, [side * 0.72, 1.02, frontFaceZ + 0.016], [0, 0, 0], false);
    tk.addBox(root, 0.36, 0.022, 0.024, mats.headlight, [side * 0.72, 0.9, frontFaceZ + 0.016], [0, 0, 0], false);
    tk.addBox(root, 0.022, 0.12, 0.024, mats.headlight, [side * 0.9, 0.96, frontFaceZ + 0.016], [0, 0, 0], false);
    tk.addBox(root, 0.022, 0.12, 0.024, mats.headlight, [side * 0.54, 0.96, frontFaceZ + 0.016], [0, 0, 0], false);
    tk.addBox(root, 0.12, 0.065, 0.02, mats.headlight, [side * 0.72, 0.96, frontFaceZ + 0.014], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.16, 0.16, 0.06, mats.grilleMesh, [0, 0.36, frontFaceZ - 0.01]);
  tk.addBox(root, W - 0.14, 0.028, 0.04, mats.chrome, [0, 0.44, frontFaceZ + 0.015], [0, 0, 0], false);
  tk.addLicensePlate(root, frontFaceZ + 0.038, 0.36, true, mats, 0.46, 0.1);

  // 후면: 보석형 크롬 테두리 수직 레드 테일램프 + 듀얼 사각 크롬 배기구
  const rearFaceZ = -2.852;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.2, 0.28, 0.048, mats.chrome, [side * 0.78, 0.84, rearFaceZ + 0.01], [0, side * -0.1, 0]);
    tk.addBox(root, 0.15, 0.22, 0.026, mats.taillight, [side * 0.78, 0.84, rearFaceZ - 0.014], [0, side * -0.1, 0], false);
  }
  tk.addBox(root, W - 0.24, 0.032, 0.04, mats.chrome, [0, 0.4, rearFaceZ - 0.008], [0, 0, 0], false);
  tk.addExhaustTips(root, [-0.64, 0.64], rearFaceZ - 0.012, 0.31, 0.048, mats, 1.9);
  tk.addLicensePlate(root, rearFaceZ - 0.016, 0.74, false, mats, 0.46, 0.105);

  tk.addWingMirrors(root, 0.86, 1.24, halfW - 0.02, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 1.13, frontFaceZ + 0.042],
      rearPos: [0, 0.92, rearFaceZ - 0.014],
      radius: 0.064,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 35. 람보르기니 쿤타치 (Lamborghini Countach)
//     — 80년대 극단적 평면 쐐기 슈퍼카 + 측면 박스 에어 스쿱 + 시저 도어 라인 + V자 대형 리어 윙!
// ============================================================================
function buildCountach(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 2.0;
  const wheelR = 0.34;
  const frontWZ = 1.24;
  const rearWZ = -1.24;
  const sillY = 0.12;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.08,
      frontZ: 2.09,
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.16,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.046,
      trapezoidArches: true,
      width: W,
      smooth: false,
      splineUpper: false,
      bevelSize: 0.016,
      bevelThickness: 0.02,
      bevelSegments: 2,
      widthSteps: 2,
      noseTaper: 0.06,
      tailTaper: 0.015,
      noseRoundness: 0.0,
      tailRoundness: 0.0,
      sideBarrel: 0.0,
      hoodCrown: 0.0,
      upperProfile: [
        [2.09, 0.28],
        [2.05, 0.44],
        [1.16, 0.72],
        [-1.38, 0.82],
        [-2.06, 0.82],
        [-2.08, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 극단적 평면 쐐기 그린하우스 (앞유리 각도가 보닛과 거의 일직선!)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 1.18,
      baseFrontY: 0.72,
      roofProfile: [
        [0.24, 1.07],
        [-0.5, 1.07],
      ],
      baseRearZ: -1.66,
      baseRearY: 0.82,
      beltFrontW: W - 0.34,
      beltRearW: W - 0.38,
      roofFrontW: W - 0.72,
      roofRearW: W - 0.74,
      roofThickness: 0.04,
      roofCrownY: 0.0,
      glassCurveZ: 0.0,
      smooth: false,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: -0.34,
      bPillarWidth: 0.065,
      cPillarBaseZ: -1.56,
      cPillarWidth: 0.24,
      hasRearSeats: false,
    },
    mats,
  );

  // 쿤타치 시그니처 1: 숄더 위 박스형 에어 스쿱(귀) + 측면 대형 NACA 덕트 + 위로 열리는 시저 도어 대각선 파팅 라인!
  const halfW = W * 0.5;
  for (const side of [-1, 1]) {
    // 숄더 위 각진 에어 스쿱 박스
    tk.addBox(root, 0.26, 0.16, 0.58, mats.paint, [side * 0.72, 0.9, -0.74]);
    tk.addBox(root, 0.2, 0.12, 0.05, mats.grilleMesh, [side * 0.72, 0.9, -0.44], [0, 0, 0], false);
    // 측면 대형 NACA 공기흡입구
    tk.addBox(root, 0.05, 0.22, 0.56, mats.darkTrim, [side * (halfW - 0.005), 0.54, -0.52], [0, side * 0.06, 0]);
    // 시저 도어 (위로 열리는 문) 대각선 앞쪽 힌지 라인 & 도어 윤곽 강조
    const s1 = new THREE.Vector3(side * (halfW + 0.012), 0.24, 0.76);
    const s2 = new THREE.Vector3(side * (halfW + 0.012), 0.74, 0.92);
    tk.addBeam(root, s1, s2, 0.018, 0.018, mats.panelLine, false);
    tk.addBox(root, 0.018, 0.52, 0.016, mats.panelLine, [side * (halfW + 0.012), 0.5, -0.26], [0, 0, 0], false);
    tk.addBox(root, 0.018, 0.016, 1.04, mats.panelLine, [side * (halfW + 0.012), 0.24, 0.25], [0, 0, 0], false);
    // 쿤타치 특유의 분할형 사이드 윈도우 가로 바
    tk.addBox(root, 0.025, 0.024, 0.9, mats.windowTrim, [side * (halfW - 0.2), 0.85, 0.24], [0, 0, 0], false);
  }

  // 쿤타치 시그니처 2: 거대한 80년대 V자형 대형 리어 윙 스포일러!
  tk.addBox(root, W - 0.14, 0.042, 0.28, mats.paint, [0, 1.15, -1.94], [0.06, 0, 0]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.04, 0.14, 0.3, mats.paint, [side * (W * 0.5 - 0.07), 1.12, -1.94]);
    const p1 = new THREE.Vector3(side * 0.26, 0.82, -1.88);
    const p2 = new THREE.Vector3(side * 0.52, 1.14, -1.94);
    tk.addBeam(root, p1, p2, 0.055, 0.16, mats.paint);
  }
  // 후면 V12 엔진 루버 데크
  for (let i = 0; i < 4; i++) {
    tk.addBox(root, 0.9, 0.022, 0.18, mats.darkTrim, [0, 0.98 - i * 0.04, -0.86 - i * 0.24], [0.1, 0, 0], false);
  }

  // 사다리꼴 와이드 펜더 플레어(차체색!) + 클래식 5홀 텔레폰 다이얼 휠
  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.32, W, sillY, 'star5', mats, {
    archCladdingMat: mats.paint,
    archClearance: 0.046,
    trapezoidCladding: true,
  });

  // 전면: 팝업 헤드램프 절개선 + 하단 매립형 사각 안개등/주간등 + 와이드 블랙 프런트 립
  for (const side of [-1, 1]) {
    // 팝업 헤드램프 뚜껑 라인
    tk.addBox(root, 0.34, 0.014, 0.26, mats.panelLine, [side * 0.62, 0.54, 1.76], [0.28, 0, 0], false);
    // 앞코 사각 발광 드라이빙 램프
    tk.addBox(root, 0.32, 0.085, 0.04, mats.headlight, [side * 0.62, 0.36, 2.09], [0, 0, 0], false);
    tk.addBox(root, 0.12, 0.085, 0.04, mats.amberLight, [side * 0.84, 0.36, 2.08], [0, 0, 0], false);
  }
  tk.addBox(root, 0.86, 0.1, 0.05, mats.grilleMesh, [0, 0.24, 2.09]);
  tk.addBox(root, W - 0.12, 0.045, 0.1, mats.darkTrim, [0, 0.17, 2.1]);

  // 후면: 쿤타치 사다리꼴 3색(레드/앰버/화이트) 테일램프 + 블랙 리어 그릴 + 4구 원형 배기구!
  const rearFaceZ = -2.1;
  tk.addBox(root, W - 0.16, 0.3, 0.05, mats.grilleMesh, [0, 0.64, rearFaceZ + 0.01]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.26, 0.16, 0.03, mats.taillight, [side * 0.68, 0.66, rearFaceZ - 0.016], [0, 0, 0], false);
    tk.addBox(root, 0.12, 0.16, 0.03, mats.amberLight, [side * 0.87, 0.66, rearFaceZ - 0.016], [0, 0, 0], false);
    tk.addBox(root, 0.08, 0.16, 0.03, mats.headlight, [side * 0.5, 0.66, rearFaceZ - 0.016], [0, 0, 0], false);
  }
  tk.addBox(root, W - 0.18, 0.18, 0.07, mats.darkTrim, [0, 0.3, rearFaceZ + 0.008]);
  tk.addExhaustTips(root, [-0.56, -0.44, 0.44, 0.56], rearFaceZ - 0.022, 0.28, 0.04, mats);
  tk.addLicensePlate(root, rearFaceZ - 0.02, 0.62, false, mats, 0.4, 0.095);

  tk.addWingMirrors(root, 0.72, 0.83, halfW - 0.05, mats.paint, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.47, 1.98],
      frontTiltX: -1.15,
      rearPos: [0, 0.78, rearFaceZ - 0.012],
      radius: 0.062,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 36. 스마트 포투 (smart fortwo)
//     — 아주 짧은 2인승 초소형차 + 뒷바퀴가 차체 맨 끝에 바짝 붙은 비례 + 트리디온 세이프티 셀!
// ============================================================================
function buildSmartFortwo(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.66;
  const wheelR = 0.3;
  const frontWZ = 0.92;
  const rearWZ = -0.94; // 뒷바퀴가 차체 맨 끝(rearZ=-1.33)에 바짝 붙음!
  const sillY = 0.18;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -1.33,
      frontZ: 1.35,
      sillY,
      rearBumperY: 0.26,
      frontChinY: 0.24,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.044,
      bevelThickness: 0.06,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.06,
      tailTaper: 0.04,
      noseRoundness: 0.09,
      tailRoundness: 0.06,
      sideBarrel: 0.036,
      hoodCrown: 0.024,
      upperProfile: [
        [1.35, 0.32],
        [1.32, 0.72],
        [1.16, 0.9],
        [0.72, 0.99],
        [-1.12, 1.02],
        [-1.31, 0.94],
        [-1.33, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 키 크고 초짧은 2인승 그린하우스 + 대비 색상 트리디온 세이프티 셀(다크 아치 프레임!)
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 0.74,
      baseFrontY: 0.98,
      roofProfile: [
        [0.34, 1.51],
        [-0.36, 1.54],
        [-1.04, 1.49],
      ],
      baseRearZ: -1.25,
      baseRearY: 1.0,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.36,
      roofRearW: W - 0.36,
      roofThickness: 0.056,
      roofCrownY: 0.034,
      glassCurveZ: 0.065,
      smooth: true,
      roofMat: mats.accent,
      aPillarMat: mats.accent,
      cPillarMat: mats.accent,
      cPillarBaseZ: -0.96,
      cPillarWidth: 0.32, // 두꺼운 트리디온 세이프티 셀 C필러!
      hasRearSeats: false,
    },
    mats,
  );

  // 트리디온 세이프티 셀 측면 아치 하부 빔 (B/C필러에서 로커 실로 이어지는 대비색 쉘!)
  const halfW = W * 0.5;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.036, 0.13, 1.24, mats.accent, [side * (halfW + 0.008), sillY + 0.06, -0.02], [0, 0, 0], false);
    tk.addBox(root, 0.04, 0.56, 0.24, mats.accent, [side * (halfW - 0.015), 0.74, -0.66], [-0.14, 0, 0], false);
  }

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.21, W, sillY, 'yspoke', mats);

  // 전면: 귀엽고 웃는 허니콤 그릴 + 큰 마름모 원형 LED 헤드램프
  const frontFaceZ = 1.388;
  tk.addBox(root, 1.08, 0.26, 0.05, mats.grilleMesh, [0, 0.52, frontFaceZ - 0.005]);
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.28, 0.22, 0.055, mats.headlightBucket, [side * 0.56, 0.78, frontFaceZ - 0.045], [0.16, side * 0.24, 0]);
    const uDrl = new THREE.TorusGeometry(0.072, 0.014, 8, 20);
    tk.addMesh(root, uDrl, mats.headlight, [side * 0.56, 0.78, frontFaceZ - 0.015], [0.16, side * 0.24, 0], false);
    tk.addMesh(root, new THREE.SphereGeometry(0.042, 12, 10), mats.headlight, [side * 0.56, 0.78, frontFaceZ - 0.015], [0, 0, 0], false);
  }
  tk.addLicensePlate(root, frontFaceZ + 0.028, 0.42, true, mats, 0.38, 0.09);

  // 후면: 사각 링 발광 레드 테일램프 (수직 끝단 코너)
  const rearFaceZ = -1.368;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.24, 0.24, 0.05, mats.taillightHousing, [side * 0.62, 0.8, rearFaceZ + 0.01], [0, side * -0.1, 0]);
    tk.addBox(root, 0.18, 0.18, 0.026, mats.taillight, [side * 0.62, 0.8, rearFaceZ - 0.016], [0, side * -0.1, 0], false);
    tk.addBox(root, 0.09, 0.09, 0.02, mats.headlight, [side * 0.62, 0.8, rearFaceZ - 0.022], [0, side * -0.1, 0], false);
  }
  tk.addBox(root, W - 0.24, 0.16, 0.06, mats.darkTrim, [0, 0.32, rearFaceZ + 0.01]);
  tk.addLicensePlate(root, rearFaceZ - 0.018, 0.58, false, mats, 0.38, 0.095);

  tk.addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.52,
      midZ: -0.52,
      bottomY: 0.28,
      topY: 0.98,
      handleY: 0.86,
      halfW,
      handleMat: mats.darkTrim,
    },
    mats,
  );
  tk.addWingMirrors(root, 0.54, 1.06, halfW - 0.03, mats.accent, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.72, frontFaceZ + 0.01],
      frontTiltX: -0.22,
      rearPos: [0, 0.84, rearFaceZ - 0.014],
      radius: 0.062,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 37. 메르세데스-벤츠 300SL 걸윙 (Mercedes-Benz 300SL Gullwing)
//     — 유려한 클래식 곡선 쿠페 + 측면 크롬 에어 벤트 + 휠 아치 눈썹 핀 + 지붕 중앙까지 이어지는 걸윙 도어 라인!
// ============================================================================
function buildMB300SL(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
) {
  const W = 1.79;
  const wheelR = 0.33;
  const frontWZ = 1.24;
  const rearWZ = -1.18;
  const sillY = 0.17;

  const lower = tk.createLowerBodyWithArches(
    {
      rearZ: -2.22,
      frontZ: 2.24,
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
      bevelSize: 0.05,
      bevelThickness: 0.072,
      bevelSegments: 6,
      widthSteps: 10,
      noseTaper: 0.13,
      tailTaper: 0.14,
      noseRoundness: 0.18,
      tailRoundness: 0.18,
      sideBarrel: 0.044,
      hoodCrown: 0.044,
      rearHaunch: 0.035,
      upperProfile: [
        [2.24, 0.34],
        [2.16, 0.66],
        [1.76, 0.82],
        [0.86, 0.89],
        [-0.96, 0.89],
        [-1.68, 0.84],
        [-2.14, 0.68],
        [-2.22, 0.36],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 클래식 1954 버블 패스트백 그린하우스
  tk.addGreenhouse(
    root,
    {
      baseFrontZ: 0.84,
      baseFrontY: 0.88,
      roofProfile: [
        [0.28, 1.25],
        [-0.26, 1.3],
        [-0.86, 1.23],
        [-1.32, 1.07],
      ],
      baseRearZ: -1.86,
      baseRearY: 0.84,
      beltFrontW: W - 0.24,
      beltRearW: W - 0.3,
      roofFrontW: W - 0.56,
      roofRearW: W - 0.6,
      roofThickness: 0.048,
      roofCrownY: 0.054,
      glassCurveZ: 0.11,
      smooth: true,
      trimMat: mats.chrome,
      cPillarBaseZ: -1.6,
      cPillarWidth: 0.15,
      hasRearSeats: false,
    },
    mats,
  );

  // 300SL 핵심 시그니처들:
  // 1) 보닛 위 Twin Power Bulges (파워 벌지)
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.24, 0.038, 0.96, mats.paint, [side * 0.32, 0.88, 1.38], [0.06, 0, 0], false);
  }
  // 2) 측면 프런트 펜더 2줄 크롬 에어 벤트 + 전·후륜 휠아치 위 눈썹(Eyebrow) 핀!
  const halfW = W * 0.5;
  for (const side of [-1, 1]) {
    // 측면 에어 벤트 (검은 구멍 + 2줄 크롬 핀)
    tk.addBox(root, 0.04, 0.14, 0.32, mats.grilleMesh, [side * (halfW + 0.008), 0.66, 0.72], [0, 0, 0], false);
    tk.addBox(root, 0.052, 0.018, 0.36, mats.chrome, [side * (halfW + 0.014), 0.69, 0.7], [0, 0, 0], false);
    tk.addBox(root, 0.052, 0.018, 0.34, mats.chrome, [side * (halfW + 0.014), 0.63, 0.7], [0, 0, 0], false);
    // 휠 아치 위 아이코닉 눈썹(Eyebrow) 핀!
    tk.addBox(root, 0.075, 0.028, 0.74, mats.paint, [side * (halfW + 0.025), 0.72, frontWZ], [0, 0, 0], false);
    tk.addBox(root, 0.075, 0.028, 0.72, mats.paint, [side * (halfW + 0.025), 0.72, rearWZ], [0, 0, 0], false);

    // 3) 지붕 중앙까지 이어지는 갈매기 날개(걸윙) 도어 파팅 라인! (높은 실 y=0.46 ~ 지붕 중앙 y=1.34)
    const xl = side * (halfW + 0.016);
    tk.addBox(root, 0.014, 0.42, 0.012, mats.panelLine, [xl, 0.67, 0.5], [0, 0, 0], false);
    tk.addBox(root, 0.014, 0.42, 0.012, mats.panelLine, [xl, 0.67, -0.52], [0, 0, 0], false);
    tk.addBox(root, 0.014, 0.012, 1.04, mats.panelLine, [xl, 0.46, -0.01], [0, 0, 0], false);
    // 지붕 위 걸윙 도어 힌지 절개선 (지붕 중앙을 가로질러 창문 상단으로 연결)
    tk.addBox(root, 0.56, 0.016, 0.014, mats.panelLine, [side * 0.28, 1.335, 0.22], [0, 0, side * -0.14], false);
    tk.addBox(root, 0.56, 0.016, 0.014, mats.panelLine, [side * 0.28, 1.325, -0.64], [0, 0, side * -0.14], false);
    // 플러시 크롬 도어 핸들
    tk.addBox(root, 0.022, 0.026, 0.14, mats.chrome, [side * (halfW + 0.02), 0.83, -0.34], [0, 0, 0], false);
  }
  // 지붕 중앙 세로 걸윙 힌지 척추선
  tk.addBox(root, 0.022, 0.018, 0.9, mats.chrome, [0, 1.348, -0.21], [0, 0, 0], false);

  tk.addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.2, W, sillY, 'dish', mats);

  // 전면: 넓은 타원형 클래식 그릴 + 가로 크롬 바 + 대형 중앙 벤츠 삼각별 + 원형 클래식 헤드램프!
  const frontFaceZ = 2.245;
  const grilleGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.05, 22);
  grilleGeo.rotateX(Math.PI / 2);
  grilleGeo.scale(3.4, 1, 1);
  tk.addMesh(root, grilleGeo, mats.grilleMesh, [0, 0.56, frontFaceZ - 0.01], [0, 0, 0], false);
  const grilleRim = new THREE.TorusGeometry(0.14, 0.016, 10, 28);
  grilleRim.scale(3.4, 1, 1);
  tk.addMesh(root, grilleRim, mats.chrome, [0, 0.56, frontFaceZ + 0.015], [0, 0, 0], false);
  // 중앙 가로 크롬 바
  tk.addBox(root, 0.94, 0.036, 0.036, mats.chrome, [0, 0.56, frontFaceZ + 0.02], [0, 0, 0], false);

  for (const side of [-1, 1]) {
    const lamp = new THREE.Group();
    lamp.position.set(side * 0.62, 0.69, 2.02);
    lamp.rotation.set(0.18, side * 0.24, 0);
    const ring = new THREE.TorusGeometry(0.115, 0.016, 10, 24);
    tk.addMesh(lamp, ring, mats.chrome, [0, 0, 0.012], [0, 0, 0], false);
    const lens = new THREE.SphereGeometry(0.105, 16, 12);
    lens.scale(1, 1, 0.4);
    tk.addMesh(lamp, lens, mats.headlight, [0, 0, 0.01], [0, 0, 0], false);
    root.add(lamp);
  }
  tk.addBox(root, W - 0.18, 0.072, 0.08, mats.chrome, [0, 0.36, frontFaceZ + 0.035]);
  tk.addLicensePlate(root, frontFaceZ + 0.08, 0.34, true, mats, 0.38, 0.09);

  // 후면: 둥근 클래식 테일 + 크롬 베젤 타원형 레드 테일램프 + 크롬 범퍼 + 듀얼 머플러
  const rearFaceZ = -2.23;
  for (const side of [-1, 1]) {
    tk.addBox(root, 0.18, 0.12, 0.045, mats.chrome, [side * 0.64, 0.65, rearFaceZ + 0.08], [0, side * -0.26, 0], false);
    tk.addBox(root, 0.14, 0.088, 0.026, mats.taillight, [side * 0.64, 0.65, rearFaceZ + 0.056], [0, side * -0.26, 0], false);
  }
  tk.addBox(root, W - 0.2, 0.072, 0.08, mats.chrome, [0, 0.36, rearFaceZ - 0.015]);
  tk.addExhaustTips(root, [-0.54, -0.44], rearFaceZ - 0.02, 0.24, 0.032, mats);
  tk.addLicensePlate(root, rearFaceZ - 0.01, 0.56, false, mats, 0.38, 0.095);

  tk.addWingMirrors(root, 0.72, 0.94, halfW - 0.03, mats.chrome, mats);
  tk.addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.56, frontFaceZ + 0.044],
      rearPos: [0, 0.7, rearFaceZ + 0.008],
      rearTiltX: 0.36,
      radius: 0.115,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 글로벌 외국 차종 12대 라우터
// ============================================================================
export function buildGlobalCar(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
  tk: CarBuilderToolkit,
): boolean {
  switch (car.bodyType) {
    case 'defender_l663':
      buildDefenderL663(root, car, mats, maxAniso, tk);
      return true;
    case 'ford_f150':
      buildFordF150(root, car, mats, maxAniso, tk);
      return true;
    case 'vw_idbuzz':
      buildVWIDBuzz(root, car, mats, maxAniso, tk);
      return true;
    case 'fiat_500':
      buildFiat500(root, car, mats, maxAniso, tk);
      return true;
    case 'citroen_2cv':
      buildCitroen2CV(root, car, mats, maxAniso, tk);
      return true;
    case 'corvette_c8':
      buildCorvetteC8(root, car, mats, maxAniso, tk);
      return true;
    case 'nissan_gtr':
      buildNissanGTR(root, car, mats, maxAniso, tk);
      return true;
    case 'bugatti_chiron':
      buildBugattiChiron(root, car, mats, maxAniso, tk);
      return true;
    case 'rr_phantom':
      buildRollsRoycePhantom(root, car, mats, maxAniso, tk);
      return true;
    case 'lambo_countach':
      buildCountach(root, car, mats, maxAniso, tk);
      return true;
    case 'smart_fortwo':
      buildSmartFortwo(root, car, mats, maxAniso, tk);
      return true;
    case 'mb_300sl':
      buildMB300SL(root, car, mats, maxAniso, tk);
      return true;
    default:
      return false;
  }
}
