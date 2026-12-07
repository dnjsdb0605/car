import type * as THREE from 'three';
import type { CarMaterialSet } from './carMaterials';

export type Point2D = [number, number]; // [z, y] in car coordinates (+z = front, +y = up)

export type RimStyle =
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

export interface LowerBodyConfig {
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
  upperProfile: Point2D[];
  splineUpper?: boolean;
  smooth?: boolean;
  width: number;
  bevelSize?: number;
  bevelThickness?: number;
  bevelSegments?: number;
  widthSteps?: number;
  noseTaper?: number;
  tailTaper?: number;
  noseRoundness?: number;
  tailRoundness?: number;
  sideBarrel?: number;
  hoodCrown?: number;
  rearHaunch?: number;
  rockerTuck?: number;
  customDeform?: (
    x: number,
    y: number,
    z: number,
    halfW: number,
  ) => [number, number, number];
}

export interface GreenhouseConfig {
  baseFrontZ: number;
  baseFrontY: number;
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
  sunroofInset?: boolean;
  hasRearSeats?: boolean;
}

export interface DoorConfig {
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

export interface EmblemPlacement {
  frontPos: [number, number, number];
  frontTiltX?: number;
  rearPos: [number, number, number];
  rearTiltX?: number;
  radius?: number;
}

export interface WheelWellsOptions {
  trackHalfOverride?: number;
  rearTrackExtra?: number;
  archCladdingMat?: THREE.Material;
  archClearance?: number;
  trapezoidCladding?: boolean;
}

export interface CarBuilderToolkit {
  ensureOutwardWinding: (geo: THREE.BufferGeometry) => void;
  finalizeBodyGeometry: (
    geo: THREE.BufferGeometry,
    smooth: boolean,
  ) => THREE.BufferGeometry;
  addMesh: (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos?: [number, number, number],
    rot?: [number, number, number],
    castShadow?: boolean,
  ) => THREE.Mesh;
  addBox: (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    pos: [number, number, number],
    rot?: [number, number, number],
    castShadow?: boolean,
  ) => THREE.Mesh;
  addBeam: (
    parent: THREE.Object3D,
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    widthX: number,
    widthZ: number,
    mat: THREE.Material,
    castShadow?: boolean,
  ) => THREE.Mesh;
  createLowerBodyWithArches: (
    cfg: LowerBodyConfig,
    mat: THREE.Material,
  ) => THREE.Mesh;
  addGreenhouse: (
    parent: THREE.Object3D,
    cfg: GreenhouseConfig,
    mats: CarMaterialSet,
  ) => void;
  createDetailedWheel: (
    radius: number,
    width: number,
    style: RimStyle,
    mats: CarMaterialSet,
  ) => THREE.Group;
  addWheelsAndWells: (
    parent: THREE.Object3D,
    rearWheelZ: number,
    frontWheelZ: number,
    wheelR: number,
    wheelW: number,
    bodyWidth: number,
    sillY: number,
    style: RimStyle,
    mats: CarMaterialSet,
    options?: WheelWellsOptions,
  ) => void;
  addDoorsAndHandles: (
    parent: THREE.Object3D,
    cfg: DoorConfig,
    mats: CarMaterialSet,
  ) => void;
  addWingMirrors: (
    parent: THREE.Object3D,
    z: number,
    y: number,
    halfW: number,
    capMat: THREE.Material,
    mats: CarMaterialSet,
  ) => void;
  addLicensePlate: (
    parent: THREE.Object3D,
    z: number,
    y: number,
    isFront: boolean,
    mats: CarMaterialSet,
    plateW?: number,
    plateH?: number,
    tiltX?: number,
  ) => void;
  addExhaustTips: (
    parent: THREE.Object3D,
    xs: number[],
    z: number,
    y: number,
    radius: number,
    mats: CarMaterialSet,
    ovalScaleX?: number,
  ) => void;
  addBrandEmblems: (
    parent: THREE.Object3D,
    carId: string,
    placement: EmblemPlacement,
    mats: CarMaterialSet,
    maxAnisotropy: number,
  ) => void;
}
