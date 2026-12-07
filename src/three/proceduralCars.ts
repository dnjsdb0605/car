import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { CarBodyType, CarSpec } from '../data/carsData';
import {
  createCarMaterialSet,
  type CarMaterialSet,
  type PaintFinishOptions,
} from './carMaterials';
import {
  getBrandEmblemTexture,
  getEmblemMaskTexture,
} from './emblemTextures';
import type { CarBuilderToolkit } from './carToolkitTypes';

type Point2D = [number, number]; // [z, y] in car coordinates (+z = front, +y = up)

type RimStyle =
  | 'turbine'
  | 'carrera'
  | 'cyber'
  | 'amg5'
  | 'star5'
  | 'spoke10'
  | 'offroad'
  | 'ev9geo'
  | 'dish'
  | 'yspoke';

interface LowerBodyConfig {
  rearZ: number;
  frontZ: number;
  sillY: number;
  rearBumperY?: number;
  frontChinY?: number;
  rearWheelZ: number;
  frontWheelZ: number;
  wheelR: number;
  archClearance?: number;
  trapezoidArches?: boolean;
  /** Front-to-rear upper contour of the lower body (nose -> hood -> beltline -> rear deck -> tail) */
  upperProfile: Point2D[];
  /** Use smooth Catmull-Rom spline along upperProfile instead of straight segments */
  splineUpper?: boolean;
  /** Weld vertices & compute smooth automotive normals (false for angular Cybertruck/G-Class/Aventador) */
  smooth?: boolean;
  width: number;
  bevelSize?: number;
  bevelThickness?: number;
  bevelSegments?: number;
  widthSteps?: number;
  noseTaper?: number;
  tailTaper?: number;
  /** Plan-view curved rounding of front bumper corners along Z */
  noseRoundness?: number;
  /** Plan-view curved rounding of rear bumper corners along Z */
  tailRoundness?: number;
  /** Subtle barrel curvature on doors/sides */
  sideBarrel?: number;
  /** Subtle upward crown on hood center */
  hoodCrown?: number;
  /** Muscular rear fender hip widening over rear axle */
  rearHaunch?: number;
  rockerTuck?: number;
  /** Optional per-vertex custom sculptural offset (e.g., 911 sunken frunk + curved front fenders, Mustang power dome) */
  customDeform?: (
    x: number,
    y: number,
    z: number,
    halfW: number,
  ) => [number, number, number];
}

interface GreenhouseConfig {
  baseFrontZ: number;
  baseFrontY: number;
  /** Ordered front-to-rear roof contour points (at least 2 points: [roofFront, ...mids, roofRear]) */
  roofProfile: Point2D[];
  baseRearZ: number;
  baseRearY: number;
  beltFrontW: number;
  beltRearW: number;
  roofFrontW: number;
  roofRearW: number;
  roofThickness?: number;
  roofCrownY?: number;
  glassCurveZ?: number;
  smooth?: boolean;
  roofMat?: THREE.Material;
  aPillarMat?: THREE.Material;
  cPillarMat?: THREE.Material;
  trimMat?: THREE.Material;
  bPillarZ?: number;
  bPillarWidth?: number;
  cPillarBaseZ?: number;
  cPillarWidth?: number;
  dPillarZ?: number;
  dPillarWidth?: number;
  /** Adds glossy dark glass center skylight inset on top of solid opaque roof deck */
  sunroofInset?: boolean;
  hasRearSeats?: boolean;
}

interface DoorConfig {
  count: 2 | 4;
  frontZ: number;
  midZ: number;
  rearZ?: number;
  bottomY: number;
  topY: number;
  handleY: number;
  halfW: number;
  handleMat?: THREE.Material;
  hiddenRearHandle?: boolean;
  flushHandles?: boolean;
}

interface EmblemPlacement {
  frontPos: [number, number, number];
  frontTiltX?: number;
  rearPos: [number, number, number];
  rearTiltX?: number;
  radius?: number;
}

// ============================================================================
// 닫힌 메시 외향 면 방향(Winding) 보정 & 부드러운 자동차 법선(Smooth Normals) 유틸리티
// ============================================================================

/**
 * 닫힌 삼각형 메시의 부호 있는 부피(Signed Volume)를 계산해
 * 뒤집힌 면 방향(winding < 0)이면 모든 삼각형 인덱스를 반전해 외향 노멀을 보장합니다.
 */
function ensureOutwardWinding(geo: THREE.BufferGeometry): void {
  const pos = geo.attributes.position;
  if (!pos || pos.count < 3) return;

  const index = geo.index;
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const cross = new THREE.Vector3();

  let signedVolume6 = 0;

  if (index) {
    const arr = index.array;
    for (let i = 0; i < arr.length; i += 3) {
      v0.fromBufferAttribute(pos, arr[i]);
      v1.fromBufferAttribute(pos, arr[i + 1]);
      v2.fromBufferAttribute(pos, arr[i + 2]);
      cross.crossVectors(v1, v2);
      signedVolume6 += v0.dot(cross);
    }
    if (signedVolume6 < 0) {
      for (let i = 0; i < arr.length; i += 3) {
        const tmp = arr[i + 1];
        (arr as Uint16Array | Uint32Array)[i + 1] = arr[i + 2];
        (arr as Uint16Array | Uint32Array)[i + 2] = tmp;
      }
      index.needsUpdate = true;
    }
  } else {
    for (let i = 0; i < pos.count; i += 3) {
      v0.fromBufferAttribute(pos, i);
      v1.fromBufferAttribute(pos, i + 1);
      v2.fromBufferAttribute(pos, i + 2);
      cross.crossVectors(v1, v2);
      signedVolume6 += v0.dot(cross);
    }
    if (signedVolume6 < 0) {
      for (let i = 0; i < pos.count; i += 3) {
        const x1 = pos.getX(i + 1);
        const y1 = pos.getY(i + 1);
        const z1 = pos.getZ(i + 1);
        pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
        pos.setXYZ(i + 2, x1, y1, z1);
      }
      pos.needsUpdate = true;
    }
  }
}

/**
 * ExtrudeGeometry의 비인덱스 플랫 삼각형을 위치 기준으로 정점 용접(mergeVertices)한 뒤
 * 외향 와인딩을 보장하고 부드러운 자동차 곡면 법선(smooth normals)을 계산합니다.
 */
function finalizeBodyGeometry(
  geo: THREE.BufferGeometry,
  smooth: boolean,
): THREE.BufferGeometry {
  ensureOutwardWinding(geo);
  if (!smooth) {
    geo.computeVertexNormals();
    return geo;
  }

  // UV·플랫 노멀을 제거해야 mergeVertices가 3D 좌표만으로 모든 인접 면을 매끈하게 용접함
  const stripped = geo.clone();
  stripped.deleteAttribute('normal');
  stripped.deleteAttribute('uv');
  const welded = mergeVertices(stripped, 1e-4);
  stripped.dispose();
  geo.dispose();

  ensureOutwardWinding(welded);
  welded.computeVertexNormals();
  return welded;
}

/**
 * 2D 제어점 배열을 부드러운 Catmull-Rom 곡선 점열로 샘플링
 */
function sampleSpline2D(pts: Point2D[], subdivisionsPerSeg = 6): Point2D[] {
  if (pts.length <= 2) return pts;
  const vecs = pts.map(([z, y]) => new THREE.Vector2(z, y));
  const curve = new THREE.SplineCurve(vecs);
  const total = Math.max(pts.length * 2, (pts.length - 1) * subdivisionsPerSeg);
  const sampled = curve.getPoints(total);
  return sampled.map((v) => [v.x, v.y]);
}

function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  castShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
  castShadow = true,
): THREE.Mesh {
  return addMesh(parent, new THREE.BoxGeometry(w, h, d), mat, pos, rot, castShadow);
}

/**
 * 두 3D 좌표를 잇는 각진 필러/트림 바 생성
 */
function addBeam(
  parent: THREE.Object3D,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  widthX: number,
  widthZ: number,
  mat: THREE.Material,
  castShadow = true,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  if (len < 0.001) {
    return addBox(parent, widthX, 0.01, widthZ, mat, [p1.x, p1.y, p1.z], [0, 0, 0], false);
  }
  const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  const geo = new THREE.BoxGeometry(widthX, len, widthZ);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(mid);
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
  mesh.quaternion.copy(quat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * 차량 하부 차체 (로커 실 ~ 벨트라인/후드/트렁크) 생성
 * - 바닥에 실제 반원형/사다리꼴 휠 아치를 파내되 자기교차 없는 단조 X 진행 보장
 * - 폭 방향 다단 세분화(steps) + 스플라인 윤곽 + 둥근 베벨 + 용접 스무스 노멀로 매끈한 실제 곡면 구현
 */
function createLowerBodyWithArches(
  cfg: LowerBodyConfig,
  mat: THREE.Material,
): THREE.Mesh {
  const smooth = cfg.smooth ?? true;
  const archR = cfg.wheelR + (cfg.archClearance ?? 0.055);
  const sillY = cfg.sillY;
  const rearBumperY = cfg.rearBumperY ?? sillY + 0.05;
  const frontChinY = cfg.frontChinY ?? sillY + 0.02;
  const bevelSize = cfg.bevelSize ?? (smooth ? 0.044 : 0.014);
  const bevelThickness = cfg.bevelThickness ?? (smooth ? 0.062 : 0.018);
  const bevelSegments = cfg.bevelSegments ?? (smooth ? 5 : 2);
  const widthSteps = cfg.widthSteps ?? (smooth ? 8 : 2);

  const shape = new THREE.Shape();

  // 시작점: 후면 범퍼 하단 (rearZ, rearBumperY)
  shape.moveTo(cfg.rearZ, rearBumperY);

  const traceWheelArch = (wheelZ: number): number => {
    if (cfg.trapezoidArches) {
      const topY = cfg.wheelR + archR * 0.98;
      const baseHalf = archR * 1.15;
      const topHalf = archR * 0.62;
      const startZ = Math.max(cfg.rearZ + 0.04, wheelZ - baseHalf);
      const endZ = Math.min(cfg.frontZ - 0.04, wheelZ + baseHalf);
      shape.lineTo(startZ, sillY);
      shape.lineTo(wheelZ - topHalf, topY);
      shape.lineTo(wheelZ + topHalf, topY);
      shape.lineTo(endZ, sillY);
      return endZ;
    }
    const dy = cfg.wheelR - sillY;
    const clampedDy = Math.max(-archR * 0.7, Math.min(archR * 0.92, dy));
    const dx = Math.sqrt(Math.max(0.002, archR * archR - clampedDy * clampedDy));
    const a = Math.atan2(clampedDy, dx);
    shape.lineTo(wheelZ - dx, sillY);
    shape.absarc(wheelZ, cfg.wheelR, archR, Math.PI + a, -a, true);
    return wheelZ + dx;
  };

  // 후륜 아치 -> 전륜 아치 (항상 +Z 방향으로 단조 증가, 자기교차 방지!)
  traceWheelArch(cfg.rearWheelZ);
  const frontArchEndZ = traceWheelArch(cfg.frontWheelZ);

  // 전륜 아치 끝 이후 전면 범퍼 립 (반드시 frontArchEndZ보다 앞쪽일 때만 중간점 추가)
  const chinBreakZ = Math.min(cfg.frontZ - 0.06, frontArchEndZ + 0.1);
  if (chinBreakZ > frontArchEndZ + 0.025 && chinBreakZ < cfg.frontZ - 0.025) {
    shape.lineTo(chinBreakZ, sillY);
  }
  shape.lineTo(cfg.frontZ, frontChinY);

  // 상단 윤곽 (front -> rear): 곡면 차종은 부드러운 스플라인 곡선으로 샘플링
  const upperPts =
    cfg.splineUpper && cfg.upperProfile.length >= 3
      ? sampleSpline2D(cfg.upperProfile, 5)
      : cfg.upperProfile;

  for (let i = 0; i < upperPts.length; i++) {
    const [z, y] = upperPts[i];
    shape.lineTo(z, y);
  }

  shape.closePath();

  const extrudeDepth = Math.max(0.24, cfg.width - bevelThickness * 2);
  const rawGeo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments,
    steps: widthSteps,
    bevelSize,
    bevelThickness,
    curveSegments: smooth ? 28 : 16,
  });

  rawGeo.translate(0, 0, -extrudeDepth / 2);
  rawGeo.rotateY(-Math.PI / 2);

  // 3D 곡면 차체 조각: 노즈/테일 라운딩, 배럴 사이드 곡면, 후드 크라운, 리어 휀더 볼륨
  const pos = rawGeo.attributes.position;
  const halfW = cfg.width * 0.5;
  const noseTaper = cfg.noseTaper ?? (smooth ? 0.08 : 0.02);
  const tailTaper = cfg.tailTaper ?? (smooth ? 0.05 : 0.015);
  const noseRoundness = cfg.noseRoundness ?? (smooth ? 0.09 : 0.0);
  const tailRoundness = cfg.tailRoundness ?? (smooth ? 0.06 : 0.0);
  const sideBarrel = cfg.sideBarrel ?? (smooth ? 0.028 : 0.0);
  const hoodCrown = cfg.hoodCrown ?? (smooth ? 0.026 : 0.0);
  const rearHaunch = cfg.rearHaunch ?? 0.0;
  const rockerTuck = cfg.rockerTuck ?? (smooth ? 0.045 : 0.015);

  const frontStartZ = cfg.frontWheelZ + archR * 0.65;
  const rearStartZ = cfg.rearWheelZ - archR * 0.65;
  const frontSpan = Math.max(0.15, cfg.frontZ - frontStartZ);
  const rearSpan = Math.max(0.15, rearStartZ - cfg.rearZ);

  // 대략적인 최대 하부 높이
  let maxUpperY = sillY + 0.6;
  for (const [, uy] of cfg.upperProfile) {
    if (uy > maxUpperY) maxUpperY = uy;
  }

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = THREE.MathUtils.clamp(Math.abs(x) / halfW, 0, 1);
    const ny = THREE.MathUtils.clamp((y - sillY) / Math.max(0.2, maxUpperY - sillY), 0, 1);

    let scaleX = 1.0;

    // 1. 앞/뒤 평면 테이퍼 & 범퍼 코너 라운딩
    if (z > frontStartZ) {
      const t = Math.min(1, (z - frontStartZ) / frontSpan);
      scaleX -= t * t * noseTaper;
      if (noseRoundness > 0) {
        z -= nx * nx * t * noseRoundness;
      }
    } else if (z < rearStartZ) {
      const t = Math.min(1, (rearStartZ - z) / rearSpan);
      scaleX -= t * t * tailTaper;
      if (tailRoundness > 0) {
        z += nx * nx * t * tailRoundness;
      }
    }

    // 2. 리어 휀더(와이드 힙) 볼륨
    if (rearHaunch > 0) {
      const distRear = Math.abs(z - cfg.rearWheelZ);
      if (distRear < archR * 1.65 && y > sillY + 0.14) {
        const factor = Math.cos((distRear / (archR * 1.65)) * (Math.PI / 2));
        scaleX += factor * factor * rearHaunch * Math.min(1, ny * 1.4);
      }
    }

    // 3. 측면 배럴(둥근 도어 단면) & 하부 로커 안쪽 말림
    if (sideBarrel > 0 && nx > 0.65) {
      const barrel = Math.sin(ny * Math.PI);
      scaleX += barrel * sideBarrel;
    }
    if (y < sillY + 0.16) {
      const lowT = Math.max(0, 1 - (y - sillY) / 0.16);
      scaleX -= lowT * rockerTuck;
    }

    x *= scaleX;

    // 4. 보닛/트렁크 상면 부드러운 중앙 크라운
    if (hoodCrown > 0 && ny > 0.72) {
      const topWeight = (ny - 0.72) / 0.28;
      const centerCurve = Math.max(0, 1 - nx * nx);
      y += centerCurve * topWeight * hoodCrown;
    }

    // 5. 차종별 커스텀 3D 조형 (예: 911 프렁크 밸리 & 휀더 봉우리, 머스탱 파워돔)
    if (cfg.customDeform) {
      const [dx, dy, dz] = cfg.customDeform(x, y, z, halfW);
      x += dx;
      y += dy;
      z += dz;
    }

    pos.setXYZ(i, x, y, z);
  }

  const finalGeo = finalizeBodyGeometry(rawGeo, smooth);

  const mesh = new THREE.Mesh(finalGeo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 짙게 선팅된 곡면 유리창 + 닫힌 솔리드 루프 패널 + A/B/C(/D) 필러 + 창틀 몰딩 그린하우스
 * - 모든 면의 외향 와인딩을 수학적으로 보장하고 루프 하부 불투명 헤드라이너를 추가해
 *   어떤 시점(앞 3/4, 위, 옆, 뒤)에서도 지붕·옆면이 절대 사라지지 않음
 */
function addGreenhouse(
  parent: THREE.Object3D,
  cfg: GreenhouseConfig,
  mats: CarMaterialSet,
): void {
  const smooth = cfg.smooth ?? true;
  const roofMat = cfg.roofMat ?? mats.paint;
  const aPillarMat = cfg.aPillarMat ?? mats.paint;
  const cPillarMat = cfg.cPillarMat ?? mats.paint;
  const trimMat = cfg.trimMat ?? mats.windowTrim;
  const roofThick = cfg.roofThickness ?? 0.056;
  const roofCrownY = cfg.roofCrownY ?? (smooth ? 0.036 : 0.0);
  const glassCurveZ = cfg.glassCurveZ ?? (smooth ? 0.075 : 0.0);

  // 부드러운 스플라인 또는 직선 루프 프로파일 포인트 (front -> rear)
  const rawRoofPts = cfg.roofProfile;
  const roofPts =
    smooth && rawRoofPts.length >= 3
      ? sampleSpline2D(rawRoofPts, 6)
      : rawRoofPts;

  const roofFront = roofPts[0];
  const roofRear = roofPts[roofPts.length - 1];
  let roofPeakY = roofFront[1];
  for (const [, ry] of roofPts) {
    if (ry > roofPeakY) roofPeakY = ry;
  }

  // 루프라인 임의 z에서의 y 보간 함수
  const getRoofYAtZ = (z: number): number => {
    if (z >= roofPts[0][0]) return roofPts[0][1];
    if (z <= roofPts[roofPts.length - 1][0]) return roofPts[roofPts.length - 1][1];
    for (let i = 0; i < roofPts.length - 1; i++) {
      const [z0, y0] = roofPts[i];
      const [z1, y1] = roofPts[i + 1];
      if (z <= z0 && z >= z1) {
        const t = (z0 - z) / Math.max(0.0001, z0 - z1);
        return THREE.MathUtils.lerp(y0, y1, t);
      }
    }
    return roofPeakY;
  };

  const zSpan = Math.max(0.2, cfg.baseFrontZ - cfg.baseRearZ);
  const getBeltYAtZ = (z: number): number => {
    const tz = THREE.MathUtils.clamp((z - cfg.baseRearZ) / zSpan, 0, 1);
    return THREE.MathUtils.lerp(cfg.baseRearY, cfg.baseFrontY, tz);
  };

  // 1. 실내 인테리어 (선팅 유리 너머로 보이는 대시보드·시트·스티어링 휠)
  const cabinCenterZ = (cfg.baseFrontZ + cfg.baseRearZ) * 0.5;
  const cabinLen = Math.max(0.7, cfg.baseFrontZ - cfg.baseRearZ - 0.34);
  const cabinBaseY = Math.min(cfg.baseFrontY, cfg.baseRearY) - 0.16;
  const cabinW = Math.min(cfg.beltFrontW, cfg.beltRearW) - 0.3;

  addBox(
    parent,
    cabinW,
    0.16,
    0.34,
    mats.interior,
    [0, cfg.baseFrontY - 0.03, cfg.baseFrontZ - 0.24],
    [0.08, 0, 0],
    false,
  );
  addMesh(
    parent,
    new THREE.TorusGeometry(0.145, 0.02, 8, 18),
    mats.darkTrim,
    [cabinW * 0.28, cfg.baseFrontY + 0.08, cfg.baseFrontZ - 0.44],
    [0.36, 0, 0],
    false,
  );
  const seatZ = Math.min(cfg.baseFrontZ - 0.68, cabinCenterZ + 0.14);
  const seatH = Math.max(0.3, roofPeakY - cabinBaseY - 0.24);
  for (const side of [-1, 1]) {
    addBox(
      parent,
      Math.min(0.42, cabinW * 0.38),
      seatH,
      0.13,
      mats.interior,
      [side * cabinW * 0.26, cabinBaseY + seatH * 0.5, seatZ],
      [-0.22, 0, 0],
      false,
    );
    addBox(
      parent,
      0.19,
      0.13,
      0.09,
      mats.interior,
      [side * cabinW * 0.26, cabinBaseY + seatH + 0.05, seatZ - 0.05],
      [-0.1, 0, 0],
      false,
    );
  }
  if (cfg.hasRearSeats && cabinLen > 1.35) {
    const rearSeatZ = cfg.baseRearZ + 0.44;
    addBox(
      parent,
      cabinW * 0.88,
      seatH * 0.84,
      0.14,
      mats.interior,
      [0, cabinBaseY + seatH * 0.43, rearSeatZ],
      [-0.18, 0, 0],
      false,
    );
  }

  // 2. 선팅 반사 유리 그린하우스 코어 (단순 볼록 CCW 다각형 + 매끈한 텀블홈 + 전면/후면 곡면)
  const glassShape = new THREE.Shape();
  glassShape.moveTo(cfg.baseRearZ, cfg.baseRearY - 0.05);
  glassShape.lineTo(cfg.baseFrontZ, cfg.baseFrontY - 0.05);
  for (let i = 0; i < roofPts.length; i++) {
    glassShape.lineTo(roofPts[i][0], roofPts[i][1] - roofThick * 0.52);
  }
  glassShape.closePath();

  const maxBeltW = Math.max(cfg.beltFrontW, cfg.beltRearW);
  const rawGlassGeo = new THREE.ExtrudeGeometry(glassShape, {
    depth: maxBeltW,
    bevelEnabled: true,
    bevelSegments: smooth ? 3 : 1,
    steps: smooth ? 6 : 2,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    curveSegments: 16,
  });
  rawGlassGeo.translate(0, 0, -maxBeltW / 2);
  rawGlassGeo.rotateY(-Math.PI / 2);

  const gPos = rawGlassGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    let y = gPos.getY(i);
    let z = gPos.getZ(i);

    const tz = THREE.MathUtils.clamp((z - cfg.baseRearZ) / zSpan, 0, 1);
    const localBaseY = THREE.MathUtils.lerp(cfg.baseRearY, cfg.baseFrontY, tz);
    const localTopY = getRoofYAtZ(z) - roofThick * 0.52;
    const ty = THREE.MathUtils.clamp(
      (y - localBaseY) / Math.max(0.12, localTopY - localBaseY),
      0,
      1,
    );

    const beltWAtZ = THREE.MathUtils.lerp(cfg.beltRearW, cfg.beltFrontW, tz);
    const roofWAtZ = THREE.MathUtils.lerp(cfg.roofRearW, cfg.roofFrontW, tz);
    const targetHalfW = THREE.MathUtils.lerp(beltWAtZ, roofWAtZ, ty) * 0.5;

    const sign = Math.sign(x);
    const norm = Math.min(1, Math.abs(x) / (maxBeltW * 0.5));
    const newX = sign * norm * targetHalfW;

    // 부드러운 앞유리/뒷유리 랩어라운드 곡률
    if (glassCurveZ > 0) {
      if (z > roofFront[0] - 0.04) {
        const ft = THREE.MathUtils.clamp(
          (z - (roofFront[0] - 0.04)) / Math.max(0.15, cfg.baseFrontZ - roofFront[0] + 0.04),
          0,
          1,
        );
        z -= norm * norm * ft * glassCurveZ;
      } else if (z < roofRear[0] + 0.04) {
        const rt = THREE.MathUtils.clamp(
          (roofRear[0] + 0.04 - z) / Math.max(0.15, roofRear[0] - cfg.baseRearZ + 0.04),
          0,
          1,
        );
        z += norm * norm * rt * glassCurveZ * 0.85;
      }
    }

    // 루프 크라운과 일치하도록 상단 유리 중앙 높이 미세 상승
    if (roofCrownY > 0 && ty > 0.7) {
      y += (1 - norm * norm) * ((ty - 0.7) / 0.3) * roofCrownY * 0.6;
    }

    gPos.setXYZ(i, newX, y, z);
  }

  const glassGeo = finalizeBodyGeometry(rawGlassGeo, smooth);
  addMesh(parent, glassGeo, mats.glass, [0, 0, 0], [0, 0, 0], false);

  // 3. 완전히 닫힌 불투명 독립 루프 패널 (단순 CCW 윤곽 + 외향 와인딩 보정 -> 어느 각도에서도 절대 안 사라짐!)
  const roofShape = new THREE.Shape();
  // CCW 순서: 상단 윤곽 (front -> rear, -X 방향) 후 하단 윤곽 (rear -> front, +X 방향)
  roofShape.moveTo(roofPts[0][0], roofPts[0][1]);
  for (let i = 1; i < roofPts.length; i++) {
    roofShape.lineTo(roofPts[i][0], roofPts[i][1]);
  }
  for (let i = roofPts.length - 1; i >= 0; i--) {
    roofShape.lineTo(roofPts[i][0], roofPts[i][1] - roofThick);
  }
  roofShape.closePath();

  const maxRoofW = Math.max(cfg.roofFrontW, cfg.roofRearW) + 0.05;
  const roofBevelT = smooth ? 0.022 : 0.008;
  const roofExtrudeDepth = Math.max(0.2, maxRoofW - roofBevelT * 2);
  const rawRoofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: roofExtrudeDepth,
    bevelEnabled: true,
    bevelSegments: smooth ? 4 : 1,
    steps: smooth ? 6 : 2,
    bevelSize: smooth ? 0.012 : 0.005,
    bevelThickness: roofBevelT,
    curveSegments: 16,
  });
  rawRoofGeo.translate(0, 0, -roofExtrudeDepth / 2);
  rawRoofGeo.rotateY(-Math.PI / 2);

  const rPos = rawRoofGeo.attributes.position;
  const roofZSpan = Math.max(0.2, roofFront[0] - roofRear[0]);
  for (let i = 0; i < rPos.count; i++) {
    const x = rPos.getX(i);
    let y = rPos.getY(i);
    const z = rPos.getZ(i);

    const tz = THREE.MathUtils.clamp((z - roofRear[0]) / roofZSpan, 0, 1);
    const targetHalfW =
      (THREE.MathUtils.lerp(cfg.roofRearW, cfg.roofFrontW, tz) + 0.05) * 0.5;
    const ratio = targetHalfW / (maxRoofW * 0.5);
    const newX = x * ratio;
    const normX = THREE.MathUtils.clamp(Math.abs(newX) / Math.max(0.1, targetHalfW), 0, 1);

    if (roofCrownY > 0) {
      y += (1 - normX * normX) * roofCrownY;
    }

    rPos.setXYZ(i, newX, y, z);
  }

  const roofGeo = finalizeBodyGeometry(rawRoofGeo, smooth);
  addMesh(parent, roofGeo, roofMat, [0, 0, 0], [0, 0, 0], true);

  // 선택적 선루프 / 글라스 루프 인레이 (불투명 루프 덱 위에 얹어져 내부가 뚫리지 않음!)
  if (cfg.sunroofInset && roofPts.length >= 2) {
    const pA = roofPts[0];
    const pB = roofPts[roofPts.length - 1];
    const segLen = Math.hypot(pA[0] - pB[0], pA[1] - pB[1]) * 0.86;
    const midZ = (pA[0] + pB[0]) * 0.5;
    const midY = (pA[1] + pB[1]) * 0.5 + roofCrownY * 0.6 + 0.008;
    const pitch = -Math.atan2(pA[1] - pB[1], pA[0] - pB[0]);
    const insetW = Math.min(cfg.roofFrontW, cfg.roofRearW) - 0.16;
    // 어두운 반사 글라스 패널 (불투명 고광택으로 지붕이 절대 비어 보이지 않음)
    const smokedRoofGlass = new THREE.MeshPhysicalMaterial({
      color: '#070b12',
      metalness: 0.35,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.0,
    });
    addBox(
      parent,
      insetW,
      0.022,
      segLen,
      smokedRoofGlass,
      [0, midY, midZ],
      [pitch, 0, 0],
      false,
    );
  }

  // 보조 함수: 그린하우스 측면 좌표(z, y)에서 유리 표면 X 계산
  const getSidePoint = (side: number, z: number, y: number, proud = 0.015) => {
    const tz = THREE.MathUtils.clamp((z - cfg.baseRearZ) / zSpan, 0, 1);
    const localBaseY = THREE.MathUtils.lerp(cfg.baseRearY, cfg.baseFrontY, tz);
    const localTopY = getRoofYAtZ(z) - roofThick * 0.52;
    const ty = THREE.MathUtils.clamp(
      (y - localBaseY) / Math.max(0.12, localTopY - localBaseY),
      0,
      1,
    );
    const beltWAtZ = THREE.MathUtils.lerp(cfg.beltRearW, cfg.beltFrontW, tz);
    const roofWAtZ = THREE.MathUtils.lerp(cfg.roofRearW, cfg.roofFrontW, tz);
    const halfW = THREE.MathUtils.lerp(beltWAtZ, roofWAtZ, ty) * 0.5 + proud;
    return new THREE.Vector3(side * halfW, y, z);
  };

  // 4. 좌우 A / B / C (/ D) 필러 및 곡선 창틀 몰딩
  for (const side of [-1, 1]) {
    // A-필러
    const aBot = getSidePoint(side, cfg.baseFrontZ - glassCurveZ * 0.45, cfg.baseFrontY - 0.02, 0.016);
    const aTop = getSidePoint(side, roofFront[0], roofFront[1] - roofThick * 0.45, 0.016);
    addBeam(parent, aBot, aTop, 0.054, 0.068, aPillarMat);

    // B-필러 (블랙 창틀)
    if (cfg.bPillarZ !== undefined) {
      const bZ = cfg.bPillarZ;
      const bBot = getSidePoint(side, bZ, getBeltYAtZ(bZ) - 0.01, 0.014);
      const bTop = getSidePoint(
        side,
        bZ - 0.04,
        getRoofYAtZ(bZ - 0.04) - roofThick * 0.45,
        0.014,
      );
      addBeam(parent, bBot, bTop, 0.032, cfg.bPillarWidth ?? 0.075, mats.windowTrim);
    }

    // C-필러
    const cBaseZ = cfg.cPillarBaseZ ?? cfg.baseRearZ + 0.06;
    const cTopZ =
      cfg.dPillarZ !== undefined
        ? cfg.cPillarBaseZ ?? roofRear[0] + 0.55
        : roofRear[0];
    const cBot = getSidePoint(side, cBaseZ, getBeltYAtZ(cBaseZ) - 0.02, 0.016);
    const cTop = getSidePoint(side, cTopZ, getRoofYAtZ(cTopZ) - roofThick * 0.45, 0.016);
    addBeam(parent, cBot, cTop, 0.054, cfg.cPillarWidth ?? 0.13, cPillarMat);

    // D-필러 (3열 SUV / 박스형 오프로더)
    if (cfg.dPillarZ !== undefined) {
      const dBot = getSidePoint(side, cfg.baseRearZ + 0.02, cfg.baseRearY - 0.02, 0.016);
      const dTop = getSidePoint(side, roofRear[0], roofRear[1] - roofThick * 0.45, 0.016);
      addBeam(parent, dBot, dTop, 0.056, cfg.dPillarWidth ?? 0.12, cPillarMat);
    }

    // 측면 하단 벨트라인 창틀 몰딩
    const beltFrontPt = getSidePoint(side, cfg.baseFrontZ - 0.04, cfg.baseFrontY - 0.005, 0.016);
    const beltRearPt = getSidePoint(side, cfg.baseRearZ + 0.05, cfg.baseRearY - 0.005, 0.016);
    addBeam(parent, beltFrontPt, beltRearPt, 0.026, 0.026, trimMat, false);

    // 측면 상단 곡선 윈도우 프레임 몰딩 (루프 세그먼트를 따라 매끈하게 연결)
    const step = Math.max(1, Math.floor(roofPts.length / 5));
    let prevPt = getSidePoint(
      side,
      roofPts[0][0],
      roofPts[0][1] - roofThick * 0.7,
      0.016,
    );
    for (let k = step; k < roofPts.length; k += step) {
      const cur = roofPts[k];
      const curPt = getSidePoint(side, cur[0], cur[1] - roofThick * 0.7, 0.016);
      addBeam(parent, prevPt, curPt, 0.024, 0.024, trimMat, false);
      prevPt = curPt;
    }
    const lastRoofPt = getSidePoint(
      side,
      roofRear[0],
      roofRear[1] - roofThick * 0.7,
      0.016,
    );
    addBeam(parent, prevPt, lastRoofPt, 0.024, 0.024, trimMat, false);
  }

  // 5. 앞유리 상·하단 몰딩 & 와이퍼 블레이드
  addBox(
    parent,
    cfg.roofFrontW + 0.02,
    0.028,
    0.034,
    trimMat,
    [0, roofFront[1] - roofThick * 0.62, roofFront[0] + 0.008],
    [0, 0, 0],
    false,
  );
  addBox(
    parent,
    cfg.beltFrontW - 0.06,
    0.036,
    0.06,
    mats.darkTrim,
    [0, cfg.baseFrontY - 0.005, cfg.baseFrontZ + 0.01],
    [0, 0, 0],
    false,
  );
  for (const wx of [-0.26, 0.24]) {
    addBox(
      parent,
      0.38,
      0.015,
      0.02,
      mats.darkTrim,
      [wx, cfg.baseFrontY + 0.024, cfg.baseFrontZ - 0.015],
      [0, 0, 0.08],
      false,
    );
  }

  // 6. 뒷유리 상·하단 몰딩
  addBox(
    parent,
    cfg.roofRearW + 0.02,
    0.028,
    0.034,
    trimMat,
    [0, roofRear[1] - roofThick * 0.62, roofRear[0] - 0.008],
    [0, 0, 0],
    false,
  );
  addBox(
    parent,
    cfg.beltRearW - 0.08,
    0.028,
    0.034,
    trimMat,
    [0, cfg.baseRearY - 0.005, cfg.baseRearZ - 0.008],
    [0, 0, 0],
    false,
  );
}

/**
 * 휠하우스 내부 어두운 라이너 + 차체 언더트레이 + 4륜 휠/브레이크
 */
function createDetailedWheel(
  radius: number,
  width: number,
  style: RimStyle,
  mats: CarMaterialSet,
): THREE.Group {
  const wheel = new THREE.Group();

  const rimR = radius * 0.68;
  const hw = width * 0.5;
  const shoulderR = radius * 0.96;
  const tirePts = [
    new THREE.Vector2(rimR * 0.98, -hw * 0.92),
    new THREE.Vector2(radius * 0.85, -hw),
    new THREE.Vector2(shoulderR, -hw * 0.94),
    new THREE.Vector2(radius, -hw * 0.74),
    new THREE.Vector2(radius, hw * 0.74),
    new THREE.Vector2(shoulderR, hw * 0.94),
    new THREE.Vector2(radius * 0.85, hw),
    new THREE.Vector2(rimR * 0.98, hw * 0.92),
  ];
  const tireGeo = new THREE.LatheGeometry(tirePts, 32);
  tireGeo.rotateZ(Math.PI / 2);
  addMesh(wheel, tireGeo, mats.tire);

  const lipGeo = new THREE.TorusGeometry(rimR, 0.018, 10, 28);
  lipGeo.rotateY(Math.PI / 2);
  addMesh(wheel, lipGeo, mats.alloy, [hw * 0.88, 0, 0], [0, 0, 0], false);

  const barrelGeo = new THREE.CylinderGeometry(rimR * 0.96, rimR * 0.96, width * 0.84, 24);
  barrelGeo.rotateZ(Math.PI / 2);
  addMesh(wheel, barrelGeo, mats.darkTrim, [0, 0, 0], [0, 0, 0], false);

  const rotorR = rimR * 0.76;
  const rotorGeo = new THREE.CylinderGeometry(rotorR, rotorR, 0.022, 24);
  rotorGeo.rotateZ(Math.PI / 2);
  addMesh(wheel, rotorGeo, mats.rotor, [hw * 0.14, 0, 0], [0, 0, 0], false);

  addBox(
    wheel,
    0.055,
    rotorR * 0.62,
    rotorR * 0.34,
    mats.caliper,
    [hw * 0.24, 0.02, -rotorR * 0.56],
    [0, 0, 0],
    false,
  );

  const spokeX = hw * 0.64;
  const hubMat =
    style === 'cyber' || style === 'yspoke' || style === 'offroad'
      ? mats.darkAlloy
      : mats.alloy;

  if (style === 'cyber') {
    const discGeo = new THREE.CylinderGeometry(rimR * 0.96, rimR * 0.96, 0.032, 7);
    discGeo.rotateZ(Math.PI / 2);
    addMesh(wheel, discGeo, mats.darkAlloy, [spokeX, 0, 0], [0, 0, 0], false);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      addBox(
        wheel,
        0.022,
        rimR * 0.84,
        0.032,
        mats.darkTrim,
        [spokeX + 0.015, Math.sin(a) * rimR * 0.45, Math.cos(a) * rimR * 0.45],
        [-a, 0, 0],
        false,
      );
    }
  } else if (style === 'dish') {
    const capGeo = new THREE.SphereGeometry(rimR * 0.72, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.42);
    capGeo.rotateZ(-Math.PI / 2);
    addMesh(wheel, capGeo, mats.chrome, [spokeX - 0.08, 0, 0], [0, 0, 0], false);
    const ringGeo = new THREE.TorusGeometry(rimR * 0.86, 0.024, 8, 24);
    ringGeo.rotateY(Math.PI / 2);
    addMesh(wheel, ringGeo, mats.whiteTrim, [spokeX + 0.01, 0, 0], [0, 0, 0], false);
  } else if (style === 'ev9geo') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addBox(
        wheel,
        0.026,
        rimR * 0.9,
        0.085,
        mats.alloy,
        [spokeX, Math.sin(a) * rimR * 0.45, Math.cos(a) * rimR * 0.45],
        [-a, 0, 0],
        false,
      );
      const b = a + Math.PI / 4;
      addBox(
        wheel,
        0.02,
        rimR * 0.78,
        0.045,
        mats.darkAlloy,
        [spokeX - 0.01, Math.sin(b) * rimR * 0.42, Math.cos(b) * rimR * 0.42],
        [-b, 0, 0],
        false,
      );
    }
  } else {
    const count =
      style === 'star5' || style === 'offroad' || style === 'amg5'
        ? 5
        : style === 'carrera' || style === 'yspoke' || style === 'spoke10'
          ? 10
          : 8;
    const isTwin = style === 'amg5';
    const spokeW =
      style === 'star5' || style === 'offroad'
        ? 0.052
        : style === 'turbine'
          ? 0.036
          : 0.024;

    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const twist = style === 'turbine' ? 0.28 : 0;
      if (isTwin) {
        for (const off of [-0.075, 0.075]) {
          const ang = a + off;
          addBox(
            wheel,
            0.024,
            rimR * 0.92,
            0.022,
            hubMat,
            [spokeX, Math.sin(ang) * rimR * 0.46, Math.cos(ang) * rimR * 0.46],
            [-ang, 0, 0],
            false,
          );
        }
      } else {
        addBox(
          wheel,
          0.024,
          rimR * 0.92,
          spokeW,
          hubMat,
          [spokeX, Math.sin(a) * rimR * 0.46, Math.cos(a) * rimR * 0.46],
          [-(a + twist), 0, 0],
          false,
        );
      }
    }
  }

  const capGeo = new THREE.CylinderGeometry(rimR * 0.22, rimR * 0.24, 0.045, 16);
  capGeo.rotateZ(Math.PI / 2);
  addMesh(wheel, capGeo, mats.chrome, [spokeX + 0.012, 0, 0], [0, 0, 0], false);

  return wheel;
}

function addWheelsAndWells(
  parent: THREE.Object3D,
  rearWheelZ: number,
  frontWheelZ: number,
  wheelR: number,
  wheelW: number,
  bodyWidth: number,
  sillY: number,
  style: RimStyle,
  mats: CarMaterialSet,
  options: {
    trackHalfOverride?: number;
    rearTrackExtra?: number;
    archCladdingMat?: THREE.Material;
    archClearance?: number;
    trapezoidCladding?: boolean;
  } = {},
): void {
  const baseTrackHalf =
    options.trackHalfOverride ?? bodyWidth * 0.5 - wheelW * 0.5 - 0.022;
  const archR = wheelR + (options.archClearance ?? 0.055);

  const panW = Math.max(0.4, (baseTrackHalf - wheelW * 0.5 - 0.02) * 2);
  const panLen = frontWheelZ - rearWheelZ + wheelR * 1.6;
  addBox(
    parent,
    panW,
    0.16,
    panLen,
    mats.panelLine,
    [0, Math.max(sillY + 0.08, wheelR * 0.65), (frontWheelZ + rearWheelZ) * 0.5],
    [0, 0, 0],
    false,
  );

  const wheelWellMat = mats.panelLine.clone();
  wheelWellMat.side = THREE.DoubleSide;

  const axles: [number, number][] = [
    [frontWheelZ, baseTrackHalf],
    [rearWheelZ, baseTrackHalf + (options.rearTrackExtra ?? 0)],
  ];

  for (const [wz, trackHalf] of axles) {
    const linerGeo = new THREE.CylinderGeometry(
      archR * 0.99,
      archR * 0.99,
      bodyWidth - 0.05,
      20,
      1,
      true,
      0,
      Math.PI,
    );
    linerGeo.rotateZ(Math.PI / 2);
    addMesh(parent, linerGeo, wheelWellMat, [0, wheelR, wz], [0, 0, 0], false);

    const innerHubDrumGeo = new THREE.CylinderGeometry(
      archR * 0.92,
      archR * 0.92,
      Math.max(0.35, (trackHalf - wheelW * 0.5) * 2 + 0.04),
      18,
    );
    innerHubDrumGeo.rotateZ(Math.PI / 2);
    addMesh(parent, innerHubDrumGeo, mats.panelLine, [0, wheelR, wz], [0, 0, 0], false);

    const isFront = wz === frontWheelZ;
    for (const side of [-1, 1]) {
      const steerPivot = new THREE.Group();
      steerPivot.name = isFront
        ? side > 0
          ? 'wheel_steer_fl'
          : 'wheel_steer_fr'
        : side > 0
          ? 'wheel_steer_rl'
          : 'wheel_steer_rr';
      steerPivot.position.set(side * trackHalf, wheelR, wz);
      steerPivot.userData = {
        isWheelSteerPivot: true,
        isFrontWheel: isFront,
        side,
        wheelRadius: wheelR,
      };

      const spinPivot = new THREE.Group();
      spinPivot.name = 'wheel_spin';
      spinPivot.userData = {
        isWheelSpinPivot: true,
        side,
        wheelRadius: wheelR,
      };

      const wheel = createDetailedWheel(wheelR, wheelW, style, mats);
      if (side < 0) {
        wheel.rotation.y = Math.PI;
      }
      spinPivot.add(wheel);
      steerPivot.add(spinPivot);
      parent.add(steerPivot);

      if (options.archCladdingMat) {
        if (options.trapezoidCladding) {
          const trimX = side * (bodyWidth * 0.5 + 0.008);
          const topY = wheelR + archR * 0.98;
          const p1 = new THREE.Vector3(trimX, sillY + 0.02, wz - archR * 1.15);
          const p2 = new THREE.Vector3(trimX, topY + 0.02, wz - archR * 0.62);
          const p3 = new THREE.Vector3(trimX, topY + 0.02, wz + archR * 0.62);
          const p4 = new THREE.Vector3(trimX, sillY + 0.02, wz + archR * 1.15);
          addBeam(parent, p1, p2, 0.042, 0.055, options.archCladdingMat, false);
          addBeam(parent, p2, p3, 0.042, 0.055, options.archCladdingMat, false);
          addBeam(parent, p3, p4, 0.042, 0.055, options.archCladdingMat, false);
        } else {
          const dy = Math.max(0, wheelR - sillY);
          const a = Math.atan2(dy, Math.sqrt(Math.max(0.01, archR * archR - dy * dy)));
          const arcSpan = Math.PI + a * 2;
          const archGeo = new THREE.TorusGeometry(archR + 0.012, 0.028, 8, 22, arcSpan);
          archGeo.rotateY(Math.PI / 2);
          addMesh(
            parent,
            archGeo,
            options.archCladdingMat,
            [side * (bodyWidth * 0.5 + 0.004), wheelR, wz],
            [-a, 0, 0],
            false,
          );
        }
      }
    }
  }
}

/**
 * 실제 차량에 맞춘 2도어 / 4도어 패널 라인 & 도어 손잡이
 */
function addDoorsAndHandles(
  parent: THREE.Object3D,
  cfg: DoorConfig,
  mats: CarMaterialSet,
): void {
  const hMat = cfg.handleMat ?? mats.paint;
  const doorH = Math.max(0.25, cfg.topY - cfg.bottomY);
  const midY = (cfg.topY + cfg.bottomY) * 0.5;
  const lineW = 0.014;

  for (const side of [-1, 1]) {
    const xLine = side * (cfg.halfW + 0.016);
    addBox(parent, lineW, doorH, 0.011, mats.panelLine, [xLine, midY, cfg.frontZ], [0, 0, 0], false);
    addBox(parent, lineW, doorH, 0.011, mats.panelLine, [xLine, midY, cfg.midZ], [0, 0, 0], false);

    const bottomSpan =
      cfg.count === 4 && cfg.rearZ !== undefined
        ? cfg.frontZ - cfg.rearZ
        : cfg.frontZ - cfg.midZ;
    const bottomMidZ =
      cfg.count === 4 && cfg.rearZ !== undefined
        ? (cfg.frontZ + cfg.rearZ) * 0.5
        : (cfg.frontZ + cfg.midZ) * 0.5;
    addBox(
      parent,
      lineW,
      0.012,
      bottomSpan,
      mats.panelLine,
      [xLine, cfg.bottomY, bottomMidZ],
      [0, 0, 0],
      false,
    );

    const handleDepth = cfg.flushHandles ? 0.016 : 0.034;
    addBox(
      parent,
      handleDepth,
      0.034,
      0.145,
      hMat,
      [side * (cfg.halfW + 0.014 + handleDepth * 0.45), cfg.handleY, cfg.midZ + 0.16],
      [0, 0, 0],
      false,
    );

    if (cfg.count === 4 && cfg.rearZ !== undefined) {
      addBox(
        parent,
        lineW,
        doorH * 0.88,
        0.011,
        mats.panelLine,
        [xLine, midY + 0.03, cfg.rearZ],
        [0, 0, 0],
        false,
      );
      if (!cfg.hiddenRearHandle) {
        addBox(
          parent,
          handleDepth,
          0.034,
          0.145,
          hMat,
          [side * (cfg.halfW + 0.014 + handleDepth * 0.45), cfg.handleY, cfg.rearZ + 0.16],
          [0, 0, 0],
          false,
        );
      }
    }
  }
}

/**
 * 조각된 사이드 미러 (부드러운 캡슐형 하우징)
 */
function addWingMirrors(
  parent: THREE.Object3D,
  z: number,
  y: number,
  halfW: number,
  capMat: THREE.Material,
  mats: CarMaterialSet,
): void {
  for (const side of [-1, 1]) {
    addBox(
      parent,
      0.09,
      0.034,
      0.056,
      mats.darkTrim,
      [side * (halfW + 0.035), y - 0.015, z],
      [0, 0, side * 0.18],
      false,
    );
    const housingGeo = new THREE.SphereGeometry(0.075, 16, 12);
    housingGeo.scale(1.18, 0.66, 0.86);
    addMesh(
      parent,
      housingGeo,
      capMat,
      [side * (halfW + 0.115), y + 0.016, z - 0.01],
      [0, side * -0.14, 0],
      true,
    );
    addBox(
      parent,
      0.13,
      0.068,
      0.01,
      mats.chrome,
      [side * (halfW + 0.115), y + 0.016, z - 0.062],
      [0, side * -0.14, 0],
      false,
    );
  }
}

/**
 * 전·후면 번호판
 */
function addLicensePlate(
  parent: THREE.Object3D,
  z: number,
  y: number,
  isFront: boolean,
  mats: CarMaterialSet,
  plateW = 0.46,
  plateH = 0.105,
  tiltX = 0,
): void {
  const dir = isFront ? 1 : -1;
  const g = new THREE.Group();
  g.position.set(0, y, z);
  g.rotation.x = tiltX;

  addBox(g, plateW + 0.035, plateH + 0.025, 0.02, mats.darkTrim, [0, 0, 0], [0, 0, 0], false);
  addBox(g, plateW, plateH, 0.014, mats.whiteTrim, [0, 0, dir * 0.008], [0, 0, 0], false);
  const blueMat = new THREE.MeshStandardMaterial({
    color: '#1d4ed8',
    roughness: 0.4,
    metalness: 0.1,
  });
  addBox(
    g,
    0.042,
    plateH - 0.008,
    0.008,
    blueMat,
    [-plateW * 0.5 + 0.025, 0, dir * 0.015],
    [0, 0, 0],
    false,
  );
  addBox(
    g,
    plateW * 0.62,
    0.022,
    0.006,
    mats.darkTrim,
    [0.03, 0, dir * 0.016],
    [0, 0, 0],
    false,
  );

  parent.add(g);
}

/**
 * 배기구 팁
 */
function addExhaustTips(
  parent: THREE.Object3D,
  xs: number[],
  z: number,
  y: number,
  radius: number,
  mats: CarMaterialSet,
  ovalScaleX = 1,
): void {
  for (const x of xs) {
    const outerGeo = new THREE.CylinderGeometry(radius, radius, 0.09, 18);
    outerGeo.rotateX(Math.PI / 2);
    const outer = addMesh(parent, outerGeo, mats.chrome, [x, y, z], [0, 0, 0], false);
    outer.scale.set(ovalScaleX, 1, 1);

    const innerGeo = new THREE.CylinderGeometry(radius * 0.78, radius * 0.78, 0.094, 16);
    innerGeo.rotateX(Math.PI / 2);
    const inner = addMesh(parent, innerGeo, mats.panelLine, [x, y, z - 0.005], [0, 0, 0], false);
    inner.scale.set(ovalScaleX, 1, 1);
  }
}

/**
 * 전·후면 3D 브랜드 엠블럼 부착 (제조사/혼합 모드에서 정답 전 마스크 원판으로 가림)
 */
function addBrandEmblems(
  parent: THREE.Object3D,
  carId: string,
  placement: EmblemPlacement,
  mats: CarMaterialSet,
  maxAnisotropy: number,
): void {
  const radius = placement.radius ?? 0.075;
  const logoTex = getBrandEmblemTexture(carId, maxAnisotropy);
  const maskTex = getEmblemMaskTexture(maxAnisotropy);

  const logoMat = new THREE.MeshStandardMaterial({
    map: logoTex,
    transparent: true,
    roughness: 0.22,
    metalness: 0.35,
  });
  const maskMat = new THREE.MeshStandardMaterial({
    map: maskTex,
    roughness: 0.85,
    metalness: 0.08,
  });

  const makeBadge = (
    pos: [number, number, number],
    isFront: boolean,
    tiltX = 0,
  ) => {
    const badgeGroup = new THREE.Group();
    badgeGroup.position.set(pos[0], pos[1], pos[2]);
    badgeGroup.rotation.y = isFront ? 0 : Math.PI;
    badgeGroup.rotation.x = tiltX;

    const bezelGeo = new THREE.CylinderGeometry(radius * 1.1, radius * 1.14, 0.018, 24);
    bezelGeo.rotateX(Math.PI / 2);
    addMesh(badgeGroup, bezelGeo, mats.chrome, [0, 0, 0], [0, 0, 0], false);

    const faceGeo = new THREE.CircleGeometry(radius, 24);
    const logoMesh = addMesh(badgeGroup, faceGeo, logoMat, [0, 0, 0.011], [0, 0, 0], false);
    logoMesh.userData.emblemRole = 'logo';

    const maskMesh = addMesh(
      badgeGroup,
      faceGeo.clone(),
      maskMat,
      [0, 0, 0.0125],
      [0, 0, 0],
      false,
    );
    maskMesh.userData.emblemRole = 'mask';
    maskMesh.visible = false;

    parent.add(badgeGroup);
  };

  makeBadge(placement.frontPos, true, placement.frontTiltX ?? 0);
  makeBadge(placement.rearPos, false, placement.rearTiltX ?? 0);
}

/**
 * 차량 내 엠블럼 가림(무광 원판) / 공개(실제 브랜드 로고) 전환
 */
export function setVehicleEmblemHidden(
  vehicleRoot: THREE.Object3D,
  hidden: boolean,
): void {
  vehicleRoot.traverse((obj) => {
    if (obj.userData?.emblemRole === 'logo') {
      obj.visible = !hidden;
    } else if (obj.userData?.emblemRole === 'mask') {
      obj.visible = hidden;
    }
  });
}

// ============================================================================
// 15개 차종별 정밀 곡면 실루엣 & 시그니처 디테일 빌더
// ============================================================================

/** 1. 현대 아이오닉 5 — 클램셸 보닛 + 포니 오마주 해치백 + 파라메트릭 픽셀 램프 */
function buildIoniq5(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.89;
  const wheelR = 0.36;
  const frontWZ = 1.46;
  const rearWZ = -1.46;
  const sillY = 0.21;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.28,
      frontZ: 2.28,
      sillY,
      rearBumperY: 0.28,
      frontChinY: 0.23,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.055,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.036,
      bevelThickness: 0.048,
      noseTaper: 0.05,
      tailTaper: 0.045,
      noseRoundness: 0.06,
      tailRoundness: 0.05,
      upperProfile: [
        [2.28, 0.56],
        [2.24, 0.84],
        [2.05, 0.94],
        [1.12, 1.0],
        [-1.98, 1.06],
        [-2.24, 0.98],
        [-2.28, 0.62],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 1.12,
      baseFrontY: 1.0,
      roofProfile: [
        [0.45, 1.58],
        [-0.48, 1.59],
        [-1.42, 1.55],
      ],
      baseRearZ: -2.02,
      baseRearY: 1.06,
      beltFrontW: W - 0.14,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.42,
      roofRearW: W - 0.44,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: -0.05,
      bPillarWidth: 0.09,
      cPillarBaseZ: -1.78,
      cPillarWidth: 0.18,
      hasRearSeats: true,
    },
    mats,
  );

  addBox(root, W - 0.44, 0.05, 0.22, mats.paint, [0, 1.56, -1.52], [-0.14, 0, 0]);

  const silverClad = new THREE.MeshStandardMaterial({
    color: '#9aa4b2',
    metalness: 0.52,
    roughness: 0.36,
  });
  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.25, W, sillY, 'turbine', mats, {
    archCladdingMat: silverClad,
  });

  for (const side of [-1, 1]) {
    const p1 = new THREE.Vector3(side * (W * 0.5 + 0.018), 0.94, 0.85);
    const p2 = new THREE.Vector3(side * (W * 0.5 + 0.018), 0.38, -0.95);
    addBeam(root, p1, p2, 0.014, 0.018, mats.panelLine, false);
    addBox(root, 0.04, 0.12, 2.02, silverClad, [side * (W * 0.5 - 0.005), sillY + 0.07, 0], [0, 0, 0], false);
  }

  addBox(root, W - 0.18, 0.2, 0.05, mats.windowTrim, [0, 0.77, 2.255]);
  for (const side of [-1, 1]) {
    for (const dx of [0.56, 0.74]) {
      addBox(root, 0.14, 0.13, 0.03, mats.headlightBucket, [side * dx, 0.77, 2.275], [0, 0, 0], false);
      addBox(root, 0.11, 0.1, 0.016, mats.headlight, [side * dx, 0.77, 2.288], [0, 0, 0], false);
      addBox(root, 0.055, 0.048, 0.02, mats.headlightBucket, [side * dx, 0.77, 2.294], [0, 0, 0], false);
    }
  }
  addBox(root, W - 0.28, 0.16, 0.06, mats.grilleMesh, [0, 0.38, 2.25]);
  addBox(root, W - 0.2, 0.06, 0.08, silverClad, [0, 0.27, 2.26]);
  addLicensePlate(root, 2.285, 0.54, true, mats);

  addBox(root, W - 0.16, 0.19, 0.05, mats.windowTrim, [0, 0.92, -2.245]);
  for (let i = -7; i <= 7; i++) {
    if (Math.abs(i) <= 1) continue;
    addBox(root, 0.065, 0.05, 0.02, mats.taillight, [i * 0.102, 0.95, -2.268], [0, 0, 0], false);
    addBox(root, 0.065, 0.05, 0.02, mats.taillight, [i * 0.102, 0.88, -2.268], [0, 0, 0], false);
  }
  addBox(root, W - 0.2, 0.14, 0.07, silverClad, [0, 0.36, -2.25]);
  addLicensePlate(root, -2.27, 0.64, false, mats);

  addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.92,
      midZ: -0.05,
      rearZ: -1.02,
      bottomY: 0.34,
      topY: 0.98,
      handleY: 0.84,
      halfW: W * 0.5,
      flushHandles: true,
    },
    mats,
  );
  addWingMirrors(root, 0.88, 1.02, W * 0.5 - 0.03, mats.paint, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.95, 2.15],
      frontTiltX: -0.44,
      rearPos: [0, 0.92, -2.275],
      radius: 0.068,
    },
    mats,
    maxAniso,
  );
}

/**
 * 2. 포르쉐 911 카레라 — 매끈한 곡면 패스트백 플라이라인 + 펜더 일체형 개구리눈 헤드램프 + 넓은 리어 펜더
 */
function buildPorsche911(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.86;
  const wheelR = 0.34;
  const frontWZ = 1.24;
  const rearWZ = -1.24;
  const sillY = 0.15;

  // 유선형 스플라인 곡면 차체 + 보닛 중앙 오목(프렁크) & 좌우 펜더 봉긋 + 와이드 리어 힙!
  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.24,
      frontZ: 2.24,
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.18,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.05,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.052,
      bevelThickness: 0.075,
      bevelSegments: 6,
      widthSteps: 10,
      noseTaper: 0.1,
      tailTaper: 0.06,
      noseRoundness: 0.17,
      tailRoundness: 0.14,
      sideBarrel: 0.036,
      hoodCrown: 0.0, // 커스텀 911 펜더/프렁크 조각으로 대체
      rearHaunch: 0.095, // 911 시그니처 넓은 뒷바퀴 펜더!
      rockerTuck: 0.055,
      upperProfile: [
        [2.24, 0.38],
        [2.16, 0.58],
        [1.92, 0.75],
        [1.52, 0.83],
        [1.04, 0.84],
        [0.15, 0.86],
        [-0.75, 0.91],
        [-1.38, 0.93],
        [-1.92, 0.88],
        [-2.18, 0.76],
        [-2.24, 0.48],
      ],
      customDeform: (x, y, z, halfW) => {
        const ax = Math.abs(x) / halfW;
        let dy = 0;
        // 전방(z > 1.0): 중앙 프렁크는 낮고 매끈하게 파이고, 좌우 펜더(ax ~ 0.65)는 개구리눈 곡면으로 자연스럽게 융기
        if (z > 0.95 && y > 0.52) {
          const zFade = Math.sin(
            THREE.MathUtils.clamp((z - 0.95) / 1.22, 0, 1) * Math.PI,
          );
          const topFade = THREE.MathUtils.clamp((y - 0.52) / 0.3, 0, 1);
          const centerDip = Math.exp(-Math.pow(ax / 0.42, 2)) * -0.065;
          const fenderSwell = Math.exp(-Math.pow((ax - 0.68) / 0.22, 2)) * 0.042;
          dy += (centerDip + fenderSwell) * zFade * topFade;
        }
        return [0, dy, 0];
      },
    },
    mats.paint,
  );
  root.add(lower);

  // 지붕 정점에서 뒤 엔진 덮개 끝까지 한 번에 매끄럽게 떨어지는 911 패스트백 플라이라인
  addGreenhouse(
    root,
    {
      baseFrontZ: 1.06,
      baseFrontY: 0.83,
      roofProfile: [
        [0.36, 1.24],
        [-0.1, 1.295],
        [-0.72, 1.2],
        [-1.36, 1.04],
        [-1.88, 0.9],
      ],
      baseRearZ: -2.02,
      baseRearY: 0.86,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.54,
      roofRearW: W - 0.58,
      roofThickness: 0.052,
      roofCrownY: 0.055,
      glassCurveZ: 0.12,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: -0.26,
      bPillarWidth: 0.05,
      cPillarBaseZ: -1.78,
      cPillarWidth: 0.15,
      hasRearSeats: false,
    },
    mats,
  );

  // 넓은 리어 트랙으로 와이드 펜더 채움
  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.27, W, sillY, 'carrera', mats, {
    rearTrackExtra: 0.065,
  });

  // 전면: 펜더 곡면 안에 매끈하게 매립된 911 타원형 개구리눈 헤드라이트 (위로 툭 튀어나오지 않음!)
  for (const side of [-1, 1]) {
    const lampGroup = new THREE.Group();
    // 펜더 전면 경사면 위에 정확히 밀착
    lampGroup.position.set(side * 0.61, 0.71, 1.94);
    lampGroup.rotation.set(0.58, side * 0.24, side * -0.06);

    // 얇은 크롬 외곽 타원 링
    const bezelGeo = new THREE.TorusGeometry(0.132, 0.014, 10, 26);
    bezelGeo.scale(0.86, 1.18, 1);
    addMesh(lampGroup, bezelGeo, mats.chrome, [0, 0, 0.004], [0, 0, 0], false);

    // 매립형 어두운 램프 하우징 디스크
    const bucketGeo = new THREE.CylinderGeometry(0.128, 0.128, 0.026, 24);
    bucketGeo.rotateX(Math.PI / 2);
    bucketGeo.scale(0.85, 1.16, 1);
    addMesh(lampGroup, bucketGeo, mats.headlightBucket, [0, 0, -0.008], [0, 0, 0], false);

    // 투명 곡면 유리 커버 느낌 + 중앙 프로젝터
    const bulbGeo = new THREE.SphereGeometry(0.058, 14, 12);
    bulbGeo.scale(1, 1, 0.55);
    addMesh(lampGroup, bulbGeo, mats.headlight, [0, 0, 0.008], [0, 0, 0], false);

    // 포르쉐 4점 LED 주간주행등
    for (const [dx, dy] of [
      [-0.055, 0.072],
      [0.055, 0.072],
      [-0.055, -0.072],
      [0.055, -0.072],
    ]) {
      addBox(lampGroup, 0.022, 0.022, 0.014, mats.headlight, [dx, dy, 0.012], [0, 0, 0], false);
    }
    root.add(lampGroup);
  }

  // 전면 하단 3분할 곡면 쿨링 인테이크
  addBox(root, 0.62, 0.17, 0.07, mats.grilleMesh, [0, 0.3, 2.2]);
  for (const side of [-1, 1]) {
    addBox(root, 0.42, 0.17, 0.08, mats.grilleMesh, [side * 0.56, 0.31, 2.11], [0, side * 0.24, 0]);
    addBox(root, 0.36, 0.02, 0.03, mats.darkTrim, [side * 0.56, 0.31, 2.15], [0, side * 0.24, 0], false);
    addBox(root, 0.26, 0.02, 0.025, mats.headlight, [side * 0.56, 0.43, 2.13], [0, side * 0.24, 0], false);
  }
  addLicensePlate(root, 2.235, 0.38, true, mats, 0.4, 0.09);

  // 후면: 엔진 데크 세로 루버 그릴 + 풀-와이드 곡선 레드 라이트바 + 트윈 타원 배기구
  addBox(root, 0.78, 0.03, 0.3, mats.darkTrim, [0, 0.89, -1.96], [-0.22, 0, 0], false);
  for (let i = -5; i <= 5; i++) {
    addBox(root, 0.015, 0.035, 0.26, mats.panelLine, [i * 0.064, 0.9, -1.96], [-0.22, 0, 0], false);
  }
  // 풀-와이드 911 테일램프 (좌우 살짝 곡면 감싸기)
  addBox(root, W - 0.42, 0.085, 0.05, mats.taillightHousing, [0, 0.74, -2.21]);
  addBox(root, W - 0.46, 0.04, 0.028, mats.taillight, [0, 0.74, -2.235]);
  for (const side of [-1, 1]) {
    addBox(root, 0.28, 0.085, 0.05, mats.taillightHousing, [side * 0.74, 0.74, -2.14], [0, side * -0.32, 0]);
    addBox(root, 0.26, 0.04, 0.028, mats.taillight, [side * 0.74, 0.74, -2.165], [0, side * -0.32, 0], false);
  }
  addBox(root, 1.32, 0.16, 0.08, mats.darkTrim, [0, 0.29, -2.18]);
  addExhaustTips(root, [-0.44, 0.44], -2.22, 0.29, 0.054, mats, 1.38);
  addLicensePlate(root, -2.235, 0.48, false, mats);

  addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.76,
      midZ: -0.44,
      bottomY: 0.24,
      topY: 0.83,
      handleY: 0.72,
      halfW: W * 0.5,
      flushHandles: true,
    },
    mats,
  );
  addWingMirrors(root, 0.66, 0.88, W * 0.5 - 0.04, mats.paint, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.66, 2.02],
      frontTiltX: -0.52,
      rearPos: [0, 0.81, -2.17],
      rearTiltX: 0.26,
      radius: 0.062,
    },
    mats,
    maxAniso,
  );
}

/** 3. 테슬라 사이버트럭 — 평면 스테인리스 삼각 쐐기 + 완전 밀폐 솔리드 루프(오픈카 현상 완전 해결) */
function buildCybertruck(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 2.02;
  const wheelR = 0.43;
  const frontWZ = 1.72;
  const rearWZ = -1.72;
  const sillY = 0.34;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.66,
      frontZ: 2.66,
      sillY,
      rearBumperY: 0.39,
      frontChinY: 0.38,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.065,
      trapezoidArches: true,
      width: W,
      smooth: false,
      bevelSize: 0.008,
      bevelThickness: 0.01,
      noseTaper: 0.02,
      tailTaper: 0.015,
      rockerTuck: 0.02,
      upperProfile: [
        [2.66, 0.94],
        [2.56, 1.06],
        [1.56, 1.16],
        [-2.66, 1.24],
        [-2.66, 0.56],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 사이버트럭 전용: 짙은 선팅 유리 + 두꺼운 스테인리스 외골격 삼각 지붕 프레임 (어느 각도에서도 절대 사라지지 않음!)
  addGreenhouse(
    root,
    {
      baseFrontZ: 1.62,
      baseFrontY: 1.15,
      roofProfile: [
        [0.24, 1.78],
        [-1.08, 1.54],
      ],
      baseRearZ: -1.12,
      baseRearY: 1.22,
      beltFrontW: W - 0.14,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.5,
      roofRearW: W - 0.48,
      roofThickness: 0.068,
      roofCrownY: 0,
      glassCurveZ: 0,
      smooth: false,
      roofMat: mats.paint,
      aPillarMat: mats.paint,
      cPillarMat: mats.paint,
      bPillarZ: 0.06,
      bPillarWidth: 0.085,
      cPillarBaseZ: -1.08,
      cPillarWidth: 0.13,
      sunroofInset: false,
      hasRearSeats: true,
    },
    mats,
  );

  // 진한 반사 선팅 유리 재질 (DoubleSide + 스튜디오 반사 강화로 앞 3/4 시점에서도 지붕·앞유리가 또렷하게 닫혀 보임)
  const cyberDarkGlass = new THREE.MeshPhysicalMaterial({
    color: '#111c2b',
    metalness: 0.34,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 2.35,
    side: THREE.DoubleSide,
  });

  // 두꺼운 스테인리스 재질 (DoubleSide 보장)
  const cyberFrameSteel = mats.paint.clone();
  cyberFrameSteel.side = THREE.DoubleSide;

  // 1) 전면 경사 진한 선팅 앞유리 패널 (어두운 배경과 구분되는 선명한 반사 + DoubleSide)
  const wsP1 = new THREE.Vector3(0, 1.16, 1.62);
  const wsP2 = new THREE.Vector3(0, 1.79, 0.24);
  const wsLen = wsP1.distanceTo(wsP2);
  const wsMid = new THREE.Vector3().addVectors(wsP1, wsP2).multiplyScalar(0.5);
  const wsPitch = Math.atan2(wsP2.y - wsP1.y, wsP1.z - wsP2.z); // 앞쪽(+z)이 낮고 뒤쪽(-z)이 높음 -> +rotX
  const wsGeo = new THREE.PlaneGeometry(W - 0.48, wsLen);
  wsGeo.rotateX(-Math.PI / 2); // 평면을 XZ 수평으로 눕힌 뒤 경사 회전
  addMesh(root, wsGeo, cyberDarkGlass, [wsMid.x, wsMid.y + 0.008, wsMid.z], [wsPitch, 0, 0], false);

  // 2) 상단 진한 선팅 지붕 유리 패널 (정점 0.24 -> 후면 -1.08, 불투명 DoubleSide로 오픈카 현상 100% 차단)
  const rfP1 = new THREE.Vector3(0, 1.79, 0.24);
  const rfP2 = new THREE.Vector3(0, 1.55, -1.08);
  const rfLen = rfP1.distanceTo(rfP2);
  const rfMid = new THREE.Vector3().addVectors(rfP1, rfP2).multiplyScalar(0.5);
  const rfPitch = -Math.atan2(rfP1.y - rfP2.y, rfP1.z - rfP2.z); // 앞쪽(+z)이 높고 뒤쪽(-z)이 낮음 -> -rotX
  const rfGlassGeo = new THREE.BoxGeometry(W - 0.62, 0.045, rfLen);
  addMesh(root, rfGlassGeo, cyberDarkGlass, [rfMid.x, rfMid.y, rfMid.z], [rfPitch, 0, 0], true);

  // 3) 두꺼운 스테인리스 삼각 외골격 프레임 (좌우 캔트레일 아치 + 정점/후면 굵은 가로 빔)
  for (const side of [-1, 1]) {
    const frontCowl = new THREE.Vector3(side * (W * 0.5 - 0.1), 1.17, 1.63);
    const roofPeak = new THREE.Vector3(side * (W * 0.5 - 0.25), 1.81, 0.24);
    const roofRearCorner = new THREE.Vector3(side * (W * 0.5 - 0.24), 1.56, -1.08);
    const tailCorner = new THREE.Vector3(side * (W * 0.5 - 0.1), 1.24, -2.65);

    // 전면 A-필러 두꺼운 스테인리스 빔
    addBeam(root, frontCowl, roofPeak, 0.125, 0.115, cyberFrameSteel);
    // 지붕 좌우 두꺼운 스테인리스 레일
    addBeam(root, roofPeak, roofRearCorner, 0.125, 0.115, cyberFrameSteel);
    // 후면 세일 상단 연속 스테인리스 레일
    addBeam(root, roofRearCorner, tailCorner, 0.115, 0.105, cyberFrameSteel);
  }
  // 정점(Peak) & 후면 지붕 경계 두꺼운 스테인리스 가로 프레임 빔 (앞 3/4 시점에서 삼각 지붕 윤곽을 선명하게 강조)
  addBox(root, W - 0.42, 0.075, 0.12, cyberFrameSteel, [0, 1.805, 0.24]);
  addBox(root, W - 0.42, 0.07, 0.11, cyberFrameSteel, [0, 1.555, -1.08]);

  // 사이버트럭 뒤쪽 삼각형 스테인리스 사이드 세일 필러 (외향 와인딩 보정 + DoubleSide)
  for (const side of [-1, 1]) {
    const sailShape = new THREE.Shape();
    sailShape.moveTo(-2.66, 1.23);
    sailShape.lineTo(-1.08, 1.21);
    sailShape.lineTo(-1.08, 1.55);
    sailShape.closePath();
    const sailGeo = new THREE.ExtrudeGeometry(sailShape, {
      depth: 0.11,
      bevelEnabled: false,
    });
    sailGeo.translate(0, 0, -0.055);
    sailGeo.rotateY(-Math.PI / 2);
    ensureOutwardWinding(sailGeo);
    sailGeo.computeVertexNormals();
    addMesh(root, sailGeo, cyberFrameSteel, [side * (W * 0.5 - 0.19), 0, 0]);
  }

  // 경사진 블랙 전동 볼트 토노 커버 (앞쪽 -1.08이 높고 뒤쪽 -2.64가 낮게 밀착)
  const bedP1 = new THREE.Vector3(0, 1.52, -1.08);
  const bedP2 = new THREE.Vector3(0, 1.24, -2.64);
  const bedLen = bedP1.distanceTo(bedP2);
  const bedMid = new THREE.Vector3().addVectors(bedP1, bedP2).multiplyScalar(0.5);
  const bedAngle = -Math.atan2(bedP1.y - bedP2.y, bedP1.z - bedP2.z);
  addBox(
    root,
    W - 0.44,
    0.048,
    bedLen,
    mats.darkTrim,
    [bedMid.x, bedMid.y, bedMid.z],
    [bedAngle, 0, 0],
  );

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.31, W, sillY, 'cyber', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.065,
    trapezoidCladding: true,
  });

  addBox(root, W - 0.04, 0.055, 0.04, mats.headlightBucket, [0, 1.03, 2.65]);
  addBox(root, W - 0.06, 0.032, 0.028, mats.headlight, [0, 1.03, 2.67]);
  addBox(root, W + 0.02, 0.28, 0.16, mats.darkTrim, [0, 0.52, 2.64]);
  for (const side of [-1, 1]) {
    addBox(root, 0.26, 0.05, 0.03, mats.headlight, [side * 0.72, 0.58, 2.71], [0, 0, 0], false);
  }
  addLicensePlate(root, 2.71, 0.46, true, mats, 0.42, 0.095);

  addBox(root, W - 0.06, 0.068, 0.04, mats.taillightHousing, [0, 1.18, -2.655]);
  addBox(root, W - 0.08, 0.042, 0.026, mats.taillight, [0, 1.18, -2.676]);
  addBox(root, W + 0.02, 0.24, 0.14, mats.darkTrim, [0, 0.48, -2.65]);
  addLicensePlate(root, -2.67, 0.74, false, mats, 0.44, 0.105);

  addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.06,
      midZ: 0.06,
      rearZ: -0.98,
      bottomY: 0.42,
      topY: 1.18,
      handleY: 1.04,
      halfW: W * 0.5 - 0.01,
      handleMat: mats.darkTrim,
      flushHandles: true,
    },
    mats,
  );
  addWingMirrors(root, 1.12, 1.19, W * 0.5 - 0.04, mats.darkTrim, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.84, 2.665],
      rearPos: [0, 0.96, -2.67],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

/** 4. 메르세데스-벤츠 G-클래스 — 완벽히 각진 박스 + 보닛 방향지시등 + 후면 스페어타이어 */
function buildGClass(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.92;
  const wheelR = 0.42;
  const frontWZ = 1.44;
  const rearWZ = -1.44;
  const sillY = 0.34;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.24,
      frontZ: 2.26,
      sillY,
      rearBumperY: 0.38,
      frontChinY: 0.38,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.065,
      width: W - 0.12,
      smooth: false,
      bevelSize: 0.015,
      bevelThickness: 0.018,
      noseTaper: 0.015,
      tailTaper: 0.01,
      rockerTuck: 0.01,
      upperProfile: [
        [2.26, 0.56],
        [2.24, 1.14],
        [0.98, 1.18],
        [-2.22, 1.18],
        [-2.24, 0.56],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 0.96,
      baseFrontY: 1.17,
      roofProfile: [
        [0.72, 1.94],
        [-2.14, 1.94],
      ],
      baseRearZ: -2.2,
      baseRearY: 1.18,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.28,
      roofRearW: W - 0.28,
      roofThickness: 0.058,
      roofCrownY: 0,
      glassCurveZ: 0,
      smooth: false,
      aPillarMat: mats.paint,
      cPillarMat: mats.paint,
      bPillarZ: -0.05,
      bPillarWidth: 0.09,
      cPillarBaseZ: -1.16,
      cPillarWidth: 0.11,
      dPillarZ: -2.16,
      dPillarWidth: 0.13,
      hasRearSeats: true,
    },
    mats,
  );

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.29, W - 0.12, sillY, 'amg5', mats, {
    trackHalfOverride: W * 0.5 - 0.145,
    archCladdingMat: mats.paint,
    archClearance: 0.065,
  });

  for (const side of [-1, 1]) {
    addBox(root, 0.045, 0.065, 4.3, mats.darkTrim, [side * ((W - 0.12) * 0.5 + 0.015), 1.0, 0], [0, 0, 0], false);
    addBox(root, 0.16, 0.05, 1.92, mats.chrome, [side * (W * 0.5 - 0.04), 0.34, 0], [0, 0, 0], false);
    addBox(root, 0.09, 0.065, 0.15, mats.darkTrim, [side * 0.72, 1.2, 1.94]);
    addBox(root, 0.078, 0.04, 0.06, mats.amberLight, [side * 0.72, 1.21, 2.015], [0, 0, 0], false);
  }

  addBox(root, 0.88, 0.34, 0.06, mats.grilleMesh, [0, 0.94, 2.25]);
  for (const gy of [0.85, 0.94, 1.03]) {
    addBox(root, 0.84, 0.025, 0.04, mats.chrome, [0, gy, 2.275], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    addBox(root, 0.3, 0.28, 0.05, mats.darkTrim, [side * 0.64, 0.94, 2.245]);
    const haloGeo = new THREE.TorusGeometry(0.105, 0.016, 8, 22);
    addMesh(root, haloGeo, mats.headlight, [side * 0.64, 0.94, 2.278], [0, 0, 0], false);
    const bulbGeo = new THREE.CircleGeometry(0.088, 18);
    addMesh(root, bulbGeo, mats.headlightBucket, [side * 0.64, 0.94, 2.274], [0, 0, 0], false);
    addMesh(root, new THREE.SphereGeometry(0.048, 12, 10), mats.headlight, [side * 0.64, 0.94, 2.278], [0, 0, 0], false);
  }
  addBox(root, W - 0.02, 0.24, 0.16, mats.darkTrim, [0, 0.56, 2.28]);
  addBox(root, 0.72, 0.12, 0.06, mats.grilleMesh, [0, 0.56, 2.345], [0, 0, 0], false);
  addLicensePlate(root, 2.36, 0.56, true, mats, 0.44, 0.1);

  const spareRingGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.25, 28);
  spareRingGeo.rotateX(Math.PI / 2);
  addMesh(root, spareRingGeo, mats.chrome, [0, 1.04, -2.38]);
  const spareFaceGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.265, 28);
  spareFaceGeo.rotateX(Math.PI / 2);
  addMesh(root, spareFaceGeo, mats.paint, [0, 1.04, -2.385]);

  for (const side of [-1, 1]) {
    addBox(root, 0.24, 0.11, 0.05, mats.taillightHousing, [side * 0.68, 0.78, -2.245]);
    addBox(root, 0.21, 0.08, 0.024, mats.taillight, [side * 0.68, 0.78, -2.268], [0, 0, 0], false);
  }
  addBox(root, W - 0.02, 0.2, 0.14, mats.darkTrim, [0, 0.48, -2.26]);
  addLicensePlate(root, -2.32, 0.52, false, mats, 0.4, 0.1);

  addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.88,
      midZ: -0.05,
      rearZ: -1.12,
      bottomY: 0.44,
      topY: 1.16,
      handleY: 1.02,
      halfW: (W - 0.12) * 0.5 - 0.01,
      handleMat: mats.darkTrim,
    },
    mats,
  );
  addWingMirrors(root, 0.84, 1.24, (W - 0.12) * 0.5, mats.paint, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.94, 2.29],
      rearPos: [0, 1.04, -2.525],
      radius: 0.095,
    },
    mats,
    maxAniso,
  );
}

/** 5. 페라리 F40 — 초저상 쐐기 + 일체형 대형 리어 윙 + 원형 4구 테일램프 + 3구 배기구 */
function buildFerrariF40(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.98;
  const wheelR = 0.34;
  const frontWZ = 1.24;
  const rearWZ = -1.24;
  const sillY = 0.13;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.22,
      frontZ: 2.22,
      sillY,
      rearBumperY: 0.21,
      frontChinY: 0.15,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.036,
      bevelThickness: 0.048,
      noseTaper: 0.09,
      tailTaper: 0.025,
      noseRoundness: 0.1,
      tailRoundness: 0.03,
      rearHaunch: 0.04,
      upperProfile: [
        [2.22, 0.34],
        [2.12, 0.54],
        [1.58, 0.72],
        [0.92, 0.78],
        [-1.32, 0.84],
        [-2.2, 0.84],
        [-2.22, 0.42],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 0.96,
      baseFrontY: 0.77,
      roofProfile: [
        [0.28, 1.13],
        [-0.16, 1.145],
        [-0.58, 1.11],
      ],
      baseRearZ: -1.82,
      baseRearY: 0.84,
      beltFrontW: W - 0.34,
      beltRearW: W - 0.44,
      roofFrontW: W - 0.64,
      roofRearW: W - 0.68,
      roofThickness: 0.048,
      roofCrownY: 0.035,
      smooth: true,
      bPillarZ: -0.32,
      bPillarWidth: 0.07,
      cPillarBaseZ: -1.78,
      cPillarWidth: 0.15,
      hasRearSeats: false,
    },
    mats,
  );

  addBox(root, 0.58, 0.12, 0.72, mats.caliper, [0, 0.86, -1.16], [-0.14, 0, 0], false);
  for (let i = 0; i < 6; i++) {
    addBox(root, 0.88, 0.012, 0.04, mats.darkTrim, [0, 1.04 - i * 0.03, -0.78 - i * 0.16], [0, 0, 0], false);
  }

  for (const side of [-1, 1]) {
    const endplateShape = new THREE.Shape();
    endplateShape.moveTo(-2.22, 0.78);
    endplateShape.lineTo(-1.82, 0.78);
    endplateShape.lineTo(-1.92, 1.16);
    endplateShape.lineTo(-2.24, 1.16);
    endplateShape.closePath();
    const rawEp = new THREE.ExtrudeGeometry(endplateShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
    });
    rawEp.translate(0, 0, -0.03);
    rawEp.rotateY(-Math.PI / 2);
    const epGeo = finalizeBodyGeometry(rawEp, true);
    addMesh(root, epGeo, mats.paint, [side * (W * 0.5 - 0.05), 0, 0]);
  }
  addBox(root, W - 0.08, 0.048, 0.3, mats.paint, [0, 1.135, -2.08], [0.06, 0, 0]);

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.28, W, sillY, 'star5', mats);

  for (const side of [-1, 1]) {
    addBox(root, 0.018, 0.024, 4.18, mats.panelLine, [side * (W * 0.5 + 0.018), 0.54, 0], [0, 0, 0], false);
    addBox(root, 0.05, 0.16, 0.38, mats.darkTrim, [side * (W * 0.5 + 0.005), 0.62, -0.58], [0, 0, 0], false);
  }

  for (const side of [-1, 1]) {
    addBox(root, 0.34, 0.016, 0.26, mats.panelLine, [side * 0.62, 0.66, 1.72], [0.16, 0, 0], false);
    addBox(root, 0.38, 0.11, 0.06, mats.headlightBucket, [side * 0.64, 0.5, 2.1], [0, side * 0.14, 0]);
    addBox(root, 0.19, 0.075, 0.03, mats.headlight, [side * 0.56, 0.5, 2.13], [0, side * 0.14, 0], false);
    addBox(root, 0.12, 0.065, 0.03, mats.amberLight, [side * 0.74, 0.5, 2.12], [0, side * 0.14, 0], false);
  }
  addBox(root, 1.44, 0.16, 0.08, mats.grilleMesh, [0, 0.27, 2.18]);
  addBox(root, W - 0.16, 0.035, 0.12, mats.darkTrim, [0, 0.155, 2.17]);
  addLicensePlate(root, 2.225, 0.35, true, mats, 0.36, 0.085);

  addBox(root, W - 0.16, 0.26, 0.05, mats.grilleMesh, [0, 0.66, -2.205]);
  for (const side of [-1, 1]) {
    for (const [dx, isOuter] of [
      [0.54, false],
      [0.76, true],
    ] as [number, boolean][]) {
      const ringGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.04, 20);
      ringGeo.rotateX(Math.PI / 2);
      addMesh(root, ringGeo, mats.taillightHousing, [side * dx, 0.66, -2.22], [0, 0, 0], false);
      const lensGeo = new THREE.CylinderGeometry(0.066, 0.066, 0.046, 18);
      lensGeo.rotateX(Math.PI / 2);
      addMesh(
        root,
        lensGeo,
        isOuter ? mats.taillight : mats.amberLight,
        [side * dx, 0.66, -2.225],
        [0, 0, 0],
        false,
      );
    }
  }
  addBox(root, 1.56, 0.18, 0.1, mats.darkTrim, [0, 0.26, -2.18]);
  addExhaustTips(root, [-0.11, 0, 0.11], -2.23, 0.28, 0.042, mats);
  addLicensePlate(root, -2.23, 0.44, false, mats, 0.38, 0.09);

  addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.72,
      midZ: -0.42,
      bottomY: 0.22,
      topY: 0.76,
      handleY: 0.64,
      halfW: W * 0.5,
      handleMat: mats.darkTrim,
      flushHandles: true,
    },
    mats,
  );
  addWingMirrors(root, 0.64, 0.84, W * 0.5 - 0.06, mats.paint, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.58, 2.04],
      frontTiltX: -0.38,
      rearPos: [0, 0.66, -2.235],
      radius: 0.06,
    },
    mats,
    maxAniso,
  );
}

/**
 * 6. 토요타 프리우스 — 앞쪽 꼭대기 물방울(Teardrop) 루프라인 + 짧게 잘린 높은 꽁무니 + 얇은 헤드램프
 */
function buildPrius(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.78;
  const wheelR = 0.34;
  const frontWZ = 1.36;
  const rearWZ = -1.34;
  const sillY = 0.18;

  // 부드러운 물방울 곡면 하부 차체 + 높게 치솟아 짧게 잘린 캄백 꽁무니
  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.22,
      frontZ: 2.26,
      sillY,
      rearBumperY: 0.29,
      frontChinY: 0.21,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.05,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.05,
      bevelThickness: 0.068,
      bevelSegments: 6,
      widthSteps: 10,
      noseTaper: 0.12,
      tailTaper: 0.07,
      noseRoundness: 0.16,
      tailRoundness: 0.11,
      sideBarrel: 0.036,
      hoodCrown: 0.034,
      upperProfile: [
        [2.26, 0.4],
        [2.18, 0.6],
        [1.92, 0.77],
        [1.46, 0.87],
        [0.45, 0.94],
        [-0.85, 1.02],
        [-1.96, 1.07],
        [-2.18, 1.04],
        [-2.22, 0.82],
        [-2.22, 0.52],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  // 프리우스 핵심: 앞쪽에 위치한 둥근 지붕 꼭대기(z ≈ +0.25) -> 뒤로 길고 완만하게 떨어지는 물방울 아치 -> 짧게 잘린 높은 꽁무니!
  addGreenhouse(
    root,
    {
      baseFrontZ: 1.46,
      baseFrontY: 0.87,
      roofProfile: [
        [0.52, 1.41],
        [0.16, 1.465], // 앞쪽 물방울 꼭대기!
        [-0.48, 1.42],
        [-1.22, 1.3],
        [-1.96, 1.15], // 길게 내려온 뒤 높게 잘리는 캄백 엣지
      ],
      baseRearZ: -2.18,
      baseRearY: 1.04,
      beltFrontW: W - 0.15,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.44,
      roofRearW: W - 0.5,
      roofThickness: 0.052,
      roofCrownY: 0.05,
      glassCurveZ: 0.11,
      smooth: true,
      aPillarMat: mats.paint,
      cPillarMat: mats.windowTrim,
      bPillarZ: -0.08,
      bPillarWidth: 0.07,
      cPillarBaseZ: -1.78,
      cPillarWidth: 0.12,
      hasRearSeats: true,
    },
    mats,
  );

  // 짧게 잘린 높은 꽁무니 끝단 블랙 에어로 덕테일 스포일러
  addBox(root, W - 0.48, 0.042, 0.16, mats.windowTrim, [0, 1.135, -2.08], [-0.14, 0, 0]);

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.23, W, sillY, 'turbine', mats);

  // 전면: 날렵하고 얇은 헤드램프 + 슬림 블랙 노즈 슬롯 (둥근 물방울 노즈에 밀착)
  addBox(root, W - 0.46, 0.042, 0.045, mats.windowTrim, [0, 0.65, 2.21]);
  for (const side of [-1, 1]) {
    addBox(root, 0.34, 0.06, 0.045, mats.headlightBucket, [side * 0.58, 0.67, 2.13], [0, side * 0.28, 0]);
    // 얇은 날렵한 LED 라이트바 + C-훅 포인트
    addBox(root, 0.32, 0.022, 0.022, mats.headlight, [side * 0.58, 0.685, 2.155], [0, side * 0.28, 0], false);
    addBox(root, 0.16, 0.018, 0.022, mats.headlight, [side * 0.62, 0.648, 2.15], [0, side * 0.28, 0], false);
  }
  addBox(root, 1.1, 0.2, 0.07, mats.grilleMesh, [0, 0.35, 2.22]);
  addLicensePlate(root, 2.26, 0.44, true, mats, 0.42, 0.095);

  // 후면: 높게 잘린 캄백 테일 위 슬림 블랙 밴드 + 레드 LED 라이트바
  addBox(root, W - 0.26, 0.13, 0.05, mats.windowTrim, [0, 0.99, -2.205]);
  addBox(root, W - 0.3, 0.038, 0.026, mats.taillight, [0, 1.0, -2.23], [0, 0, 0], false);
  addBox(root, W - 0.26, 0.18, 0.07, mats.darkTrim, [0, 0.38, -2.19]);
  addLicensePlate(root, -2.23, 0.66, false, mats);

  // 4도어 (뒷문 C필러 히든 손잡이)
  addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.94,
      midZ: -0.08,
      rearZ: -1.08,
      bottomY: 0.28,
      topY: 0.93,
      handleY: 0.81,
      halfW: W * 0.5,
      hiddenRearHandle: true,
    },
    mats,
  );
  addWingMirrors(root, 0.9, 0.94, W * 0.5 - 0.03, mats.paint, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.72, 2.13],
      frontTiltX: -0.45,
      rearPos: [0, 0.88, -2.225],
      radius: 0.06,
    },
    mats,
    maxAniso,
  );
}

/**
 * 7. 포드 머스탱 GT — 긴 보닛 + 짧은 트렁크 + 패스트백 지붕 + 앞으로 기운 상어 코 + 세로 3줄 테일램프
 */
function buildMustang(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.92;
  const wheelR = 0.35;
  const frontWZ = 1.38;
  const rearWZ = -1.34;
  const sillY = 0.16;

  // 앞으로 기운 상어 코(상단 브로우가 하단 범퍼보다 앞으로 돌출) + 긴 보닛 + 짧은 트렁크 + 두 줄 파워돔
  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.32,
      frontZ: 2.26, // 하단 범퍼 립은 안쪽으로 들어가 상어 코 경사 극대화
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.18,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.052,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.04,
      bevelThickness: 0.058,
      bevelSegments: 5,
      widthSteps: 12,
      noseTaper: 0.068,
      tailTaper: 0.055,
      noseRoundness: 0.085,
      tailRoundness: 0.08,
      sideBarrel: 0.032,
      hoodCrown: 0.018,
      rearHaunch: 0.075,
      upperProfile: [
        [2.29, 0.44],
        [2.39, 0.77], // 앞으로 공격적으로 기울어진 상어 코 상단!
        [2.28, 0.87],
        [1.54, 0.92],
        [0.68, 0.93], // 길게 빠진 머슬카 보닛
        [-0.9, 0.96],
        [-1.78, 0.98],
        [-2.24, 0.95], // 짧은 트렁크 데크
        [-2.32, 0.88],
        [-2.32, 0.46],
      ],
      customDeform: (x, y, z, halfW) => {
        const ax = Math.abs(x) / halfW;
        // 보닛 위 선명한 두 줄 파워돔 융기 (좌우 ax ≈ 0.34 위치에 쌍줄 릿지)
        if (z > 0.72 && z < 2.24 && y > 0.78) {
          const zFade = Math.sin(
            THREE.MathUtils.clamp((z - 0.72) / 1.52, 0, 1) * Math.PI,
          );
          const twinPowerDome =
            Math.exp(-Math.pow((ax - 0.34) / 0.13, 2)) * 0.046 +
            Math.exp(-Math.pow(ax / 0.26, 2)) * 0.018;
          return [0, twinPowerDome * zFade, 0];
        }
        return [0, 0, 0];
      },
    },
    mats.paint,
  );
  root.add(lower);

  // 뒤로 물러난 캐빈 + 트렁크 끝까지 매끈히 내려가는 머스탱 패스트백 지붕
  addGreenhouse(
    root,
    {
      baseFrontZ: 0.68,
      baseFrontY: 0.93,
      roofProfile: [
        [0.06, 1.36],
        [-0.44, 1.385],
        [-1.14, 1.26],
        [-1.84, 0.99],
      ],
      baseRearZ: -1.98,
      baseRearY: 0.96,
      beltFrontW: W - 0.18,
      beltRearW: W - 0.18,
      roofFrontW: W - 0.5,
      roofRearW: W - 0.54,
      roofThickness: 0.05,
      roofCrownY: 0.04,
      glassCurveZ: 0.09,
      smooth: true,
      bPillarZ: -0.48,
      bPillarWidth: 0.065,
      cPillarBaseZ: -1.86,
      cPillarWidth: 0.2,
      hasRearSeats: true,
    },
    mats,
  );

  // 보닛 위 두 줄 파워돔 입체 릿지 + 트윈 블랙 히트 벤트 + 화이트 레이싱 스트라이프 (베벨 표면 위로 또렷하게 배치)
  for (const side of [-1, 1]) {
    // 두 줄 파워돔 입체 캐릭터 스트레이크 (차체색 도장 + 측면 미세 그림자 홈)
    addBox(root, 0.11, 0.032, 1.36, mats.paint, [side * 0.34, 0.992, 1.52], [0.048, side * -0.03, 0]);
    addBox(root, 0.014, 0.014, 1.34, mats.panelLine, [side * 0.4, 0.986, 1.52], [0.048, side * -0.03, 0], false);
    // 보닛 좌우 블랙 히트 익스트랙터 벤트
    addBox(root, 0.16, 0.022, 0.24, mats.darkTrim, [side * 0.22, 0.994, 1.46], [0.05, 0, 0], false);
    addBox(root, 0.12, 0.016, 0.18, mats.grilleMesh, [side * 0.22, 1.002, 1.46], [0.05, 0, 0], false);
    // 보닛 중앙 트윈 레이싱 스트라이프
    addBox(root, 0.13, 0.01, 1.44, mats.whiteTrim, [side * 0.11, 0.985, 1.54], [0.05, 0, 0], false);
  }
  // 짧은 트렁크 끝 리어 립 스포일러
  addBox(root, W - 0.36, 0.062, 0.16, mats.darkTrim, [0, 0.985, -2.24], [-0.18, 0, 0]);

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.27, W, sillY, 'yspoke', mats, {
    rearTrackExtra: 0.045,
  });

  // 전면: 진짜 6각형 검은 그릴 (상어 코 경사에 맞춰 전방으로 또렷하게 돌출!)
  const makeHexShape = (topW: number, midW: number, h: number) => {
    const s = new THREE.Shape();
    const hh = h * 0.5;
    s.moveTo(-topW * 0.5, hh);
    s.lineTo(topW * 0.5, hh);
    s.lineTo(midW * 0.5, 0.02);
    s.lineTo(topW * 0.46, -hh);
    s.lineTo(-topW * 0.46, -hh);
    s.lineTo(-midW * 0.5, 0.02);
    s.closePath();
    return s;
  };

  const frontFascia = new THREE.Group();
  frontFascia.position.set(0, 0.65, 2.385);
  frontFascia.rotation.x = 0.24; // 앞으로 기운 상어 코 각도!
  root.add(frontFascia);

  // 육각형 글로스 블랙 외곽 베젤
  const hexFrameGeo = new THREE.ExtrudeGeometry(makeHexShape(0.84, 1.06, 0.3), {
    depth: 0.075,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  });
  ensureOutwardWinding(hexFrameGeo);
  addMesh(frontFascia, hexFrameGeo, mats.windowTrim, [0, 0, -0.02]);

  // 육각형 내부 허니콤 그릴 메시
  const hexMeshGeo = new THREE.ExtrudeGeometry(makeHexShape(0.76, 0.96, 0.24), {
    depth: 0.06,
    bevelEnabled: false,
  });
  ensureOutwardWinding(hexMeshGeo);
  addMesh(frontFascia, hexMeshGeo, mats.grilleMesh, [0, 0, 0.008], [0, 0, 0], false);

  // 머스탱 GT 시그니처 그릴 내부 좌우 수직 송곳니 흡기구(Fangs)
  for (const side of [-1, 1]) {
    addBox(frontFascia, 0.042, 0.23, 0.045, mats.darkTrim, [side * 0.33, 0, 0.06], [0, 0, side * 0.16], false);
    addBox(frontFascia, 0.018, 0.2, 0.02, mats.paint, [side * 0.34, 0, 0.078], [0, 0, side * 0.16], false);
  }

  // 양쪽 날카로운 LED 헤드램프 + 뚜렷한 세로 3줄 발광 주간등(Tri-bar DRL) + 공격형 눈썹 트림
  for (const side of [-1, 1]) {
    const hlGroup = new THREE.Group();
    hlGroup.position.set(side * 0.66, 0.75, 2.365);
    hlGroup.rotation.set(0.16, side * 0.25, side * -0.05);

    // 어두운 날카로운 헤드램프 하우징 & 상단 앵그리 브로우
    addBox(hlGroup, 0.42, 0.115, 0.075, mats.headlightBucket, [0, 0, 0]);
    addBox(hlGroup, 0.44, 0.026, 0.088, mats.windowTrim, [0, 0.062, 0.008], [0, 0, 0], false);

    // 머스탱 시그니처 세로 3줄 발광 주간등(Tri-bar DRL) — 안쪽 3줄 뚜렷하게 발광
    for (let k = 0; k < 3; k++) {
      addBox(
        hlGroup,
        0.028,
        0.082,
        0.026,
        mats.headlight,
        [side * (-0.13 + k * 0.068), -0.002, 0.036],
        [0, 0, side * -0.22],
        false,
      );
    }
    // 바깥쪽 LED 메인 프로젝터 2구
    addBox(hlGroup, 0.072, 0.054, 0.026, mats.headlight, [side * 0.11, 0, 0.035], [0, 0, 0], false);
    addBox(hlGroup, 0.052, 0.044, 0.024, mats.headlight, [side * 0.17, 0.004, 0.03], [0, 0, 0], false);

    root.add(hlGroup);

    // 좌우 하단 대형 범퍼 브레이크 덕트 공기구 + 수직 에어로 핀
    addBox(root, 0.4, 0.2, 0.09, mats.windowTrim, [side * 0.66, 0.36, 2.275], [0, side * 0.22, 0]);
    addBox(root, 0.34, 0.15, 0.07, mats.grilleMesh, [side * 0.66, 0.36, 2.295], [0, side * 0.22, 0], false);
    addBox(root, 0.026, 0.16, 0.05, mats.darkTrim, [side * 0.56, 0.36, 2.32], [0, side * 0.22, side * 0.18], false);
  }

  // 하단 와이드 사다리꼴 범퍼 그릴 & 돌출 프론트 스플리터
  addBox(root, 0.94, 0.17, 0.09, mats.windowTrim, [0, 0.32, 2.315]);
  addBox(root, 0.86, 0.13, 0.07, mats.grilleMesh, [0, 0.32, 2.335], [0, 0, 0], false);
  addBox(root, W - 0.12, 0.044, 0.18, mats.darkTrim, [0, 0.185, 2.33]);
  addLicensePlate(root, 2.375, 0.43, true, mats, 0.4, 0.09);

  // 후면: 글로스 블랙 패널 + 머스탱 시그니처 세로 3줄 발광 레드 테일램프 + 쿼드 배기구!
  addBox(root, W - 0.2, 0.27, 0.05, mats.windowTrim, [0, 0.76, -2.295]);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      addBox(
        root,
        0.072,
        0.21,
        0.038,
        mats.taillight,
        [side * (0.5 + k * 0.13), 0.76, -2.322],
        [0, 0, side * -0.1],
        false,
      );
    }
  }
  addBox(root, 1.5, 0.2, 0.1, mats.darkTrim, [0, 0.31, -2.28]);
  addExhaustTips(root, [-0.56, -0.42, 0.42, 0.56], -2.33, 0.3, 0.046, mats);
  addLicensePlate(root, -2.315, 0.52, false, mats);

  addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.64,
      midZ: -0.62,
      bottomY: 0.24,
      topY: 0.93,
      handleY: 0.82,
      halfW: W * 0.5,
    },
    mats,
  );
  addWingMirrors(root, 0.56, 0.97, W * 0.5 - 0.04, mats.paint, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.65, 2.472],
      frontTiltX: 0.24,
      rearPos: [0, 0.76, -2.328],
      radius: 0.075,
    },
    mats,
    maxAniso,
  );
}

/** 8. 미니 쿠퍼 — 둥근 차체 + 화이트 플로팅 루프 + 큰 원형 램프 + 네 귀퉁이 휠 */
function buildMiniCooper(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.74;
  const wheelR = 0.315;
  const frontWZ = 1.24;
  const rearWZ = -1.24;
  const sillY = 0.17;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -1.92,
      frontZ: 1.94,
      sillY,
      rearBumperY: 0.23,
      frontChinY: 0.2,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.048,
      bevelThickness: 0.064,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.07,
      tailTaper: 0.05,
      noseRoundness: 0.14,
      tailRoundness: 0.09,
      sideBarrel: 0.034,
      hoodCrown: 0.036,
      upperProfile: [
        [1.94, 0.4],
        [1.9, 0.66],
        [1.68, 0.86],
        [0.92, 0.94],
        [-1.78, 0.95],
        [-1.92, 0.84],
        [-1.92, 0.44],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 0.92,
      baseFrontY: 0.93,
      roofProfile: [
        [0.5, 1.43],
        [-0.5, 1.44],
        [-1.52, 1.42],
      ],
      baseRearZ: -1.84,
      baseRearY: 0.95,
      beltFrontW: W - 0.14,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.34,
      roofRearW: W - 0.36,
      roofThickness: 0.058,
      roofCrownY: 0.042,
      glassCurveZ: 0.08,
      smooth: true,
      roofMat: mats.whiteTrim,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.windowTrim,
      trimMat: mats.chrome,
      bPillarZ: -0.34,
      bPillarWidth: 0.065,
      cPillarBaseZ: -1.78,
      cPillarWidth: 0.12,
      hasRearSeats: true,
    },
    mats,
  );

  for (const sx of [-0.27, 0.27]) {
    addBox(root, 0.14, 0.012, 0.82, mats.whiteTrim, [sx, 0.935, 1.38], [0.1, sx > 0 ? -0.08 : 0.08, 0], false);
  }

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.22, W, sillY, 'spoke10', mats, {
    archCladdingMat: mats.darkTrim,
    archClearance: 0.048,
  });

  for (const side of [-1, 1]) {
    addBox(root, 0.04, 0.09, 1.72, mats.darkTrim, [side * (W * 0.5 - 0.004), sillY + 0.05, 0], [0, 0, 0], false);
  }

  addBox(root, 0.88, 0.34, 0.07, mats.chrome, [0, 0.5, 1.905]);
  addBox(root, 0.8, 0.28, 0.078, mats.grilleMesh, [0, 0.5, 1.915]);
  addBox(root, 0.88, 0.08, 0.09, mats.darkTrim, [0, 0.5, 1.93]);

  for (const side of [-1, 1]) {
    const lamp = new THREE.Group();
    lamp.position.set(side * 0.58, 0.77, 1.76);
    lamp.rotation.set(0.38, side * 0.24, 0);

    const rim = new THREE.TorusGeometry(0.135, 0.016, 10, 24);
    addMesh(lamp, rim, mats.chrome, [0, 0, 0.01], [0, 0, 0], false);
    const inner = new THREE.CylinderGeometry(0.125, 0.125, 0.032, 22);
    inner.rotateX(Math.PI / 2);
    addMesh(lamp, inner, mats.headlightBucket, [0, 0, -0.005], [0, 0, 0], false);
    const halo = new THREE.TorusGeometry(0.102, 0.014, 8, 22);
    addMesh(lamp, halo, mats.headlight, [0, 0, 0.016], [0, 0, 0], false);
    addMesh(lamp, new THREE.SphereGeometry(0.052, 12, 10), mats.headlight, [0, 0, 0.014], [0, 0, 0], false);
    root.add(lamp);
  }
  addLicensePlate(root, 1.98, 0.5, true, mats, 0.4, 0.09);

  for (const side of [-1, 1]) {
    addBox(root, 0.22, 0.27, 0.05, mats.chrome, [side * 0.62, 0.72, -1.895]);
    addBox(root, 0.18, 0.23, 0.056, mats.taillightHousing, [side * 0.62, 0.72, -1.902], [0, 0, 0], false);
    addBox(root, 0.14, 0.032, 0.02, mats.taillight, [side * 0.62, 0.72, -1.928], [0, 0, 0], false);
    addBox(root, 0.032, 0.18, 0.02, mats.taillight, [side * 0.62, 0.72, -1.928], [0, 0, 0], false);
    addBox(root, 0.14, 0.02, 0.02, mats.taillight, [side * 0.62, 0.72, -1.928], [0, 0, 0.68], false);
    addBox(root, 0.14, 0.02, 0.02, mats.taillight, [side * 0.62, 0.72, -1.928], [0, 0, -0.68], false);
  }
  addBox(root, W - 0.18, 0.18, 0.08, mats.darkTrim, [0, 0.3, -1.88]);
  addExhaustTips(root, [-0.075, 0.075], -1.93, 0.28, 0.044, mats);
  addLicensePlate(root, -1.925, 0.58, false, mats, 0.42, 0.095);

  addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.78,
      midZ: -0.48,
      bottomY: 0.28,
      topY: 0.92,
      handleY: 0.81,
      halfW: W * 0.5,
      handleMat: mats.chrome,
    },
    mats,
  );
  addWingMirrors(root, 0.74, 0.97, W * 0.5 - 0.03, mats.whiteTrim, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.78, 1.87],
      frontTiltX: -0.38,
      rearPos: [0, 0.78, -1.915],
      radius: 0.068,
    },
    mats,
    maxAniso,
  );
}

/** 9. 폭스바겐 비틀 — 완벽히 둥근 반원형 돔 루프 + 곡면 펜더 + 크롬 범퍼 */
function buildVWBeetle(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.76;
  const wheelR = 0.33;
  const frontWZ = 1.24;
  const rearWZ = -1.24;
  const sillY = 0.19;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.06,
      frontZ: 2.08,
      sillY,
      rearBumperY: 0.26,
      frontChinY: 0.25,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.055,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.056,
      bevelThickness: 0.08,
      bevelSegments: 6,
      widthSteps: 10,
      noseTaper: 0.14,
      tailTaper: 0.14,
      noseRoundness: 0.22,
      tailRoundness: 0.22,
      sideBarrel: 0.045,
      hoodCrown: 0.05,
      upperProfile: [
        [2.08, 0.44],
        [1.96, 0.66],
        [1.58, 0.84],
        [0.98, 0.92],
        [-1.08, 0.92],
        [-1.66, 0.82],
        [-1.98, 0.64],
        [-2.06, 0.44],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 1.02,
      baseFrontY: 0.91,
      roofProfile: [
        [0.52, 1.42],
        [-0.04, 1.52],
        [-0.64, 1.43],
        [-1.18, 1.18],
      ],
      baseRearZ: -1.56,
      baseRearY: 0.86,
      beltFrontW: W - 0.24,
      beltRearW: W - 0.24,
      roofFrontW: W - 0.56,
      roofRearW: W - 0.6,
      roofThickness: 0.052,
      roofCrownY: 0.072,
      glassCurveZ: 0.12,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: -0.16,
      bPillarWidth: 0.055,
      cPillarBaseZ: -1.32,
      cPillarWidth: 0.14,
      hasRearSeats: true,
    },
    mats,
  );

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.21, W, sillY, 'dish', mats);
  for (const side of [-1, 1]) {
    addBox(root, 0.12, 0.045, 1.62, mats.darkTrim, [side * (W * 0.5), sillY + 0.04, 0], [0, 0, 0], false);
    addBox(root, 0.024, 0.022, 1.62, mats.chrome, [side * (W * 0.5 + 0.06), sillY + 0.04, 0], [0, 0, 0], false);
    addBox(root, 0.022, 0.022, 2.2, mats.chrome, [side * (W * 0.5 + 0.02), 0.84, -0.05], [0, 0, 0], false);
  }

  for (const side of [-1, 1]) {
    const lamp = new THREE.Group();
    lamp.position.set(side * 0.58, 0.71, 1.74);
    lamp.rotation.set(0.28, side * 0.26, 0);

    const housing = new THREE.TorusGeometry(0.125, 0.016, 10, 24);
    addMesh(lamp, housing, mats.chrome, [0, 0, 0.012], [0, 0, 0], false);
    const lens = new THREE.SphereGeometry(0.115, 16, 12);
    lens.scale(1, 1, 0.42);
    addMesh(lamp, lens, mats.headlight, [0, 0, 0.01], [0, 0, 0], false);
    root.add(lamp);
  }
  addBox(root, W - 0.22, 0.09, 0.11, mats.chrome, [0, 0.36, 2.11]);
  for (const side of [-1, 1]) {
    addBox(root, 0.06, 0.18, 0.08, mats.chrome, [side * 0.46, 0.4, 2.15], [0, 0, 0], false);
  }
  addLicensePlate(root, 2.14, 0.36, true, mats, 0.4, 0.09);

  for (let i = 0; i < 4; i++) {
    addBox(root, 0.52, 0.016, 0.02, mats.panelLine, [0, 0.81 - i * 0.04, -1.78 - i * 0.04], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    const tl = new THREE.CylinderGeometry(0.08, 0.09, 0.05, 18);
    tl.rotateX(Math.PI / 2);
    tl.scale(0.85, 1.25, 1);
    addMesh(root, tl, mats.chrome, [side * 0.58, 0.62, -1.88], [0, side * -0.28, 0], false);
    const lens = new THREE.CylinderGeometry(0.064, 0.068, 0.056, 16);
    lens.rotateX(Math.PI / 2);
    lens.scale(0.82, 1.2, 1);
    addMesh(root, lens, mats.taillight, [side * 0.58, 0.62, -1.89], [0, side * -0.28, 0], false);
  }
  addBox(root, W - 0.22, 0.09, 0.11, mats.chrome, [0, 0.35, -2.09]);
  addExhaustTips(root, [-0.28, 0.28], -2.1, 0.24, 0.032, mats);
  addLicensePlate(root, -2.06, 0.52, false, mats, 0.38, 0.095);

  addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.74,
      midZ: -0.34,
      bottomY: 0.28,
      topY: 0.9,
      handleY: 0.78,
      halfW: W * 0.5,
      handleMat: mats.chrome,
    },
    mats,
  );
  addWingMirrors(root, 0.68, 0.96, W * 0.5 - 0.03, mats.chrome, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.7, 1.96],
      frontTiltX: -0.45,
      rearPos: [0, 0.68, -1.94],
      rearTiltX: 0.38,
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

/** 10. 람보르기니 아벤타도르 — 날카로운 전투기 다면 쐐기 + Y자 램프 시그니처 */
function buildAventador(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 2.03;
  const wheelR = 0.35;
  const frontWZ = 1.38;
  const rearWZ = -1.34;
  const sillY = 0.13;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.36,
      frontZ: 2.38,
      sillY,
      rearBumperY: 0.22,
      frontChinY: 0.15,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.022,
      bevelThickness: 0.028,
      bevelSegments: 3,
      widthSteps: 6,
      noseTaper: 0.14,
      tailTaper: 0.04,
      noseRoundness: 0.08,
      tailRoundness: 0.04,
      rearHaunch: 0.04,
      upperProfile: [
        [2.38, 0.32],
        [2.28, 0.48],
        [1.56, 0.72],
        [0.98, 0.78],
        [-1.4, 0.86],
        [-2.34, 0.88],
        [-2.36, 0.44],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 1.24,
      baseFrontY: 0.76,
      roofProfile: [
        [0.24, 1.14],
        [-0.22, 1.15],
        [-0.68, 1.12],
      ],
      baseRearZ: -2.02,
      baseRearY: 0.87,
      beltFrontW: W - 0.3,
      beltRearW: W - 0.36,
      roofFrontW: W - 0.64,
      roofRearW: W - 0.68,
      roofThickness: 0.044,
      roofCrownY: 0.022,
      glassCurveZ: 0.07,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: -0.36,
      bPillarWidth: 0.07,
      cPillarBaseZ: -1.96,
      cPillarWidth: 0.16,
      hasRearSeats: false,
    },
    mats,
  );

  for (let i = 0; i < 4; i++) {
    addBox(root, 0.92 - i * 0.06, 0.025, 0.22, mats.darkTrim, [0, 1.07 - i * 0.055, -0.92 - i * 0.28], [0.12, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    addBox(root, 0.11, 0.32, 0.64, mats.darkTrim, [side * (W * 0.5 - 0.01), 0.58, -0.58], [0, side * 0.1, 0]);
    addBox(root, 0.08, 0.24, 0.52, mats.grilleMesh, [side * (W * 0.5 + 0.02), 0.58, -0.58], [0, side * 0.1, 0], false);
  }

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.3, W, sillY, 'yspoke', mats);

  for (const side of [-1, 1]) {
    addBox(root, 0.34, 0.11, 0.28, mats.headlightBucket, [side * 0.62, 0.58, 2.0], [0.22, side * 0.24, 0]);
    addBox(root, 0.24, 0.024, 0.03, mats.headlight, [side * 0.62, 0.58, 2.14], [0, side * 0.24, 0], false);
    addBox(root, 0.12, 0.022, 0.03, mats.headlight, [side * 0.53, 0.61, 2.15], [0, side * 0.24, side * 0.5], false);
    addBox(root, 0.12, 0.022, 0.03, mats.headlight, [side * 0.53, 0.55, 2.15], [0, side * 0.24, side * -0.5], false);
    addBox(root, 0.56, 0.24, 0.1, mats.grilleMesh, [side * 0.56, 0.3, 2.26], [0, side * 0.18, 0]);
  }
  addBox(root, W - 0.18, 0.036, 0.16, mats.darkTrim, [0, 0.16, 2.33]);
  addLicensePlate(root, 2.36, 0.32, true, mats, 0.36, 0.08);

  addBox(root, W - 0.14, 0.34, 0.06, mats.grilleMesh, [0, 0.62, -2.345]);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const bx = side * (0.44 + k * 0.16);
      addBox(root, 0.09, 0.026, 0.03, mats.taillight, [bx, 0.72, -2.375], [0, 0, 0], false);
      addBox(root, 0.06, 0.022, 0.03, mats.taillight, [bx + side * 0.04, 0.75, -2.375], [0, 0, side * 0.55], false);
      addBox(root, 0.06, 0.022, 0.03, mats.taillight, [bx + side * 0.04, 0.69, -2.375], [0, 0, side * -0.55], false);
    }
  }
  addBox(root, 1.72, 0.22, 0.12, mats.darkTrim, [0, 0.28, -2.32]);
  for (let i = -3; i <= 3; i++) {
    addBox(root, 0.026, 0.2, 0.16, mats.darkTrim, [i * 0.22, 0.26, -2.34], [0, 0, 0], false);
  }
  addExhaustTips(root, [-0.145, -0.048, 0.048, 0.145], -2.38, 0.34, 0.042, mats);
  addLicensePlate(root, -2.37, 0.54, false, mats, 0.38, 0.085);

  addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.84,
      midZ: -0.34,
      bottomY: 0.22,
      topY: 0.78,
      handleY: 0.66,
      halfW: W * 0.5,
      handleMat: mats.darkTrim,
      flushHandles: true,
    },
    mats,
  );
  addWingMirrors(root, 0.72, 0.84, W * 0.5 - 0.05, mats.paint, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.49, 2.24],
      frontTiltX: -0.45,
      rearPos: [0, 0.84, -2.345],
      radius: 0.06,
    },
    mats,
    maxAniso,
  );
}

/** 11. 지프 랭글러 — 7슬롯 그릴 + 무광 블랙 하드탑 + 돌출형 블랙 오프로드 펜더 */
function buildJeepWrangler(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const tubW = 1.66;
  const totalW = 1.92;
  const wheelR = 0.44;
  const frontWZ = 1.48;
  const rearWZ = -1.42;
  const sillY = 0.38;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.14,
      frontZ: 2.16,
      sillY,
      rearBumperY: 0.42,
      frontChinY: 0.44,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.075,
      width: tubW,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.022,
      bevelThickness: 0.026,
      bevelSegments: 3,
      widthSteps: 4,
      noseTaper: 0.04,
      tailTaper: 0.015,
      noseRoundness: 0.03,
      tailRoundness: 0.02,
      sideBarrel: 0.01,
      hoodCrown: 0.015,
      rockerTuck: 0.01,
      upperProfile: [
        [2.16, 0.64],
        [2.14, 1.18],
        [0.92, 1.2],
        [-2.12, 1.2],
        [-2.14, 0.6],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 0.9,
      baseFrontY: 1.19,
      roofProfile: [
        [0.64, 1.86],
        [-2.04, 1.86],
      ],
      baseRearZ: -2.1,
      baseRearY: 1.2,
      beltFrontW: tubW - 0.06,
      beltRearW: tubW - 0.06,
      roofFrontW: tubW - 0.14,
      roofRearW: tubW - 0.14,
      roofThickness: 0.065,
      roofCrownY: 0.01,
      glassCurveZ: 0,
      smooth: false,
      roofMat: mats.darkTrim,
      aPillarMat: mats.paint,
      cPillarMat: mats.darkTrim,
      bPillarZ: -0.04,
      bPillarWidth: 0.085,
      cPillarBaseZ: -1.04,
      cPillarWidth: 0.1,
      dPillarZ: -2.06,
      dPillarWidth: 0.13,
      hasRearSeats: true,
    },
    mats,
  );

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.31, tubW, sillY, 'offroad', mats, {
    trackHalfOverride: totalW * 0.5 - 0.155,
    archClearance: 0.075,
  });

  for (const wz of [frontWZ, rearWZ]) {
    for (const side of [-1, 1]) {
      const flareX = side * (tubW * 0.5 + 0.15);
      addBox(root, 0.32, 0.06, 0.72, mats.darkTrim, [flareX, 0.97, wz]);
      addBox(root, 0.3, 0.06, 0.36, mats.darkTrim, [flareX, 0.85, wz + 0.45], [0.78, 0, 0]);
      addBox(root, 0.3, 0.06, 0.36, mats.darkTrim, [flareX, 0.85, wz - 0.45], [-0.78, 0, 0]);
    }
  }
  for (const side of [-1, 1]) {
    addBox(root, 0.12, 0.065, 1.72, mats.darkTrim, [side * (tubW * 0.5 + 0.04), 0.39, 0]);
    addBox(root, 0.04, 0.08, 0.05, mats.darkTrim, [side * (tubW * 0.5 + 0.015), 1.06, 1.72], [0, 0, 0], false);
  }

  for (let i = -3; i <= 3; i++) {
    addBox(root, 0.068, 0.36, 0.05, mats.grilleMesh, [i * 0.125, 0.93, 2.15]);
    addBox(root, 0.078, 0.38, 0.024, mats.darkTrim, [i * 0.125, 0.93, 2.138], [0, 0, 0], false);
  }
  for (const side of [-1, 1]) {
    const bucket = new THREE.CylinderGeometry(0.118, 0.122, 0.05, 22);
    bucket.rotateX(Math.PI / 2);
    addMesh(root, bucket, mats.headlightBucket, [side * 0.6, 0.93, 2.15], [0, 0, 0], false);
    const halo = new THREE.TorusGeometry(0.1, 0.016, 8, 22);
    addMesh(root, halo, mats.headlight, [side * 0.6, 0.93, 2.178], [0, 0, 0], false);
    addMesh(root, new THREE.SphereGeometry(0.05, 12, 10), mats.headlight, [side * 0.6, 0.93, 2.172], [0, 0, 0], false);
    addBox(root, 0.18, 0.04, 0.04, mats.amberLight, [side * (tubW * 0.5 + 0.15), 0.95, frontWZ + 0.36], [0, 0, 0], false);
  }
  addBox(root, totalW - 0.06, 0.21, 0.24, mats.darkTrim, [0, 0.56, 2.24]);
  for (const side of [-1, 1]) {
    addBox(root, 0.06, 0.06, 0.1, mats.caliper, [side * 0.42, 0.66, 2.34], [0, 0, 0], false);
  }
  addLicensePlate(root, 2.365, 0.55, true, mats, 0.38, 0.095);

  const spareWheel = createDetailedWheel(wheelR * 0.94, 0.26, 'offroad', mats);
  spareWheel.rotation.y = Math.PI / 2;
  spareWheel.position.set(0, 1.04, -2.3);
  root.add(spareWheel);

  for (const side of [-1, 1]) {
    addBox(root, 0.17, 0.24, 0.12, mats.darkTrim, [side * (tubW * 0.5 - 0.02), 0.86, -2.16]);
    addBox(root, 0.13, 0.19, 0.04, mats.taillight, [side * (tubW * 0.5 - 0.02), 0.86, -2.215], [0, 0, 0], false);
  }
  addBox(root, totalW - 0.08, 0.2, 0.18, mats.darkTrim, [0, 0.5, -2.2]);
  addLicensePlate(root, -2.22, 0.56, false, mats, 0.36, 0.095);

  addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.84,
      midZ: -0.04,
      rearZ: -1.0,
      bottomY: 0.48,
      topY: 1.17,
      handleY: 1.02,
      halfW: tubW * 0.5,
      handleMat: mats.darkTrim,
    },
    mats,
  );
  addWingMirrors(root, 0.78, 1.24, tubW * 0.5, mats.darkTrim, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 1.15, 2.155],
      rearPos: [0, 1.04, -2.44],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

/** 12. BMW M4 컴페티션 — 곡면 근육질 스포츠 쿠페 + 대형 세로 트윈 키드니 그릴 + 카본 루프 */
function buildBMWM4(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.89;
  const wheelR = 0.345;
  const frontWZ = 1.42;
  const rearWZ = -1.38;
  const sillY = 0.15;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.36,
      frontZ: 2.38,
      sillY,
      rearBumperY: 0.24,
      frontChinY: 0.17,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.05,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.045,
      bevelThickness: 0.064,
      bevelSegments: 5,
      widthSteps: 10,
      noseTaper: 0.085,
      tailTaper: 0.065,
      noseRoundness: 0.11,
      tailRoundness: 0.09,
      sideBarrel: 0.032,
      hoodCrown: 0.028,
      rearHaunch: 0.065,
      upperProfile: [
        [2.38, 0.42],
        [2.34, 0.74],
        [2.16, 0.84],
        [1.04, 0.93],
        [-1.62, 0.96],
        [-2.28, 0.95],
        [-2.36, 0.88],
        [-2.36, 0.44],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 1.02,
      baseFrontY: 0.92,
      roofProfile: [
        [0.36, 1.37],
        [-0.22, 1.395],
        [-1.04, 1.3],
      ],
      baseRearZ: -1.86,
      baseRearY: 0.96,
      beltFrontW: W - 0.16,
      beltRearW: W - 0.18,
      roofFrontW: W - 0.46,
      roofRearW: W - 0.5,
      roofCrownY: 0.042,
      glassCurveZ: 0.09,
      smooth: true,
      roofMat: mats.darkTrim,
      bPillarZ: -0.32,
      bPillarWidth: 0.065,
      cPillarBaseZ: -1.72,
      cPillarWidth: 0.18,
      hasRearSeats: true,
    },
    mats,
  );

  addBox(root, W - 0.36, 0.05, 0.14, mats.darkTrim, [0, 0.98, -2.28], [-0.14, 0, 0]);
  for (const side of [-1, 1]) {
    addBox(root, 0.025, 0.18, 0.08, mats.darkTrim, [side * (W * 0.5 + 0.015), 0.56, 0.92], [0, 0, 0], false);
  }

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.27, W, sillY, 'yspoke', mats, {
    rearTrackExtra: 0.04,
  });

  for (const side of [-1, 1]) {
    addBox(root, 0.29, 0.54, 0.07, mats.grilleMesh, [side * 0.175, 0.5, 2.36]);
    addBox(root, 0.32, 0.57, 0.04, mats.darkTrim, [side * 0.175, 0.5, 2.346], [0, 0, 0], false);
    for (let k = 0; k < 5; k++) {
      addBox(root, 0.26, 0.022, 0.03, mats.darkTrim, [side * 0.175, 0.3 + k * 0.1, 2.39], [0, 0, 0], false);
    }
    addBox(root, 0.4, 0.105, 0.06, mats.headlightBucket, [side * 0.64, 0.72, 2.28], [0, side * 0.22, 0]);
    addBox(root, 0.15, 0.025, 0.025, mats.headlight, [side * 0.56, 0.69, 2.31], [0, side * 0.22, 0], false);
    addBox(root, 0.15, 0.025, 0.025, mats.headlight, [side * 0.72, 0.7, 2.29], [0, side * 0.22, 0], false);
    addBox(root, 0.36, 0.26, 0.09, mats.grilleMesh, [side * 0.64, 0.38, 2.26], [0, side * 0.22, 0]);
  }
  addBox(root, W - 0.18, 0.038, 0.12, mats.darkTrim, [0, 0.18, 2.33]);
  addLicensePlate(root, 2.4, 0.48, true, mats, 0.42, 0.095);

  for (const side of [-1, 1]) {
    addBox(root, 0.5, 0.13, 0.05, mats.taillightHousing, [side * 0.6, 0.8, -2.33]);
    addBox(root, 0.46, 0.036, 0.03, mats.taillight, [side * 0.6, 0.77, -2.355], [0, 0, 0], false);
    addBox(root, 0.18, 0.09, 0.03, mats.taillight, [side * 0.75, 0.81, -2.35], [0, 0, 0], false);
  }
  addBox(root, 1.52, 0.22, 0.11, mats.darkTrim, [0, 0.3, -2.32]);
  addExhaustTips(root, [-0.46, -0.32, 0.32, 0.46], -2.38, 0.28, 0.048, mats);
  addLicensePlate(root, -2.36, 0.62, false, mats);

  addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.84,
      midZ: -0.42,
      bottomY: 0.24,
      topY: 0.91,
      handleY: 0.8,
      halfW: W * 0.5,
    },
    mats,
  );
  addWingMirrors(root, 0.72, 0.96, W * 0.5 - 0.03, mats.darkTrim, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.84, 2.28],
      frontTiltX: -0.4,
      rearPos: [0, 0.82, -2.365],
      radius: 0.068,
    },
    mats,
    maxAniso,
  );
}

/** 13. 기아 EV9 — 웅장한 3열 대형 전기 SUV + 스타맵 수직 램프 + 삼각 에어로 휠 */
function buildKiaEV9(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.98;
  const wheelR = 0.4;
  const frontWZ = 1.58;
  const rearWZ = -1.54;
  const sillY = 0.24;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.48,
      frontZ: 2.5,
      sillY,
      rearBumperY: 0.3,
      frontChinY: 0.26,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.062,
      trapezoidArches: true,
      width: W,
      smooth: true,
      splineUpper: false,
      bevelSize: 0.036,
      bevelThickness: 0.048,
      bevelSegments: 4,
      widthSteps: 6,
      noseTaper: 0.035,
      tailTaper: 0.03,
      noseRoundness: 0.06,
      tailRoundness: 0.04,
      sideBarrel: 0.02,
      hoodCrown: 0.024,
      upperProfile: [
        [2.5, 0.54],
        [2.48, 1.08],
        [2.32, 1.15],
        [1.18, 1.18],
        [-2.38, 1.18],
        [-2.48, 1.06],
        [-2.48, 0.56],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 1.18,
      baseFrontY: 1.17,
      roofProfile: [
        [0.68, 1.75],
        [-0.8, 1.755],
        [-2.22, 1.73],
      ],
      baseRearZ: -2.44,
      baseRearY: 1.18,
      beltFrontW: W - 0.14,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.34,
      roofRearW: W - 0.36,
      roofCrownY: 0.026,
      glassCurveZ: 0.06,
      smooth: true,
      aPillarMat: mats.windowTrim,
      cPillarMat: mats.paint,
      bPillarZ: 0.06,
      bPillarWidth: 0.09,
      cPillarBaseZ: -1.16,
      cPillarWidth: 0.14,
      dPillarZ: -2.36,
      dPillarWidth: 0.15,
      hasRearSeats: true,
    },
    mats,
  );

  for (const side of [-1, 1]) {
    addBox(root, 0.045, 0.045, 2.52, mats.darkTrim, [side * 0.74, 1.77, -0.78]);
  }

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.27, W, sillY, 'ev9geo', mats, {
    archCladdingMat: mats.windowTrim,
    archClearance: 0.062,
    trapezoidCladding: true,
  });

  for (const side of [-1, 1]) {
    addBox(root, 0.045, 0.14, 2.12, mats.windowTrim, [side * (W * 0.5 - 0.002), sillY + 0.08, 0], [0, 0, 0], false);
  }

  for (const side of [-1, 1]) {
    addBox(root, 0.13, 0.32, 0.05, mats.headlightBucket, [side * 0.82, 0.9, 2.46]);
    for (let k = 0; k < 4; k++) {
      addBox(root, 0.06, 0.045, 0.025, mats.headlight, [side * 0.82, 0.8 + k * 0.068, 2.488], [0, 0, 0], false);
    }
    addBox(root, 0.24, 0.024, 0.025, mats.headlight, [side * 0.74, 1.08, 2.488], [0, 0, side * -0.18], false);
    addBox(root, 0.16, 0.024, 0.025, mats.headlight, [side * 0.7, 0.76, 2.488], [0, 0, side * 0.25], false);
  }
  addBox(root, 1.4, 0.22, 0.08, mats.grilleMesh, [0, 0.45, 2.48]);
  addBox(root, 1.22, 0.08, 0.09, mats.alloy, [0, 0.29, 2.485]);
  addLicensePlate(root, 2.505, 0.62, true, mats, 0.46, 0.105);

  for (const side of [-1, 1]) {
    addBox(root, 0.12, 0.66, 0.05, mats.taillightHousing, [side * 0.82, 1.12, -2.46]);
    addBox(root, 0.045, 0.62, 0.028, mats.taillight, [side * 0.82, 1.12, -2.485], [0, 0, 0], false);
    addBox(root, 0.28, 0.036, 0.028, mats.taillight, [side * 0.68, 0.94, -2.485], [0, 0, side * -0.25], false);
    addBox(root, 0.22, 0.032, 0.028, mats.taillight, [side * 0.7, 1.36, -2.485], [0, 0, side * 0.28], false);
  }
  addBox(root, W - 0.18, 0.22, 0.08, mats.windowTrim, [0, 0.4, -2.46]);
  addBox(root, 1.3, 0.09, 0.09, mats.alloy, [0, 0.31, -2.48]);
  addLicensePlate(root, -2.485, 0.76, false, mats, 0.46, 0.105);

  addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 1.06,
      midZ: 0.06,
      rearZ: -1.12,
      bottomY: 0.4,
      topY: 1.15,
      handleY: 1.0,
      halfW: W * 0.5,
      flushHandles: true,
    },
    mats,
  );
  addWingMirrors(root, 0.96, 1.2, W * 0.5 - 0.03, mats.windowTrim, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 1.14, 2.38],
      frontTiltX: -0.68,
      rearPos: [0, 0.98, -2.49],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

/** 14. 아우디 R8 V10 — 유선형 미드십 곡면 + 카본 사이드블레이드 + 싱글프레임 그릴 */
function buildAudiR8(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.94;
  const wheelR = 0.34;
  const frontWZ = 1.32;
  const rearWZ = -1.32;
  const sillY = 0.14;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.2,
      frontZ: 2.22,
      sillY,
      rearBumperY: 0.22,
      frontChinY: 0.16,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.048,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.044,
      bevelThickness: 0.062,
      bevelSegments: 5,
      widthSteps: 10,
      noseTaper: 0.11,
      tailTaper: 0.06,
      noseRoundness: 0.13,
      tailRoundness: 0.08,
      sideBarrel: 0.032,
      hoodCrown: 0.025,
      rearHaunch: 0.055,
      upperProfile: [
        [2.22, 0.36],
        [2.14, 0.58],
        [1.48, 0.78],
        [0.98, 0.84],
        [-1.34, 0.88],
        [-2.18, 0.88],
        [-2.2, 0.44],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 1.08,
      baseFrontY: 0.83,
      roofProfile: [
        [0.34, 1.22],
        [-0.2, 1.25],
        [-0.96, 1.12],
      ],
      baseRearZ: -1.94,
      baseRearY: 0.88,
      beltFrontW: W - 0.24,
      beltRearW: W - 0.28,
      roofFrontW: W - 0.56,
      roofRearW: W - 0.6,
      roofCrownY: 0.044,
      glassCurveZ: 0.1,
      smooth: true,
      bPillarZ: -0.34,
      bPillarWidth: 0.075,
      cPillarBaseZ: -1.86,
      cPillarWidth: 0.15,
      hasRearSeats: false,
    },
    mats,
  );

  // 아우디 R8 상징 카본 사이드블레이드 (외향 와인딩 보정)
  for (const side of [-1, 1]) {
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.36, 0.26);
    bladeShape.lineTo(-0.76, 0.26);
    bladeShape.lineTo(-0.88, 1.08);
    bladeShape.lineTo(-0.5, 1.12);
    bladeShape.closePath();
    const rawBlade = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.008,
      bevelThickness: 0.008,
      bevelSegments: 2,
    });
    rawBlade.translate(0, 0, -0.025);
    rawBlade.rotateY(-Math.PI / 2);
    const bladeGeo = finalizeBodyGeometry(rawBlade, true);
    addMesh(root, bladeGeo, mats.darkTrim, [side * (W * 0.5 + 0.005), 0, 0]);
  }

  addBox(root, 0.62, 0.1, 0.66, mats.darkAlloy, [0, 0.9, -1.24], [-0.12, 0, 0], false);

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.28, W, sillY, 'yspoke', mats, {
    rearTrackExtra: 0.035,
  });

  addBox(root, 0.96, 0.34, 0.07, mats.grilleMesh, [0, 0.42, 2.19]);
  addBox(root, 1.01, 0.38, 0.04, mats.darkTrim, [0, 0.42, 2.176], [0, 0, 0], false);
  for (const side of [-1, 1]) {
    addBox(root, 0.38, 0.105, 0.06, mats.headlightBucket, [side * 0.66, 0.66, 2.09], [0, side * 0.24, 0]);
    addBox(root, 0.34, 0.026, 0.026, mats.headlight, [side * 0.66, 0.63, 2.12], [0, side * 0.24, 0], false);
    addBox(root, 0.14, 0.045, 0.026, mats.headlight, [side * 0.72, 0.68, 2.11], [0, side * 0.24, 0], false);
    addBox(root, 0.36, 0.26, 0.08, mats.grilleMesh, [side * 0.7, 0.36, 2.09], [0, side * 0.22, 0]);
    addBox(root, 0.022, 0.24, 0.06, mats.darkTrim, [side * 0.64, 0.36, 2.13], [0, side * 0.22, 0], false);
    addBox(root, 0.022, 0.24, 0.06, mats.darkTrim, [side * 0.76, 0.36, 2.11], [0, side * 0.22, 0], false);
  }
  addBox(root, W - 0.18, 0.036, 0.12, mats.darkTrim, [0, 0.16, 2.18]);
  addLicensePlate(root, 2.23, 0.42, true, mats, 0.4, 0.09);

  addBox(root, W - 0.2, 0.26, 0.05, mats.grilleMesh, [0, 0.6, -2.175]);
  for (const side of [-1, 1]) {
    addBox(root, 0.52, 0.11, 0.05, mats.taillightHousing, [side * 0.6, 0.77, -2.175]);
    addBox(root, 0.48, 0.038, 0.028, mats.taillight, [side * 0.6, 0.77, -2.2], [0, 0, 0], false);
  }
  addBox(root, 1.58, 0.24, 0.11, mats.darkTrim, [0, 0.29, -2.16]);
  addExhaustTips(root, [-0.56, 0.56], -2.21, 0.32, 0.06, mats, 1.45);
  addLicensePlate(root, -2.205, 0.54, false, mats, 0.42, 0.095);

  addDoorsAndHandles(
    root,
    {
      count: 2,
      frontZ: 0.78,
      midZ: -0.36,
      bottomY: 0.22,
      topY: 0.82,
      handleY: 0.7,
      halfW: W * 0.5,
      flushHandles: true,
    },
    mats,
  );
  addWingMirrors(root, 0.72, 0.89, W * 0.5 - 0.03, mats.darkTrim, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.68, 2.13],
      frontTiltX: -0.45,
      rearPos: [0, 0.78, -2.205],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

/** 15. 볼보 XC90 — 부드러운 북유럽 럭셔리 곡면 + 토르의 망치 램프 + D필러 리어램프 */
function buildVolvoXC90(
  root: THREE.Group,
  car: CarSpec,
  mats: CarMaterialSet,
  maxAniso: number,
) {
  const W = 1.93;
  const wheelR = 0.39;
  const frontWZ = 1.54;
  const rearWZ = -1.5;
  const sillY = 0.25;

  const lower = createLowerBodyWithArches(
    {
      rearZ: -2.44,
      frontZ: 2.46,
      sillY,
      rearBumperY: 0.31,
      frontChinY: 0.27,
      rearWheelZ: rearWZ,
      frontWheelZ: frontWZ,
      wheelR,
      archClearance: 0.06,
      width: W,
      smooth: true,
      splineUpper: true,
      bevelSize: 0.044,
      bevelThickness: 0.058,
      bevelSegments: 5,
      widthSteps: 8,
      noseTaper: 0.055,
      tailTaper: 0.045,
      noseRoundness: 0.1,
      tailRoundness: 0.07,
      sideBarrel: 0.028,
      hoodCrown: 0.03,
      upperProfile: [
        [2.46, 0.54],
        [2.44, 1.04],
        [2.24, 1.14],
        [1.1, 1.18],
        [-2.32, 1.18],
        [-2.44, 1.06],
        [-2.44, 0.54],
      ],
    },
    mats.paint,
  );
  root.add(lower);

  addGreenhouse(
    root,
    {
      baseFrontZ: 1.08,
      baseFrontY: 1.17,
      roofProfile: [
        [0.54, 1.76],
        [-0.75, 1.77],
        [-2.08, 1.73],
      ],
      baseRearZ: -2.4,
      baseRearY: 1.18,
      beltFrontW: W - 0.14,
      beltRearW: W - 0.16,
      roofFrontW: W - 0.38,
      roofRearW: W - 0.4,
      roofCrownY: 0.032,
      glassCurveZ: 0.07,
      smooth: true,
      trimMat: mats.chrome,
      bPillarZ: -0.02,
      bPillarWidth: 0.085,
      cPillarBaseZ: -1.16,
      cPillarWidth: 0.12,
      dPillarZ: -2.32,
      dPillarWidth: 0.15,
      hasRearSeats: true,
    },
    mats,
  );

  for (const side of [-1, 1]) {
    addBox(root, 0.04, 0.04, 2.38, mats.chrome, [side * 0.72, 1.78, -0.78]);
    addBox(root, 0.024, 0.03, 2.1, mats.chrome, [side * (W * 0.5 + 0.016), 0.36, 0], [0, 0, 0], false);
  }

  addWheelsAndWells(root, rearWZ, frontWZ, wheelR, 0.26, W, sillY, 'spoke10', mats);

  addBox(root, 0.86, 0.38, 0.06, mats.chrome, [0, 0.84, 2.435]);
  addBox(root, 0.79, 0.32, 0.068, mats.grilleMesh, [0, 0.84, 2.442]);
  for (let i = -5; i <= 5; i++) {
    addBox(root, 0.016, 0.3, 0.03, mats.chrome, [i * 0.068, 0.84, 2.47], [0, 0, 0], false);
  }
  addBox(root, 0.82, 0.026, 0.03, mats.chrome, [0, 0.84, 2.482], [0, 0, 0.38], false);

  for (const side of [-1, 1]) {
    addBox(root, 0.36, 0.15, 0.06, mats.headlightBucket, [side * 0.66, 0.9, 2.39], [0, side * 0.2, 0]);
    addBox(root, 0.27, 0.028, 0.026, mats.headlight, [side * 0.66, 0.9, 2.424], [0, side * 0.2, 0], false);
    addBox(root, 0.032, 0.11, 0.026, mats.headlight, [side * 0.55, 0.9, 2.432], [0, side * 0.2, 0], false);
    addBox(root, 0.36, 0.14, 0.06, mats.grilleMesh, [side * 0.62, 0.44, 2.4], [0, side * 0.18, 0]);
    addBox(root, 0.34, 0.024, 0.04, mats.chrome, [side * 0.62, 0.44, 2.43], [0, side * 0.18, 0], false);
  }
  addBox(root, 0.9, 0.16, 0.07, mats.grilleMesh, [0, 0.42, 2.445]);
  addLicensePlate(root, 2.475, 0.54, true, mats, 0.46, 0.105);

  for (const side of [-1, 1]) {
    const pBot = new THREE.Vector3(side * 0.82, 0.94, -2.425);
    const pTop = new THREE.Vector3(side * 0.72, 1.66, -2.14);
    addBeam(root, pBot, pTop, 0.085, 0.065, mats.taillightHousing, false);
    addBeam(
      root,
      new THREE.Vector3(side * 0.82, 0.96, -2.445),
      new THREE.Vector3(side * 0.72, 1.64, -2.16),
      0.048,
      0.03,
      mats.taillight,
      false,
    );
    addBox(root, 0.34, 0.13, 0.05, mats.taillightHousing, [side * 0.68, 0.94, -2.42]);
    addBox(root, 0.3, 0.065, 0.028, mats.taillight, [side * 0.68, 0.94, -2.446], [0, 0, 0], false);
  }
  addBox(root, W - 0.22, 0.18, 0.08, mats.darkTrim, [0, 0.38, -2.42]);
  addExhaustTips(root, [-0.6, 0.6], -2.45, 0.38, 0.048, mats, 1.5);
  addLicensePlate(root, -2.455, 0.78, false, mats, 0.46, 0.105);

  addDoorsAndHandles(
    root,
    {
      count: 4,
      frontZ: 0.96,
      midZ: -0.02,
      rearZ: -1.12,
      bottomY: 0.4,
      topY: 1.15,
      handleY: 1.0,
      halfW: W * 0.5,
    },
    mats,
  );
  addWingMirrors(root, 0.92, 1.2, W * 0.5 - 0.03, mats.paint, mats);
  addBrandEmblems(
    root,
    car.id,
    {
      frontPos: [0, 0.84, 2.495],
      rearPos: [0, 1.04, -2.455],
      radius: 0.072,
    },
    mats,
    maxAniso,
  );
}

// ============================================================================
// 차종별 도장 마감 프리셋 & 메인 엔트리 포인트
// ============================================================================

function getPaintOptions(car: CarSpec): PaintFinishOptions {
  switch (car.bodyType) {
    case 'cybertruck':
      return {
        metalness: 0.92,
        roughness: 0.24,
        clearcoat: 0.25,
        clearcoatRoughness: 0.32,
        anisotropy: 0.65,
        caliperColor: '#1f2937',
      };
    case 'g_class':
      return {
        metalness: 0.45,
        roughness: 0.28,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
        caliperColor: '#dc2626',
      };
    case 'ferrari_f40':
    case 'porsche_911':
      return {
        metalness: 0.35,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        caliperColor: '#eab308',
      };
    case 'lambo_wedge':
      return {
        metalness: 0.62,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        caliperColor: '#f97316',
      };
    case 'volvo_suv':
    case 'kia_carnival':
      return {
        metalness: 0.48,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        caliperColor: '#475569',
      };
    case 'genesis_g90':
    case 'genesis_gv80':
    case 'grandeur_gn7':
    case 'rr_phantom':
    case 'aston_db5':
    case 'bentley_gt':
    case 'cadillac_escalade':
    case 'levc_tx':
    case 'hyundai_staria':
      return {
        metalness: 0.68,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.025,
        caliperColor: '#64748b',
      };
    case 'bugatti_chiron':
    case 'mb_300sl':
    case 'nissan_gtr':
      return {
        metalness: 0.72,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        caliperColor: '#dc2626',
      };
    case 'corvette_c8':
    case 'lambo_countach':
    case 'mclaren_720s':
      return {
        metalness: 0.48,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        caliperColor: '#eab308',
      };
    case 'civic_typer':
    case 'vw_golf_gti':
    case 'mazda_mx5':
    case 'dodge_challenger':
      return {
        metalness: 0.44,
        roughness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.035,
        caliperColor: '#dc2626',
      };
    case 'porter_truck':
    case 'kia_ray':
    case 'casper_micro':
    case 'defender_l663':
    case 'citroen_2cv':
    case 'fiat_500':
    case 'vw_idbuzz':
    case 'smart_fortwo':
    case 'landcruiser_250':
    case 'rivian_r1t':
    case 'renault_5':
      return {
        metalness: 0.36,
        roughness: 0.21,
        clearcoat: 0.92,
        clearcoatRoughness: 0.06,
        caliperColor: '#334155',
      };
    default:
      return {
        metalness: 0.56,
        roughness: 0.19,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        caliperColor: '#dc2626',
      };
  }
}

const CAR_BUILDER_TOOLKIT: CarBuilderToolkit = {
  ensureOutwardWinding,
  finalizeBodyGeometry,
  addMesh,
  addBox,
  addBeam,
  createLowerBodyWithArches,
  addGreenhouse,
  createDetailedWheel,
  addWheelsAndWells,
  addDoorsAndHandles,
  addWingMirrors,
  addLicensePlate,
  addExhaustTips,
  addBrandEmblems,
};

const KOREAN_BODY_TYPES = new Set<CarBodyType>([
  'grandeur_gn7',
  'casper_micro',
  'porter_truck',
  'santafe_mx5',
  'ioniq6_streamliner',
  'kia_ray',
  'kia_carnival',
  'kia_ev6',
  'genesis_g90',
  'genesis_gv80',
]);

const GLOBAL_BODY_TYPES = new Set<CarBodyType>([
  'defender_l663',
  'ford_f150',
  'vw_idbuzz',
  'fiat_500',
  'citroen_2cv',
  'corvette_c8',
  'nissan_gtr',
  'bugatti_chiron',
  'rr_phantom',
  'lambo_countach',
  'smart_fortwo',
  'mb_300sl',
]);

const FINAL_BODY_TYPES = new Set<CarBodyType>([
  'civic_typer',
  'mazda_mx5',
  'landcruiser_250',
  'mclaren_720s',
  'aston_db5',
  'bentley_gt',
  'cadillac_escalade',
  'dodge_challenger',
  'rivian_r1t',
  'renault_5',
  'levc_tx',
  'vw_golf_gti',
  'hyundai_staria',
]);

export async function buildProceduralCar(
  car: CarSpec,
  maxAnisotropy = 4,
): Promise<THREE.Group> {
  const root = new THREE.Group();
  root.name = `vehicle_${car.id}`;

  const mats = createCarMaterialSet(
    car.primaryColor,
    car.accentColor,
    getPaintOptions(car),
  );

  switch (car.bodyType) {
    case 'retro_ev':
      buildIoniq5(root, car, mats, maxAnisotropy);
      break;
    case 'porsche_911':
      buildPorsche911(root, car, mats, maxAnisotropy);
      break;
    case 'cybertruck':
      buildCybertruck(root, car, mats, maxAnisotropy);
      break;
    case 'g_class':
      buildGClass(root, car, mats, maxAnisotropy);
      break;
    case 'ferrari_f40':
      buildFerrariF40(root, car, mats, maxAnisotropy);
      break;
    case 'prius_wedge':
      buildPrius(root, car, mats, maxAnisotropy);
      break;
    case 'muscle_coupe':
      buildMustang(root, car, mats, maxAnisotropy);
      break;
    case 'mini_hatch':
      buildMiniCooper(root, car, mats, maxAnisotropy);
      break;
    case 'vw_beetle':
      buildVWBeetle(root, car, mats, maxAnisotropy);
      break;
    case 'lambo_wedge':
      buildAventador(root, car, mats, maxAnisotropy);
      break;
    case 'jeep_wrangler':
      buildJeepWrangler(root, car, mats, maxAnisotropy);
      break;
    case 'bmw_coupe':
      buildBMWM4(root, car, mats, maxAnisotropy);
      break;
    case 'kia_ev9':
      buildKiaEV9(root, car, mats, maxAnisotropy);
      break;
    case 'audi_r8':
      buildAudiR8(root, car, mats, maxAnisotropy);
      break;
    case 'volvo_suv':
      buildVolvoXC90(root, car, mats, maxAnisotropy);
      break;
    default: {
      if (KOREAN_BODY_TYPES.has(car.bodyType)) {
        const { buildKoreanCar } = await import('./koreanCars');
        buildKoreanCar(root, car, mats, maxAnisotropy, CAR_BUILDER_TOOLKIT);
      } else if (GLOBAL_BODY_TYPES.has(car.bodyType)) {
        const { buildGlobalCar } = await import('./globalCars');
        buildGlobalCar(root, car, mats, maxAnisotropy, CAR_BUILDER_TOOLKIT);
      } else if (FINAL_BODY_TYPES.has(car.bodyType)) {
        const { buildFinalCar } = await import('./finalCars');
        buildFinalCar(root, car, mats, maxAnisotropy, CAR_BUILDER_TOOLKIT);
      }
      break;
    }
  }

  // 타이어 바닥이 정확히 y = 0 쇼룸 바닥에 닿도록 미세 보정
  const box = new THREE.Box3().setFromObject(root);
  if (Number.isFinite(box.min.y)) {
    root.position.y -= box.min.y;
  }

  return root;
}
