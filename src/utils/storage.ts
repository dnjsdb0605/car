const HIGH_SCORE_KEY = 'auto360_quiz_best_score_v1';

export function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    // Google Sites 또는 샌드박스 iframe 정책으로 localStorage가 차단되어도 안전하게 무시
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
