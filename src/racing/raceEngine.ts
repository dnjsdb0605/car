import * as THREE from 'three';
import type { CarSpec } from '../data/carsData';
import {
  AiRacerAgent,
  computeMonotonicProgress,
  PLAYER_DOT_COLOR,
  resolveCarCollisions,
  type AiRacerSetup,
  type CollidableVehicle,
} from './aiRacers';
import {
  buildCarPhysicsProfile,
  getCarPerformanceStats,
  type CarPhysicsProfile,
} from './carStats';
import {
  BARRIER_OFFSET,
  CURB_OUTER_OFFSET,
  type BuiltTrackCircuit,
  type GantryLightState,
} from './trackCircuit';

export interface VehicleDimensions {
  width: number;
  height: number;
  length: number;
}

export const TOTAL_LAPS = 3;

export interface RaceControlInput {
  left: boolean;
  right: boolean;
  accelerate: boolean;
  brake: boolean;
}

export type RacePhase = 'countdown' | 'racing' | 'finished';

export interface MinimapRacerDot {
  id: string;
  x: number;
  z: number;
  isPlayer: boolean;
  color: string;
}

export interface RaceStandingEntry {
  id: string;
  car: CarSpec;
  isPlayer: boolean;
  rank: number; // 1..4
  finished: boolean;
  finishTimeMs: number | null;
  color: string;
}

export interface RaceHudSnapshot {
  phase: RacePhase;
  countdownStep: number; // 3, 2, 1, 0(출발!)
  lap: number; // 1..TOTAL_LAPS
  totalLaps: number;
  rank: number; // 1..4
  totalRacers: number;
  elapsedMs: number;
  currentLapMs: number;
  lapTimesMs: number[];
  fastestLapMs: number | null;
  speedKmh: number;
  offRoad: boolean;
  wrongWay: boolean;
  needsTrackRecovery: boolean;
  lapBanner: string | null;
  racerDots: MinimapRacerDot[];
  standings: RaceStandingEntry[];
}

export interface CarWheelRig {
  frontSteerPivots: THREE.Object3D[];
  spinPivots: { obj: THREE.Object3D; radius: number }[];
}

/**
 * 퀴즈 3D 차량 모델에서 앞바퀴 조향 피벗과 4륜 회전 피벗을 자동으로 찾아 연결합니다.
 */
export function extractCarWheelRig(carRoot: THREE.Object3D): CarWheelRig {
  const frontSteerPivots: THREE.Object3D[] = [];
  const spinPivots: { obj: THREE.Object3D; radius: number }[] = [];

  carRoot.traverse((child) => {
    if (child.userData?.isWheelSteerPivot && child.userData?.isFrontWheel) {
      frontSteerPivots.push(child);
    }
    if (child.userData?.isWheelSpinPivot) {
      const radius =
        typeof child.userData.wheelRadius === 'number'
          ? child.userData.wheelRadius
          : 0.36;
      spinPivots.push({ obj: child, radius });
    }
  });

  return { frontSteerPivots, spinPivots };
}

/**
 * 시간(ms)을 00:00.00 형식의 레이싱 타임 문자열로 포맷합니다.
 */
export function formatRaceTime(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(clamped / 60000);
  const seconds = Math.floor((clamped % 60000) / 1000);
  const hundredths = Math.floor((clamped % 1000) / 10);
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  const hh = String(hundredths).padStart(2, '0');
  return `${mm}:${ss}.${hh}`;
}

/**
 * 레이싱 전용 경량 효과음 (카운트다운 신호음, 출발음, 랩 통과, 완주/1등 우승 팡파르)
 */
class RaceSoundSynth {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(next: boolean): void {
    this.muted = next;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playCountdownBeep(isGo: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    if (isGo) {
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
    }
    const dur = isGo ? 0.34 : 0.16;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isGo ? 0.11 : 0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playLapChime(isFinalLap: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isFinalLap ? [587.33, 783.99, 1046.5] : [523.25, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playFinishFanfare(isFirstPlace: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isFirstPlace
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(isFirstPlace ? 0.11 : 0.095, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

// 프레임 루프 내 GC 방지를 위한 재사용 임시 벡터
const _camDesiredPos = new THREE.Vector3();
const _camDesiredLook = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();

// 공통 물리 상수 (차종별 최고속도·가속·핸들링은 physicsProfile에서 주입)
const MAX_GRASS_SPEED = 11.1; // 도로 밖 잔디 구간 최고 속도 약 40 km/h
const MAX_REVERSE_SPEED = -9.5; // 약 -34 km/h
const GRASS_ACCEL_RATE = 10.5;
const BRAKE_RATE = 34.0;
const REVERSE_ACCEL = 11.0;
const ROAD_COAST_DRAG = 5.2;
const GRASS_SLOWDOWN_RATE = 24.0; // 잔디 진입 시 40km/h까지 빠르게 감속

// 순서대로 통과해야 바퀴 수가 올라가는 6개 트랙 체크포인트 (지름길 방지)
const TRACK_CHECKPOINTS = [0.14, 0.28, 0.44, 0.6, 0.76, 0.9] as const;

const DEFAULT_PHYSICS = buildCarPhysicsProfile(getCarPerformanceStats('ioniq5'));
const DEFAULT_DIMENSIONS: VehicleDimensions = {
  width: 1.9,
  height: 1.6,
  length: 4.65,
};

export class ArcadeRaceEngine implements CollidableVehicle {
  public readonly sound = new RaceSoundSynth();

  public posX = 0;
  public posZ = 0;
  public heading = 0;
  public speed = 0; // m/s
  public readonly width: number;
  public readonly length: number;

  private track: BuiltTrackCircuit;
  private playerCar: CarSpec;
  private carContainer: THREE.Group;
  private carBodyTiltGroup: THREE.Group;
  private wheelRig: CarWheelRig;
  private physics: CarPhysicsProfile;
  private collisionMargin: number;
  private camBaseDist: number;
  private camBaseHeight: number;
  private camLookAheadY: number;

  private aiAgents: AiRacerAgent[] = [];
  private allVehicles: CollidableVehicle[] = [];

  private phase: RacePhase = 'countdown';
  private countdownTimer = 0;
  private lastCountdownStep = 4;
  private goBannerTimer = 0;

  private steerAngle = 0; // visual & physics steer (-right, +left)
  private wheelSpinAngle = 0;
  private bodyRoll = 0;
  private bodyPitch = 0;

  private offRoad = false;
  private offRoadTimer = 0;
  private wrongWay = false;
  private wrongWayTimer = 0;
  private needsTrackRecovery = false;
  private lastSampleIndex = 0;
  private lastTrackT = 0.985;

  private lap = 1;
  private nextCheckpointIndex = 0;
  private totalTimeMs = 0;
  private currentLapMs = 0;
  private lapTimesMs: number[] = [];
  private finishTimeMs: number | null = null;
  private lapBanner: string | null = null;
  private lapBannerTimer = 0;
  private lockedStandings: RaceStandingEntry[] | null = null;

  // 부드러운 추적 카메라 상태
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();

  constructor(
    track: BuiltTrackCircuit,
    playerCar: CarSpec,
    carContainer: THREE.Group,
    carBodyTiltGroup: THREE.Group,
    wheelRig: CarWheelRig,
    physics: CarPhysicsProfile = DEFAULT_PHYSICS,
    dimensions: VehicleDimensions = DEFAULT_DIMENSIONS,
    aiSetups: AiRacerSetup[] = [],
  ) {
    this.track = track;
    this.playerCar = playerCar;
    this.carContainer = carContainer;
    this.carBodyTiltGroup = carBodyTiltGroup;
    this.wheelRig = wheelRig;
    this.physics = physics;
    this.width = dimensions.width;
    this.length = dimensions.length;

    // 트럭·리무진·밴 등 큰 차도 자연스럽게 보이도록 차 크기에 맞춰 카메라 거리·높이·충돌 여유 자동 계산
    const lengthDelta = dimensions.length - 4.6;
    const heightDelta = dimensions.height - 1.55;
    this.camBaseDist = THREE.MathUtils.clamp(
      10.2 + lengthDelta * 1.25 + Math.max(0, heightDelta) * 1.75,
      8.8,
      13.6,
    );
    this.camBaseHeight = THREE.MathUtils.clamp(
      4.2 + Math.max(0, heightDelta) * 1.18 + Math.max(0, lengthDelta) * 0.25,
      3.75,
      5.6,
    );
    this.camLookAheadY = THREE.MathUtils.clamp(
      dimensions.height * 0.72,
      0.95,
      1.85,
    );
    this.collisionMargin = THREE.MathUtils.clamp(
      dimensions.width * 0.65 + 0.16,
      1.15,
      1.75,
    );

    this.aiAgents = aiSetups.map(
      (setup) =>
        new AiRacerAgent(
          track,
          setup,
          this.physics.maxRoadSpeed,
          this.physics.accelRate,
        ),
    );
    this.allVehicles = [this, ...this.aiAgents];

    this.reset();
  }

  public reset(): void {
    this.phase = 'countdown';
    this.countdownTimer = 2.65; // 3(0.85s) -> 2(0.85s) -> 1(0.85s) -> 출발!
    this.lastCountdownStep = 4;
    this.goBannerTimer = 0;

    // 플레이어는 2x2 출발 그리드 4번 슬롯 (뒷줄 오른쪽)
    const playerSlot = this.track.startGridSlots[3] ?? {
      pos: this.track.startPos,
      heading: this.track.startHeading,
    };
    this.posX = playerSlot.pos.x;
    this.posZ = playerSlot.pos.z;
    this.heading = playerSlot.heading;
    this.speed = 0;
    this.steerAngle = 0;
    this.wheelSpinAngle = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.offRoad = false;
    this.offRoadTimer = 0;
    this.wrongWay = false;
    this.wrongWayTimer = 0;
    this.needsTrackRecovery = false;

    const q = this.track.queryPoint(this.posX, this.posZ);
    this.lastSampleIndex = q.sampleIndex;
    this.lastTrackT = q.t;

    this.lap = 1;
    this.nextCheckpointIndex = 0;
    this.totalTimeMs = 0;
    this.currentLapMs = 0;
    this.lapTimesMs = [];
    this.finishTimeMs = null;
    this.lapBanner = null;
    this.lapBannerTimer = 0;
    this.lockedStandings = null;

    for (const ai of this.aiAgents) {
      ai.reset();
    }

    this.track.setGantryLights('off');
    this.syncCarTransforms();

    // 카메라 초기 위치: 앞줄의 컴퓨터 차 3대까지 한눈에 들어오는 출발 뷰
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    this.camPos.set(
      this.posX - fx * (this.camBaseDist + 0.4),
      this.camBaseHeight + 0.15,
      this.posZ - fz * (this.camBaseDist + 0.4),
    );
    this.camLook.set(
      this.posX + fx * 6.4,
      this.camLookAheadY,
      this.posZ + fz * 6.4,
    );
  }

  /**
   * 가장 가까운 아스팔트 도로 중앙으로 차량을 정방향 복귀시킵니다 (키보드 R / 버튼)
   */
  public recoverToTrack(): void {
    if (this.phase !== 'racing') return;
    const q = this.track.queryPoint(this.posX, this.posZ, this.lastSampleIndex);
    this.posX = q.closestPoint.x;
    this.posZ = q.closestPoint.z;
    this.heading = Math.atan2(q.tangent.x, q.tangent.z);
    this.speed = 0;
    this.steerAngle = 0;
    this.bodyRoll = 0;
    this.bodyPitch = 0;
    this.offRoad = false;
    this.offRoadTimer = 0;
    this.wrongWay = false;
    this.wrongWayTimer = 0;
    this.needsTrackRecovery = false;
    this.lastSampleIndex = q.sampleIndex;
    this.lastTrackT = q.t;
    this.syncCarTransforms();
  }

  public step(
    rawDt: number,
    input: RaceControlInput,
    camera: THREE.PerspectiveCamera,
  ): RaceHudSnapshot {
    const dt = Math.min(rawDt, 0.05);

    // 1. 카운트다운 단계 처리 (3 -> 2 -> 1 -> 출발!)
    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      let stepNum: number;
      let lightState: GantryLightState;

      if (this.countdownTimer > 1.75) {
        stepNum = 3;
        lightState = 'count3';
      } else if (this.countdownTimer > 0.9) {
        stepNum = 2;
        lightState = 'count2';
      } else if (this.countdownTimer > 0) {
        stepNum = 1;
        lightState = 'count1';
      } else {
        stepNum = 0;
        lightState = 'go';
      }

      if (stepNum !== this.lastCountdownStep) {
        this.lastCountdownStep = stepNum;
        this.track.setGantryLights(lightState);
        this.sound.playCountdownBeep(stepNum === 0);
      }

      if (this.countdownTimer <= 0) {
        this.phase = 'racing';
        this.goBannerTimer = 0.95;
      }

      const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      this.steerAngle = THREE.MathUtils.damp(
        this.steerAngle,
        steerInput * this.physics.maxSteerAngle * 0.7,
        10,
        dt,
      );
      this.syncCarTransforms();
      for (const ai of this.aiAgents) {
        ai.syncTransforms();
      }
      this.updateChaseCamera(camera, dt);
      return this.getSnapshot();
    }

    if (this.goBannerTimer > 0) {
      this.goBannerTimer = Math.max(0, this.goBannerTimer - dt);
    }
    if (this.lapBannerTimer > 0) {
      this.lapBannerTimer = Math.max(0, this.lapBannerTimer - dt);
      if (this.lapBannerTimer === 0) {
        this.lapBanner = null;
      }
    }

    // 2. 주행 또는 완주 후 자연 감속 처리
    const activeInput: RaceControlInput =
      this.phase === 'racing'
        ? input
        : { left: false, right: false, accelerate: false, brake: false };

    if (this.phase === 'racing') {
      const ms = dt * 1000;
      this.totalTimeMs += ms;
      this.currentLapMs += ms;
    }

    // 가속 / 브레이크 / 후진 (차량 성능값 반영 + 잔디 구간 최고 40 km/h 제한)
    const maxRoadSpeed = this.physics.maxRoadSpeed;
    const maxSpeed = this.offRoad ? MAX_GRASS_SPEED : maxRoadSpeed;
    let targetPitch = 0;

    if (activeInput.accelerate) {
      if (this.speed < maxSpeed) {
        if (this.offRoad) {
          this.speed = Math.min(maxSpeed, this.speed + GRASS_ACCEL_RATE * dt);
        } else {
          const speedRatio = Math.max(0, this.speed / maxRoadSpeed);
          const accelBoost = 1.15 - speedRatio * 0.45;
          this.speed = Math.min(
            maxSpeed,
            this.speed + this.physics.accelRate * accelBoost * dt,
          );
        }
        targetPitch = -0.022;
      } else {
        const decel = this.offRoad ? GRASS_SLOWDOWN_RATE : 10.0;
        this.speed = Math.max(maxSpeed, this.speed - decel * dt);
      }
    } else if (activeInput.brake) {
      if (this.speed > 0.6) {
        this.speed = Math.max(0, this.speed - BRAKE_RATE * dt);
        targetPitch = 0.032;
      } else {
        const revLimit = this.offRoad
          ? MAX_REVERSE_SPEED * 0.6
          : MAX_REVERSE_SPEED;
        this.speed = Math.max(revLimit, this.speed - REVERSE_ACCEL * dt);
        targetPitch = 0.015;
      }
    } else {
      const coastDrag =
        this.phase === 'finished'
          ? 8.5
          : this.offRoad
            ? GRASS_SLOWDOWN_RATE * 0.65
            : ROAD_COAST_DRAG;
      if (Math.abs(this.speed) <= coastDrag * dt) {
        this.speed = 0;
      } else {
        this.speed -= Math.sign(this.speed) * coastDrag * dt;
      }
    }

    // 아케이드 조향
    const steerInput = (activeInput.left ? 1 : 0) - (activeInput.right ? 1 : 0);
    const speedFactor = THREE.MathUtils.clamp(
      Math.abs(this.speed) / Math.max(30, maxRoadSpeed * 0.9),
      0,
      1,
    );
    const effectiveSteerLimit =
      this.physics.maxSteerAngle *
      (1 - speedFactor * this.physics.highSpeedSteerDrop);
    const targetSteer = steerInput * effectiveSteerLimit;
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, targetSteer, 11, dt);

    if (Math.abs(this.speed) > 0.15) {
      const turnDir = this.speed >= 0 ? 1 : -1;
      const lowSpeedBoost = THREE.MathUtils.clamp(
        Math.abs(this.speed) / 6.5,
        0.25,
        1,
      );
      const yawRate =
        this.steerAngle * this.physics.yawMultiplier * lowSpeedBoost * turnDir;
      this.heading += yawRate * dt;
    }

    // 전진 위치 이동
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    this.posX += fx * this.speed * dt;
    this.posZ += fz * this.speed * dt;

    // 3. 컴퓨터 차 3대 스텝 + 차끼리 부드러운 충돌 분리
    for (const ai of this.aiAgents) {
      ai.step(
        dt,
        true,
        this.totalTimeMs,
        TOTAL_LAPS,
        this.allVehicles,
      );
    }

    resolveCarCollisions(this.allVehicles);

    for (const ai of this.aiAgents) {
      ai.clampToTrackBarriers();
      ai.syncTransforms();
    }

    // 4. 플레이어 트랙 거리 검사: 잔디 구간 판정 & 외곽/내곽 벽 부드러운 슬라이딩 충돌
    const q = this.track.queryPoint(this.posX, this.posZ, this.lastSampleIndex);
    this.lastSampleIndex = q.sampleIndex;
    this.offRoad = q.absOffset > CURB_OUTER_OFFSET;

    const maxAllowedOffset = BARRIER_OFFSET - this.collisionMargin;
    if (q.absOffset > maxAllowedOffset) {
      const sideSign = Math.sign(q.signedOffset) || 1;
      this.posX = q.closestPoint.x + q.right.x * (sideSign * maxAllowedOffset);
      this.posZ = q.closestPoint.z + q.right.z * (sideSign * maxAllowedOffset);

      const forwardDotRight = fx * q.right.x + fz * q.right.z;
      const forwardDotTangent = fx * q.tangent.x + fz * q.tangent.z;
      const movingIntoWall =
        forwardDotRight * sideSign * Math.sign(this.speed || 1) > 0;

      if (movingIntoWall) {
        const wallDirSign = forwardDotTangent >= -0.15 ? 1 : -1;
        const wallHeading = Math.atan2(
          q.tangent.x * wallDirSign,
          q.tangent.z * wallDirSign,
        );
        const angleDiff = Math.atan2(
          Math.sin(wallHeading - this.heading),
          Math.cos(wallHeading - this.heading),
        );
        this.heading += angleDiff * Math.min(1, dt * 11.5);

        const impactAngleFactor = 1 - Math.abs(forwardDotTangent);
        const wallDragRate = 0.65 + impactAngleFactor * 2.4;
        this.speed *= Math.max(0.8, 1 - wallDragRate * dt);
        if (activeInput.accelerate && this.speed >= 0 && this.speed < 6.5) {
          this.speed = Math.min(6.5, this.speed + 8.0 * dt);
        }
      }
    }

    // 도로 이탈 / 역주행 감지 -> '트랙으로 돌아가기' 안내 버튼 표시
    const updatedFx = Math.sin(this.heading);
    const updatedFz = Math.cos(this.heading);
    const alignmentWithTrack = updatedFx * q.tangent.x + updatedFz * q.tangent.z;

    if (this.phase === 'racing') {
      const isFacingWrong =
        alignmentWithTrack < -0.35 &&
        (this.speed > 1.8 || alignmentWithTrack < -0.65);
      if (isFacingWrong) {
        this.wrongWayTimer += dt;
      } else {
        this.wrongWayTimer = Math.max(0, this.wrongWayTimer - dt * 2.5);
      }
      this.wrongWay = this.wrongWayTimer >= 0.4;

      const isFarOffRoad = q.absOffset > CURB_OUTER_OFFSET + 0.9;
      if (isFarOffRoad) {
        this.offRoadTimer += dt;
      } else {
        this.offRoadTimer = Math.max(0, this.offRoadTimer - dt * 2.5);
      }
      this.needsTrackRecovery = this.wrongWay || this.offRoadTimer >= 0.9;
    } else {
      this.wrongWay = false;
      this.needsTrackRecovery = false;
    }

    // 5. 3바퀴 순서형 6-체크포인트 및 결승선 통과 판정
    if (this.phase === 'racing') {
      const curT = q.t;
      const isOnTrackCorridor = q.absOffset <= CURB_OUTER_OFFSET + 1.1;
      const isMovingForward = alignmentWithTrack > 0.2 && this.speed > 0.5;

      if (isOnTrackCorridor && isMovingForward) {
        if (this.nextCheckpointIndex < TRACK_CHECKPOINTS.length) {
          const targetT = TRACK_CHECKPOINTS[this.nextCheckpointIndex];
          if (curT >= targetT && curT < targetT + 0.1) {
            this.nextCheckpointIndex += 1;
          }
        }

        if (
          this.nextCheckpointIndex === TRACK_CHECKPOINTS.length &&
          this.lastTrackT > 0.85 &&
          curT < 0.15
        ) {
          this.lapTimesMs.push(this.currentLapMs);
          this.currentLapMs = 0;
          this.nextCheckpointIndex = 0;

          if (this.lap >= TOTAL_LAPS) {
            this.phase = 'finished';
            this.finishTimeMs = this.totalTimeMs;
            const standings = this.computeStandings();
            this.lockedStandings = standings;
            const playerRank =
              standings.find((s) => s.isPlayer)?.rank ?? 1;
            this.lapBanner = playerRank === 1 ? '1등 우승!' : '완주!';
            this.lapBannerTimer = 2.5;
            this.sound.playFinishFanfare(playerRank === 1);
          } else {
            this.lap += 1;
            const isFinal = this.lap === TOTAL_LAPS;
            this.lapBanner = isFinal
              ? '마지막 바퀴!'
              : `바퀴 ${this.lap} / ${TOTAL_LAPS}`;
            this.lapBannerTimer = 1.65;
            this.sound.playLapChime(isFinal);
          }
        }
      }
      this.lastTrackT = curT;
    }

    // 6. 차체 롤/피치 + 바퀴 굴러감 + 앞바퀴 조향 반영
    const targetRoll =
      this.steerAngle * THREE.MathUtils.clamp(this.speed / 30, -0.5, 1) * 0.085;
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 9, dt);
    this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, targetPitch, 8, dt);

    this.wheelSpinAngle += this.speed * dt;

    this.syncCarTransforms();
    this.updateChaseCamera(camera, dt);

    return this.getSnapshot();
  }

  private getPlayerProgress(): number {
    if (this.phase === 'finished') {
      return TOTAL_LAPS + 10 - (this.finishTimeMs ?? this.totalTimeMs) * 1e-6;
    }
    return computeMonotonicProgress(
      this.lap,
      this.lastTrackT,
      this.nextCheckpointIndex,
    );
  }

  private computeStandings(): RaceStandingEntry[] {
    const entries: {
      id: string;
      car: CarSpec;
      isPlayer: boolean;
      finished: boolean;
      finishTimeMs: number | null;
      progress: number;
      color: string;
    }[] = [
      {
        id: 'player',
        car: this.playerCar,
        isPlayer: true,
        finished: this.phase === 'finished',
        finishTimeMs: this.finishTimeMs,
        progress: this.getPlayerProgress(),
        color: PLAYER_DOT_COLOR,
      },
      ...this.aiAgents.map((ai, idx) => ({
        id: `ai_${idx}`,
        car: ai.car,
        isPlayer: false,
        finished: ai.finished,
        finishTimeMs: ai.finishTimeMs,
        progress: ai.getRaceProgress(TOTAL_LAPS),
        color: ai.dotColor,
      })),
    ];

    entries.sort((a, b) => b.progress - a.progress);

    return entries.map((entry, idx) => ({
      id: entry.id,
      car: entry.car,
      isPlayer: entry.isPlayer,
      rank: idx + 1,
      finished: entry.finished,
      finishTimeMs: entry.finishTimeMs,
      color: entry.color,
    }));
  }

  private syncCarTransforms(): void {
    this.carContainer.position.set(this.posX, 0.045, this.posZ);
    this.carContainer.rotation.y = this.heading;
    this.carBodyTiltGroup.rotation.set(this.bodyPitch, 0, this.bodyRoll);

    for (const pivot of this.wheelRig.frontSteerPivots) {
      pivot.rotation.y = this.steerAngle;
    }

    for (const item of this.wheelRig.spinPivots) {
      item.obj.rotation.x = this.wheelSpinAngle / Math.max(0.18, item.radius);
    }
  }

  private updateChaseCamera(camera: THREE.PerspectiveCamera, dt: number): void {
    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);
    _forwardVec.set(fx, 0, fz);

    const speedRatio = THREE.MathUtils.clamp(
      Math.abs(this.speed) / this.physics.maxRoadSpeed,
      0,
      1,
    );
    const followDist = this.camBaseDist + speedRatio * 1.3;
    const followHeight = this.camBaseHeight + speedRatio * 0.4;

    _camDesiredPos.set(
      this.posX - _forwardVec.x * followDist,
      followHeight,
      this.posZ - _forwardVec.z * followDist,
    );
    _camDesiredLook.set(
      this.posX + _forwardVec.x * 5.8,
      this.camLookAheadY,
      this.posZ + _forwardVec.z * 5.8,
    );

    const posLambda = this.phase === 'countdown' ? 4.5 : 7.0;
    const lookLambda = 11.0;

    this.camPos.x = THREE.MathUtils.damp(
      this.camPos.x,
      _camDesiredPos.x,
      posLambda,
      dt,
    );
    this.camPos.y = THREE.MathUtils.damp(
      this.camPos.y,
      _camDesiredPos.y,
      posLambda,
      dt,
    );
    this.camPos.z = THREE.MathUtils.damp(
      this.camPos.z,
      _camDesiredPos.z,
      posLambda,
      dt,
    );

    this.camLook.x = THREE.MathUtils.damp(
      this.camLook.x,
      _camDesiredLook.x,
      lookLambda,
      dt,
    );
    this.camLook.y = THREE.MathUtils.damp(
      this.camLook.y,
      _camDesiredLook.y,
      lookLambda,
      dt,
    );
    this.camLook.z = THREE.MathUtils.damp(
      this.camLook.z,
      _camDesiredLook.z,
      lookLambda,
      dt,
    );

    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);

    const targetFov = 47 + speedRatio * 7;
    if (Math.abs(camera.fov - targetFov) > 0.08) {
      camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5.5, dt);
      camera.updateProjectionMatrix();
    }
  }

  public getCarWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    return out.set(this.posX, 0.045, this.posZ);
  }

  public getSnapshot(): RaceHudSnapshot {
    const fastestLapMs =
      this.lapTimesMs.length > 0 ? Math.min(...this.lapTimesMs) : null;

    let countdownStep = -1;
    if (this.phase === 'countdown') {
      countdownStep = Math.min(3, Math.max(1, this.lastCountdownStep));
    } else if (this.goBannerTimer > 0) {
      countdownStep = 0;
    }

    const standings = this.lockedStandings ?? this.computeStandings();
    const playerStanding = standings.find((s) => s.isPlayer);

    const racerDots: MinimapRacerDot[] = [
      ...this.aiAgents.map((ai, idx) => ({
        id: `ai_${idx}`,
        x: ai.posX,
        z: ai.posZ,
        isPlayer: false,
        color: ai.dotColor,
      })),
      {
        id: 'player',
        x: this.posX,
        z: this.posZ,
        isPlayer: true,
        color: PLAYER_DOT_COLOR,
      },
    ];

    return {
      phase: this.phase,
      countdownStep,
      lap: this.lap,
      totalLaps: TOTAL_LAPS,
      rank: playerStanding?.rank ?? 1,
      totalRacers: standings.length,
      elapsedMs: this.totalTimeMs,
      currentLapMs: this.currentLapMs,
      lapTimesMs: [...this.lapTimesMs],
      fastestLapMs,
      speedKmh: Math.round(Math.abs(this.speed) * 3.6),
      offRoad: this.offRoad,
      wrongWay: this.wrongWay,
      needsTrackRecovery: this.needsTrackRecovery,
      lapBanner: this.lapBanner,
      racerDots,
      standings,
    };
  }

  public dispose(): void {
    this.sound.dispose();
  }
}
