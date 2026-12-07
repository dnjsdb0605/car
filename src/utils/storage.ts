const HIGH_SCORE_KEY = 'auto360_quiz_best_score_v1';
const UNLOCKED_CARS_KEY = 'auto360_unlocked_cars_v1';
const NEW_CARS_KEY = 'auto360_new_cars_v1';

/**
 * 처음 게임을 시작할 때 기본으로 열려 있는 3대
 * - 현대 아이오닉 5, 기아 레이, 폭스바겐 비틀
 */
export const STARTER_UNLOCKED_CAR_IDS = ['ioniq5', 'kiaray', 'beetle'] as const;

function readStringArray(key: string): string[] | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return null;
  }
}

function writeStringArray(key: string, values: readonly string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Google Sites 또는 샌드박스 iframe 정책으로 localStorage가 차단되어도 안전하게 무시
  }
}

export function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): number {
  const current = loadBestScore();
  const next = Math.max(current, Math.floor(score));
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(next));
  } catch {
    // 저장 불가 환경에서도 게임 진행에 영향 없도록 무시
  }
  return next;
}

export function loadUnlockedCarIds(validIds?: readonly string[]): string[] {
  const validSet = validIds ? new Set(validIds) : null;
  const stored = readStringArray(UNLOCKED_CARS_KEY) ?? [];
  const merged = new Set<string>(STARTER_UNLOCKED_CAR_IDS);

  for (const id of stored) {
    if (!validSet || validSet.has(id)) {
      merged.add(id);
    }
  }
  return Array.from(merged);
}

export function loadNewCarIds(unlockedIds?: readonly string[]): string[] {
  const stored = readStringArray(NEW_CARS_KEY) ?? [];
  const starterSet = new Set<string>(STARTER_UNLOCKED_CAR_IDS);
  const unlockedSet = unlockedIds ? new Set(unlockedIds) : null;

  const result: string[] = [];
  const seen = new Set<string>();
  for (const id of stored) {
    if (seen.has(id) || starterSet.has(id)) continue;
    if (unlockedSet && !unlockedSet.has(id)) continue;
    seen.add(id);
    result.push(id);
  }
  return result;
}

export function unlockCarById(
  carId: string,
  currentUnlocked: readonly string[],
  currentNew: readonly string[],
): { unlockedIds: string[]; newIds: string[]; wasNewlyUnlocked: boolean } {
  if (currentUnlocked.includes(carId)) {
    return {
      unlockedIds: [...currentUnlocked],
      newIds: [...currentNew],
      wasNewlyUnlocked: false,
    };
  }

  const nextUnlocked = [...currentUnlocked, carId];
  const nextNew = currentNew.includes(carId)
    ? [...currentNew]
    : [...currentNew, carId];

  writeStringArray(UNLOCKED_CARS_KEY, nextUnlocked);
  writeStringArray(NEW_CARS_KEY, nextNew);

  return {
    unlockedIds: nextUnlocked,
    newIds: nextNew,
    wasNewlyUnlocked: true,
  };
}

export function markCarAsSeen(
  carId: string,
  currentNew: readonly string[],
): string[] {
  if (!currentNew.includes(carId)) return [...currentNew];
  const nextNew = currentNew.filter((id) => id !== carId);
  writeStringArray(NEW_CARS_KEY, nextNew);
  return nextNew;
}

export function unlockAllCars(allCarIds: readonly string[]): {
  unlockedIds: string[];
  newIds: string[];
} {
  const uniqueIds = Array.from(new Set(allCarIds));
  writeStringArray(UNLOCKED_CARS_KEY, uniqueIds);
  writeStringArray(NEW_CARS_KEY, []);
  return {
    unlockedIds: uniqueIds,
    newIds: [],
  };
}

export function resetAllRecords(): {
  unlockedIds: string[];
  newIds: string[];
  bestScore: number;
} {
  const starter = [...STARTER_UNLOCKED_CAR_IDS];
  writeStringArray(UNLOCKED_CARS_KEY, starter);
  writeStringArray(NEW_CARS_KEY, []);
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, '0');
  } catch {
    // 무시
  }
  return {
    unlockedIds: starter,
    newIds: [],
    bestScore: 0,
  };
}
