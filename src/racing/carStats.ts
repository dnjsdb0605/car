export type StatLevel = 1 | 2 | 3 | 4 | 5;

export interface CarPerformanceStats {
  topSpeed: StatLevel; // 1..5 (최고 속도)
  acceleration: StatLevel; // 1..5 (가속)
  handling: StatLevel; // 1..5 (핸들링)
}

export interface CarPhysicsProfile {
  maxRoadSpeed: number; // m/s
  accelRate: number; // m/s^2
  yawMultiplier: number;
  maxSteerAngle: number; // rad
  highSpeedSteerDrop: number; // 0..0.5
}

/**
 * 50종 전체 차량 성능 데이터 (실제 차종 특성 반영)
 * - 슈퍼카·하이퍼카: 높은 최고 속도와 가속
 * - 경차·핫해치·로드스터·런던 택시: 민첩한 핸들링
 * - 트럭·밴·대형 SUV: 묵직하지만 3바퀴 주행이 지루하지 않도록 균형 조정
 */
export const CAR_PERFORMANCE_STATS: Record<string, CarPerformanceStats> = {
  // 하이퍼카 & 플래그십 슈퍼카
  chiron: { topSpeed: 5, acceleration: 5, handling: 4 },
  mclaren720s: { topSpeed: 5, acceleration: 5, handling: 5 },
  aventador: { topSpeed: 5, acceleration: 5, handling: 4 },
  ferrarif40: { topSpeed: 5, acceleration: 5, handling: 4 },
  audir8: { topSpeed: 5, acceleration: 4, handling: 4 },
  countach: { topSpeed: 5, acceleration: 4, handling: 3 },
  corvettec8: { topSpeed: 4, acceleration: 5, handling: 4 },
  nissangtr: { topSpeed: 4, acceleration: 5, handling: 4 },
  porsche911: { topSpeed: 4, acceleration: 4, handling: 5 },

  // 스포츠 쿠페 · GT · 머슬카 · 핫해치 · 로드스터
  bmwm4: { topSpeed: 4, acceleration: 4, handling: 4 },
  bentleygt: { topSpeed: 4, acceleration: 4, handling: 3 },
  mustang: { topSpeed: 4, acceleration: 4, handling: 3 },
  challenger: { topSpeed: 4, acceleration: 4, handling: 2 },
  mb300sl: { topSpeed: 4, acceleration: 3, handling: 3 },
  astondb5: { topSpeed: 4, acceleration: 3, handling: 3 },
  civictyper: { topSpeed: 4, acceleration: 4, handling: 5 },
  golfgti: { topSpeed: 3, acceleration: 4, handling: 5 },
  mazdamx5: { topSpeed: 3, acceleration: 3, handling: 5 },
  minicooper: { topSpeed: 3, acceleration: 3, handling: 5 },
  renault5: { topSpeed: 3, acceleration: 3, handling: 5 },

  // 전기차 · 전동 퍼포먼스
  kiaev6: { topSpeed: 4, acceleration: 5, handling: 4 },
  ioniq6: { topSpeed: 4, acceleration: 4, handling: 4 },
  ioniq5: { topSpeed: 3, acceleration: 4, handling: 4 },
  rivianr1t: { topSpeed: 3, acceleration: 5, handling: 3 },
  cybertruck: { topSpeed: 3, acceleration: 4, handling: 2 },
  kiaev9: { topSpeed: 3, acceleration: 4, handling: 3 },
  idbuzz: { topSpeed: 2, acceleration: 3, handling: 4 },

  // 세단 · 하이브리드 · 플래그십 리무진
  genesisg90: { topSpeed: 4, acceleration: 4, handling: 3 },
  grandeur: { topSpeed: 3, acceleration: 3, handling: 3 },
  phantom: { topSpeed: 3, acceleration: 3, handling: 2 },
  prius: { topSpeed: 3, acceleration: 3, handling: 4 },

  // SUV · 오프로더 · 대형 픽업
  genesisgv80: { topSpeed: 3, acceleration: 3, handling: 3 },
  volvoxc90: { topSpeed: 3, acceleration: 3, handling: 3 },
  santafe: { topSpeed: 3, acceleration: 3, handling: 3 },
  gclass: { topSpeed: 3, acceleration: 3, handling: 2 },
  escalade: { topSpeed: 3, acceleration: 3, handling: 2 },
  defender: { topSpeed: 3, acceleration: 3, handling: 3 },
  fordf150: { topSpeed: 3, acceleration: 3, handling: 2 },
  landcruiser250: { topSpeed: 2, acceleration: 2, handling: 3 },
  wrangler: { topSpeed: 2, acceleration: 2, handling: 3 },

  // 미니밴 · 상용 트럭 · 경차 · 초소형 · 클래식
  carnival: { topSpeed: 2, acceleration: 2, handling: 3 },
  staria: { topSpeed: 2, acceleration: 2, handling: 3 },
  levctx: { topSpeed: 2, acceleration: 2, handling: 5 },
  casper: { topSpeed: 2, acceleration: 2, handling: 5 },
  fiat500: { topSpeed: 2, acceleration: 2, handling: 5 },
  beetle: { topSpeed: 2, acceleration: 2, handling: 4 },
  porter2: { topSpeed: 1, acceleration: 2, handling: 4 },
  kiaray: { topSpeed: 1, acceleration: 2, handling: 5 },
  smartfortwo: { topSpeed: 1, acceleration: 2, handling: 5 },
  citroen2cv: { topSpeed: 1, acceleration: 1, handling: 4 },
};

const DEFAULT_STATS: CarPerformanceStats = {
  topSpeed: 3,
  acceleration: 3,
  handling: 3,
};

export function getCarPerformanceStats(carId: string): CarPerformanceStats {
  return CAR_PERFORMANCE_STATS[carId] ?? DEFAULT_STATS;
}

/**
 * 1~5 성능 막대 값을 실제 트랙 주행 물리 값으로 변환합니다.
 * - 1칸 차량도 약 118 km/h까지 달려 3바퀴가 지루하지 않고,
 * - 5칸 슈퍼카는 약 166 km/h까지 치고 나가 체감 차이가 분명하도록 균형을 맞췄습니다.
 */
export function buildCarPhysicsProfile(
  stats: CarPerformanceStats,
): CarPhysicsProfile {
  const speedMap: Record<StatLevel, number> = {
    1: 32.8, // ~118 km/h
    2: 36.0, // ~130 km/h
    3: 39.4, // ~142 km/h
    4: 42.8, // ~154 km/h
    5: 46.2, // ~166 km/h
  };

  const accelMap: Record<StatLevel, number> = {
    1: 14.0,
    2: 16.2,
    3: 18.5,
    4: 21.0,
    5: 23.6,
  };

  const yawMap: Record<StatLevel, number> = {
    1: 2.55,
    2: 2.82,
    3: 3.12,
    4: 3.42,
    5: 3.74,
  };

  const steerLimitMap: Record<StatLevel, number> = {
    1: 0.48,
    2: 0.51,
    3: 0.55,
    4: 0.59,
    5: 0.63,
  };

  const steerDropMap: Record<StatLevel, number> = {
    1: 0.44,
    2: 0.41,
    3: 0.37,
    4: 0.32,
    5: 0.27,
  };

  return {
    maxRoadSpeed: speedMap[stats.topSpeed],
    accelRate: accelMap[stats.acceleration],
    yawMultiplier: yawMap[stats.handling],
    maxSteerAngle: steerLimitMap[stats.handling],
    highSpeedSteerDrop: steerDropMap[stats.handling],
  };
}
