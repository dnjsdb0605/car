import { CARS_DATA, type CarSpec } from '../data/carsData';

export type QuizMode = 'brand' | 'model' | 'mixed';
export type QuestionKind = 'brand' | 'model';

export interface QuizQuestion {
  car: CarSpec;
  kind: QuestionKind;
  options: string[];
  correctAnswer: string;
}

export interface AnsweredRecord {
  question: QuizQuestion;
  selectedOption: string;
  isCorrect: boolean;
  hintsUsed: number;
  pointsEarned: number;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function generateQuizQuestions(
  mode: QuizMode,
  roundCount: number,
  dataset: CarSpec[] = CARS_DATA,
): QuizQuestion[] {
  const clampedCount = Math.max(1, Math.min(roundCount, dataset.length));
  const selectedCars = shuffleArray(dataset).slice(0, clampedCount);

  return selectedCars.map((car, index) => {
    const kind: QuestionKind =
      mode === 'mixed' ? (index % 2 === 0 ? 'brand' : 'model') : mode;

    const correctAnswer = kind === 'brand' ? car.brand : car.model;

    // 4지 선다 오답 풀 구성 (중복 없이 고유 항목 추출)
    const distractorPool = Array.from(
      new Set(
        dataset
          .filter((item) => item.id !== car.id)
          .map((item) => (kind === 'brand' ? item.brand : item.model))
          .filter((label) => label !== correctAnswer),
      ),
    );

    const distractors = shuffleArray(distractorPool).slice(0, 3);
    const options = shuffleArray([correctAnswer, ...distractors]);

    return {
      car,
      kind,
      options,
      correctAnswer,
    };
  });
}

export function calculateRoundPoints(
  isCorrect: boolean,
  nextCombo: number,
  hintsUsed: number,
): number {
  if (!isCorrect) return 0;
  const base = 100;
  const comboBonus = Math.min(Math.max(0, nextCombo - 1) * 20, 120);
  const hintPenalty = hintsUsed * 15;
  return Math.max(50, base + comboBonus - hintPenalty);
}

export function getModeLabel(mode: QuizMode): string {
  switch (mode) {
    case 'brand':
      return '제조사 맞추기';
    case 'model':
      return '차종 맞추기';
    case 'mixed':
      return '혼합 모드';
  }
}
