import {
  ArrowLeft,
  Eye,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import type { CarSpec } from '../data/carsData';
import { getModeLabel, type AnsweredRecord, type QuizMode } from '../utils/quizLogic';
import { BrandLogo } from './BrandLogo';

interface ResultOverlayProps {
  mode: QuizMode;
  records: AnsweredRecord[];
  totalScore: number;
  bestScore: number;
  isNewBest: boolean;
  maxCombo: number;
  inspectingCar: CarSpec | null;
  onInspectCar: (car: CarSpec | null) => void;
  onPlayAgain: () => void;
  onChangeMode: () => void;
}

export function ResultOverlay({
  mode,
  records,
  totalScore,
  bestScore,
  isNewBest,
  maxCombo,
  inspectingCar,
  onInspectCar,
  onPlayAgain,
  onChangeMode,
}: ResultOverlayProps) {
  const correctCount = records.filter((r) => r.isCorrect).length;
  const accuracy =
    records.length > 0 ? Math.round((correctCount / records.length) * 100) : 0;
  const missedRecords = records.filter((r) => !r.isCorrect);

  // 틀린 차량을 3D 쇼룸에서 단독 관찰 중인 경우
  if (inspectingCar) {
    return (
      <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
        <div className="pointer-events-auto flex items-center justify-between">
          <button
            type="button"
            onClick={() => onInspectCar(null)}
            className="hud-surface inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-semibold text-slate-100 hover:border-amber-400/50 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            결과 화면으로 돌아가기
          </button>
        </div>

        <div className="pointer-events-auto mx-auto w-full max-w-[700px] hud-surface rounded-2xl p-4 sm:p-5 border-t border-white/15">
          <div className="flex items-start gap-3.5">
            <BrandLogo
              carId={inspectingCar.id}
              brandName={inspectingCar.brand}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm sm:text-base">
                <span className="font-bold text-white">{inspectingCar.brand}</span>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold text-amber-400">
                  {inspectingCar.model}
                </span>
                <span className="text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs sm:text-sm text-slate-400">
                  {inspectingCar.country} / {inspectingCar.segment}
                </span>
              </div>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                {inspectingCar.fact}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#090d14]/80 p-4">
      <div className="hud-surface flex max-h-[90vh] w-full max-w-[700px] flex-col rounded-2xl p-5 sm:p-7 shadow-2xl border-t border-white/15">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{getModeLabel(mode)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{records.length}문제 완료</span>
              {isNewBest && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-400">최고 기록 경신</span>
                </>
              )}
            </div>
            <h2 className="font-display mt-1 text-2xl sm:text-3xl font-bold text-slate-50">
              퀴즈 결과 리포트
            </h2>
          </div>

          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
            <Trophy className="h-6 w-6" />
          </div>
        </div>

        {/* 4열 핵심 성과 지표 */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[#0a0f18] border border-white/8 p-3.5">
            <div className="text-xs text-slate-400">최종 점수</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-amber-400">
              {totalScore.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-[#0a0f18] border border-white/8 p-3.5">
            <div className="text-xs text-slate-400">정답률</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-slate-100">
              {accuracy}%
            </div>
            <div className="font-mono-num text-[11px] text-slate-400">
              {correctCount} / {records.length}
            </div>
          </div>
          <div className="rounded-xl bg-[#0a0f18] border border-white/8 p-3.5">
            <div className="text-xs text-slate-400">최대 콤보</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-slate-100">
              {maxCombo}
            </div>
          </div>
          <div className="rounded-xl bg-[#0a0f18] border border-white/8 p-3.5">
            <div className="text-xs text-slate-400">최고 점수</div>
            <div className="font-mono-num mt-1 text-xl font-bold text-emerald-400">
              {bestScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* 틀린 차량 요약 리스트 (브랜드 로고 포함) */}
        <div className="mt-5 flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200">
              틀린 차량 요약 ({missedRecords.length})
            </h3>
            {missedRecords.length > 0 && (
              <span className="text-xs text-slate-400">
                3D 보기로 차량과 엠블럼을 다시 확인할 수 있습니다
              </span>
            )}
          </div>

          <div className="mt-2.5 min-h-0 flex-1 overflow-y-auto pr-1">
            {missedRecords.length === 0 ? (
              <div className="rounded-xl bg-[#0a0f18] border border-emerald-500/20 p-5 text-center">
                <p className="text-sm font-semibold text-emerald-400">
                  완벽합니다! 출제된 모든 차량을 정확히 맞혔습니다.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  다른 모드나 더 많은 라운드 수에 도전해 보세요.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {missedRecords.map((rec) => (
                  <div
                    key={`${rec.question.car.id}_${rec.question.kind}`}
                    className="flex items-start justify-between gap-3 rounded-xl bg-[#0a0f18] border border-white/8 p-3.5"
                  >
                    <BrandLogo
                      carId={rec.question.car.id}
                      brandName={rec.question.car.brand}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                        <span className="font-semibold text-white">
                          {rec.question.car.brand}
                        </span>
                        <span className="text-slate-500" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-medium text-amber-300">
                          {rec.question.car.model}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {rec.question.car.country} · {rec.question.car.segment} · 내 선택:{' '}
                        <span className="text-rose-400">{rec.selectedOption}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                        {rec.question.car.fact}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onInspectCar(rec.question.car)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-medium text-slate-200 hover:border-amber-400/50 hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      3D 보기
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-white/10 pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onChangeMode}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 text-sm font-semibold text-slate-100 hover:bg-white/10 transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="h-4 w-4" />
            모드 변경
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 text-sm font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            다시 하기
          </button>
        </div>
      </div>
    </div>
  );
}
