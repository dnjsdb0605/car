import * as THREE from 'three';
import type { CarSpec } from '../data/carsData';
import { getCarPerformanceStats } from './carStats';
import {
  BARRIER_OFFSET,
  CURB_OUTER_OFFSET,
  type BuiltTrackCircuit,
  type StartGridSlot,
} from './trackCircuit';

export interface AiCarWheelRig {
  frontSteerPivots: THREE.Object3D[];
  spinPivots: { obj: THREE.Object3D; radius: number }[];
}

export interface AiVehicleDimensions {
  width: number;
  height: number;
  length: number;
}

export interface AiRacerSetup {
  car: CarSpec;
  carContainer: THREE.Group;
  carBodyTiltGroup: THREE.Group;
  wheelRig: AiCarWheelRig;
  dimensions: AiVehicleDimensions;
  gridSlotIndex: number; // 0, 1, 2
  skillTier: 0 | 1 | 2; // 0=가장 빠른 라이벌, 1=중간, 2=느긋한 라이벌
  dotColor: string;
}

export const AI_DOT_COLORS = ['#38bdf8', '#fb7185', '#c084fc'] as const;
export const PLAYER_DOT_COLOR = '#fbbf24';

/**
 * 50종 전체 중 내 차와 겹치지 않게 무작위 3대를 고릅니다 (잠금 여부 무관).
 * 성능 점수가 높은 차일수록 높은 실력 티어를 자연스럽게 배정합니다.
 */
export function pickRandomAiCars(
  allCars: readonly CarSpec[],
  playerCarId: string,
  count = 3,
): CarSpec[] {
  const pool = allCars.filter((c) => c.id !== playerCarId);
  // Fisher-Yates 부분 셔플
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  const picked = copy.slice(0, count);
  // 성능 합계가 높은 차를 앞 실력 티어로 정렬해 차종 인상과 속도가 자연스럽게 어울리게 함
  picked.sort((a, b) => {
    const sa = getCarPerformanceStats(a.id);
    const sb = getCarPerformanceStats(b.id);
    const scoreA = sa.topSpeed * 2 + sa.acceleration + sa.handling * 0.5;
    const scoreB = sb.topSpeed * 2 + sb.acceleration + sb.handling * 0.5;
    return scoreB - scoreA;
  });
  return picked;
}

// 체크포인트 (플레이어와 동일한 6개 순서형 체크포인트)
const AI_CHECKPOINTS = [0.14, 0.28, 0.44, 0.6, 0.76, 0.9] as const;

interface SkillConfig {
  speedRatio: number; // 플레이어 최고속 대비 직선 최고속 비율
  curveFloor: number; // 급커브 시 최저 속도 비율
  accelFactor: number;
  startDelaySec: number;
  baseLane: number;
  weaveFreq: number;
  weaveAmp: number;
}

// 어린이도 1등을 노릴 수 있는 재미있는 실력 분포 (차마다 실력 차 분명)
const SKILL_CONFIGS: Record<0 | 1 | 2, SkillConfig> = {
  0: {
    speedRatio: 0.865,
    curveFloor: 0.64,
    accelFactor: 0.9,
    startDelaySec: 0.08,
    baseLane: -0.95,
    weaveFreq: 0.42,
    weaveAmp: 0.65,
  },
  1: {
    speedRatio: 0.795,
    curveFloor: 0.6,
    accelFactor: 0.84,
    startDelaySec: 0.2,
    baseLane: 0.95,
    weaveFreq: 0.35,
    weaveAmp: 0.75,
  },
  2: {
    speedRatio: 0.725,
    curveFloor: 0.56,
    accelFactor: 0.78,
    startDelaySec: 0.32,
    baseLane: 0.0,
    weaveFreq: 0.28,
    weaveAmp: 0.7,
  },
};

export interface CollidableVehicle {
  posX: number;
  posZ: number;
  heading: number;
  speed: number;
  width: number;
  length: number;
}

export class AiRacerAgent implements CollidableVehicle {
  public readonly car: CarSpec;
  public readonly dotColor: string;
  public readonly width: number;
  public readonly length: number;

  public posX = 0;
  public posZ = 0;
  public heading = 0;
  public speed = 0;

  public lap = 1;
  public finished = false;
  public finishTimeMs: number | null = null;
  public lastTrackT = 0.985;
  public nextCheckpointIndex = 0;

  private readonly track: BuiltTrackCircuit;
  private readonly carContainer: THREE.Group;
  private readonly carBodyTiltGroup: THREE.Group;
  private readonly wheelRig: AiCarWheelRig;
  private readonly gridSlot: StartGridSlot;
  private readonly skill: SkillConfig;
  private readonly maxStraightSpeed: number;
  private readonly accelRate: number;
  private readonly collisionMargin: number;
  private readonly phaseOffset: number;

  private steerAngle = 0;
  private wheelSpinAngle = 0;
  private bodyRoll = 0;
  private lastSampleIndex = 0;
  private raceClock = 0;
  private avoidLaneShift = 0;

  constructor(
    track: BuiltTrackCircuit,
    setup: AiRacerSetup,
    playerMaxRoadSpeed: number,
    playerAccelRate: number,
  ) {
    this.track = track;
    this.car = setup.car;
    this.dotColor = setup.dotColor;
    this.carContainer = setup.carContainer;
    this.carBodyTiltGroup = setup.carBodyTiltGroup;
    this.wheelRig = setup.wheelRig;
    this.width = setup.dimensions.width;
    this.length = setup.dimensions.length;
    this.gridSlot =
      track.startGridSlots[setup.gridSlotIndex] ?? track.startGridSlots[0];
    this.skill = SKILL_CONFIGS[setup.skillTier];

    // 차체 자체 특성의 소폭 차이를 더해 차마다 개성 있는 속도감
    const ownStats = getCarPerformanceStats(setup.car.id);
    const ownFlavor = 0.97 + (ownStats.topSpeed - 3) * 0.014;
    this.maxStraightSpeed = playerMaxRoadSpeed * this.skill.speedRatio * ownFlavor;
    this.accelRate = playerAccelRate * this.skill.accelFactor;
    this.collisionMargin = THREE.MathUtils.clamp(
      this.width * 0.62 + 0.16,
      1.15,
      1.75,
    );
    this.phaseOffset = setup.gridSlotIndex * 2.1 + 0.6;

    this.reset();
  }

  public reset(): void {
    this.posX = this.gridSlot.pos.x;
    this.posZ = this.gridSlot.pos.z;
    this.heading = this.gridSlot.heading;
    this.speed = 0;
    this.steerAngle = 0;
    this.wheelSpinAngle = 0;
    this.bodyRoll = 0;
    this.raceClock = 0;
    this.avoidLaneShift = 0;

    const q = this.track.queryPoint(this.posX, this.posZ);
    this.lastSampleIndex = q.sampleIndex;
    this.lastTrackT = q.t;

    this.lap = 1;
    this.nextCheckpointIndex = 0;
    this.finished = false;
    this.finishTimeMs = null;

    this.syncTransforms();
  }

  public step(
    dt: number,
    isRacing: boolean,
    elapsedMs: number,
    totalLaps: number,
    otherCars: readonly CollidableVehicle[],
  ): void {
    if (!isRacing) {
      this.syncTransforms();
      return;
    }

    this.raceClock += dt;
    if (this.raceClock < this.skill.startDelaySec) {
      this.syncTransforms();
      return;
    }

    const samples = this.track.samples;
    const n = samples.length;
    const q = this.track.queryPoint(this.posX, this.posZ, this.lastSampleIndex);
    this.lastSampleIndex = q.sampleIndex;

    // 1. 앞차 회피용 부드러운 횡이동 계산
    let desiredAvoid = 0;
    const fxNow = Math.sin(this.heading);
    const fzNow = Math.cos(this.heading);
    for (const other of otherCars) {
      if (other === this) continue;
      const dx = other.posX - this.posX;
      const dz = other.posZ - this.posZ;
      const distSq = dx * dx + dz * dz;
      if (distSq > 110 || distSq < 0.01) continue;
      const forwardDist = dx * fxNow + dz * fzNow;
      if (forwardDist > 1.0 && forwardDist < 10.5) {
        const rightX = -fzNow;
        const rightZ = fxNow;
        const sideDist = dx * rightX + dz * rightZ;
        if (Math.abs(sideDist) < 2.6) {
          // 앞차가 오른쪽에 있으면 왼쪽으로, 왼쪽에 있으면 오른쪽으로 살짝 비켜 주행
          desiredAvoid += sideDist >= 0 ? -1.8 : 1.8;
        }
      }
    }
    desiredAvoid = THREE.MathUtils.clamp(desiredAvoid, -2.1, 2.1);
    this.avoidLaneShift = THREE.MathUtils.damp(
      this.avoidLaneShift,
      desiredAvoid,
      3.5,
      dt,
    );

    // 2. 트랙 가운데 선을 따라 앞쪽 목표점 추종
    const lookAheadSteps = Math.round(
      THREE.MathUtils.clamp(5 + this.speed * 0.16, 6, 12),
    );
    const targetSample = samples[(q.sampleIndex + lookAheadSteps) % n];

    // 초반 출발 직후에는 원래 그리드 레인에서 서서히 중앙선 근처로 합류
    const mergeAlpha = THREE.MathUtils.clamp(this.raceClock / 2.2, 0, 1);
    const dynamicCenterLane =
      this.skill.baseLane +
      Math.sin(this.raceClock * this.skill.weaveFreq + this.phaseOffset) *
        this.skill.weaveAmp;
    const targetLane = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(this.gridSlot.lateralOffset, dynamicCenterLane, mergeAlpha) +
        this.avoidLaneShift,
      -3.8,
      3.8,
    );

    const targetX = targetSample.pos.x + targetSample.right.x * targetLane;
    const targetZ = targetSample.pos.z + targetSample.right.z * targetLane;

    const desiredHeading = Math.atan2(targetX - this.posX, targetZ - this.posZ);
    const headingError = Math.atan2(
      Math.sin(desiredHeading - this.heading),
      Math.cos(desiredHeading - this.heading),
    );

    const maxSteer = 0.56;
    const targetSteer = THREE.MathUtils.clamp(headingError * 1.45, -maxSteer, maxSteer);
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, targetSteer, 9.5, dt);

    // 3. 앞쪽 커브 강도에 따라 자동으로 속도 감속 (직선 빠르게, 코너 안정감 있게)
    const curCurv = samples[q.sampleIndex].curvature;
    const aheadCurv = samples[(q.sampleIndex + 6) % n].curvature;
    const curveSeverity = Math.max(curCurv, aheadCurv);
    const paceWave =
      1 + Math.sin(this.raceClock * 0.24 + this.phaseOffset) * 0.025;
    const cornerMultiplier = THREE.MathUtils.lerp(
      1.0,
      this.skill.curveFloor,
      curveSeverity,
    );

    let targetSpeed = this.maxStraightSpeed * cornerMultiplier * paceWave;
    if (this.finished) {
      // 완주한 컴퓨터 차는 결승선에 멈추지 않고 느긋하게 순항
      targetSpeed *= 0.58;
    } else if (q.absOffset > CURB_OUTER_OFFSET) {
      // 잔디로 밀려나면 플레이어와 마찬가지로 감속
      targetSpeed = Math.min(targetSpeed, 11.1);
    }

    if (this.speed < targetSpeed) {
      this.speed = Math.min(targetSpeed, this.speed + this.accelRate * dt);
    } else {
      this.speed = Math.max(targetSpeed, this.speed - 22.0 * dt);
    }

    // 4. 조향 회전 & 위치 갱신
    if (this.speed > 0.15) {
      const lowSpeedBoost = THREE.MathUtils.clamp(this.speed / 6.0, 0.3, 1);
      this.heading += this.steerAngle * 3.25 * lowSpeedBoost * dt;
    }

    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    this.posX += fx * this.speed * dt;
    this.posZ += fz * this.speed * dt;

    // 5. 외곽/내곽 벽 안전 클램프
    const qAfter = this.track.queryPoint(
      this.posX,
      this.posZ,
      this.lastSampleIndex,
    );
    this.lastSampleIndex = qAfter.sampleIndex;
    const maxAllowedOffset = BARRIER_OFFSET - this.collisionMargin;
    if (qAfter.absOffset > maxAllowedOffset) {
      const sideSign = Math.sign(qAfter.signedOffset) || 1;
      this.posX = qAfter.closestPoint.x + qAfter.right.x * (sideSign * maxAllowedOffset);
      this.posZ = qAfter.closestPoint.z + qAfter.right.z * (sideSign * maxAllowedOffset);
      this.speed *= Math.max(0.85, 1 - 1.5 * dt);
    }

    // 6. AI 체크포인트 & 랩/완주 판정
    if (!this.finished) {
      const curT = qAfter.t;
      if (this.nextCheckpointIndex < AI_CHECKPOINTS.length) {
        const cpT = AI_CHECKPOINTS[this.nextCheckpointIndex];
        if (curT >= cpT && curT < cpT + 0.12) {
          this.nextCheckpointIndex += 1;
        }
      }
      if (
        this.nextCheckpointIndex === AI_CHECKPOINTS.length &&
        this.lastTrackT > 0.84 &&
        curT < 0.16
      ) {
        this.nextCheckpointIndex = 0;
        if (this.lap >= totalLaps) {
          this.finished = true;
          this.finishTimeMs = elapsedMs;
        } else {
          this.lap += 1;
        }
      }
      this.lastTrackT = curT;
    }

    // 7. 바퀴 회전 & 차체 롤
    this.wheelSpinAngle += this.speed * dt;
    const targetRoll =
      this.steerAngle * THREE.MathUtils.clamp(this.speed / 30, 0, 1) * 0.08;
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 9, dt);
  }

  public clampToTrackBarriers(): void {
    const q = this.track.queryPoint(this.posX, this.posZ, this.lastSampleIndex);
    this.lastSampleIndex = q.sampleIndex;
    const maxAllowedOffset = BARRIER_OFFSET - this.collisionMargin;
    if (q.absOffset > maxAllowedOffset) {
      const sideSign = Math.sign(q.signedOffset) || 1;
      this.posX = q.closestPoint.x + q.right.x * (sideSign * maxAllowedOffset);
      this.posZ = q.closestPoint.z + q.right.z * (sideSign * maxAllowedOffset);
    }
  }

  public syncTransforms(): void {
    this.carContainer.position.set(this.posX, 0.045, this.posZ);
    this.carContainer.rotation.y = this.heading;
    this.carBodyTiltGroup.rotation.set(0, 0, this.bodyRoll);

    for (const pivot of this.wheelRig.frontSteerPivots) {
      pivot.rotation.y = this.steerAngle;
    }
    for (const item of this.wheelRig.spinPivots) {
      item.obj.rotation.x = this.wheelSpinAngle / Math.max(0.18, item.radius);
    }
  }

  public getRaceProgress(totalLaps: number): number {
    if (this.finished) {
      return totalLaps + 10 - (this.finishTimeMs ?? 0) * 1e-6;
    }
    return computeMonotonicProgress(
      this.lap,
      this.lastTrackT,
      this.nextCheckpointIndex,
    );
  }
}

/**
 * 출발선 뒤(-6m ~ -13m, t≈0.97~0.99)에서도 순위가 뒤바뀌지 않는 단조 증가 진행도 계산
 */
export function computeMonotonicProgress(
  lap: number,
  trackT: number,
  nextCheckpointIndex: number,
): number {
  let lapFraction = trackT;
  if (nextCheckpointIndex === 0 && trackT > 0.82) {
    lapFraction = trackT - 1;
  } else if (nextCheckpointIndex >= 4 && trackT < 0.15) {
    lapFraction = 1 + trackT;
  }
  return lap - 1 + lapFraction;
}

/**
 * 2-원 캡슐 근사로 차량끼리 겹치지 않고 부드럽게 살짝 밀리도록 충돌 처리
 */
export function resolveCarCollisions(vehicles: CollidableVehicle[]): void {
  const count = vehicles.length;
  for (let i = 0; i < count; i++) {
    const a = vehicles[i];
    const ax = Math.sin(a.heading);
    const az = Math.cos(a.heading);
    const aOffset = a.length * 0.24;
    const aRad = Math.max(0.88, a.width * 0.54);

    for (let j = i + 1; j < count; j++) {
      const b = vehicles[j];
      const bx = Math.sin(b.heading);
      const bz = Math.cos(b.heading);
      const bOffset = b.length * 0.24;
      const bRad = Math.max(0.88, b.width * 0.54);
      const minDist = aRad + bRad;
      const minDistSq = minDist * minDist;

      let deepestPen = 0;
      let pushNx = 0;
      let pushNz = 0;

      // 앞/뒤 두 원 쌍(총 4쌍) 중 가장 깊게 겹친 축을 찾아 부드럽게 분리
      for (const sa of [-1, 1]) {
        const acx = a.posX + ax * (aOffset * sa);
        const acz = a.posZ + az * (aOffset * sa);
        for (const sb of [-1, 1]) {
          const bcx = b.posX + bx * (bOffset * sb);
          const bcz = b.posZ + bz * (bOffset * sb);
          const dx = acx - bcx;
          const dz = acz - bcz;
          const dSq = dx * dx + dz * dz;
          if (dSq < minDistSq) {
            const dist = Math.sqrt(dSq);
            const pen = minDist - dist;
            if (pen > deepestPen) {
              deepestPen = pen;
              if (dist > 0.0001) {
                pushNx = dx / dist;
                pushNz = dz / dist;
              } else {
                // 완전히 같은 점일 때는 횡방향으로 안전 분리
                pushNx = -az;
                pushNz = ax;
              }
            }
          }
        }
      }

      if (deepestPen > 0) {
        const halfPush = deepestPen * 0.54;
        a.posX += pushNx * halfPush;
        a.posZ += pushNz * halfPush;
        b.posX -= pushNx * halfPush;
        b.posZ -= pushNz * halfPush;

        // 앞뒤 추돌 시 살짝 속도 전달 및 부드러운 감속 (멈추지 않고 밀림 느낌)
        const aDot = ax * pushNx + az * pushNz;
        const bDot = bx * pushNx + bz * pushNz;
        if (aDot < -0.45 && a.speed > b.speed) {
          const diff = a.speed - b.speed;
          a.speed = Math.max(4, a.speed - diff * 0.28);
          b.speed += diff * 0.16;
        } else if (bDot > 0.45 && b.speed > a.speed) {
          const diff = b.speed - a.speed;
          b.speed = Math.max(4, b.speed - diff * 0.28);
          a.speed += diff * 0.16;
        }
      }
    }
  }
}
