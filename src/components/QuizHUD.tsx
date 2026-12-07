import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Home,
  Lightbulb,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  getModeLabel,
  type AnsweredRecord,
  type QuizMode,
  type QuizQuestion,
} from '../utils/quizLogic';
import { BrandLogo } from './BrandLogo';

interface QuizHUDProps {
  mode: QuizMode;
  question: QuizQuestion;
  currentIndex: number;
  totalQuestions: number;
  score: number;
  combo: number;
  hintLevel: number;
  answeredRecord: AnsweredRecord | null;
  hideBrandEmblem: boolean;
  autoRotate: boolean;
  muted: boolean;
  dockCollapsed: boolean;
  onToggleAutoRotate: () => void;
  onResetCamera: () => void;
  onToggleMute: () => void;
  onToggleDock: () => void;
  onRevealHint: () => void;
  onSelectAnswer: (option: string) => void;
  onNextQuestion: () => void;
  onReturnHome: () => void;
}

export function QuizHUD({
  mode,
  question,
  currentIndex,
  totalQuestions,
  score,
  combo,
  hintLevel,
  answeredRecord,
  hideBrandEmblem,
  autoRotate,
  muted,
  dockCollapsed,
  onToggleAutoRotate,
  onResetCamera,
  onToggleMute,
  onToggleDock,
  onRevealHint,
  onSelectAnswer,
  onNextQuestion,
  onReturnHome,
}: QuizHUDProps) {
  const progressPct =
    ((currentIndex + (answeredRecord ? 1 : 0)) / totalQuestions) * 100;
  const isLastQuestion = currentIndex + 1 >= totalQuestions;
  const promptText =
    question.kind === 'brand'
      ? '이 차량의 제조사는 어디일까요?'
      : '이 차량의 차종은 무엇일까요?';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* 최상단 진행률 헤어라인 */}
      <div className="h-[3px] w-full bg-white/5">
        <div
          className="h-full bg-amber-500 transition-transform duration-300 ease-out origin-left"
          style={{ transform: `scaleX(${Math.max(0.02, progressPct / 100)})` }}
        />
      </div>

      {/* 상단 전시장 미니멀 페리미터 바 */}
      <div className="flex items-center justify-between gap-3 px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onReturnHome}
            title="시작 화면으로"
            aria-label="시작 화면으로"
            className="hud-surface-subtle inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:text-white transition-colors shrink-0"
          >
            <Home className="h-4 w-4" />
          </button>

          <div className="hud-surface-subtle flex h-10 items-center gap-2.5 rounded-lg px-3.5 text-xs sm:text-sm">
            <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
              {getModeLabel(mode)}
            </span>
            <span className="hidden sm:inline text-slate-600" aria-hidden="true">
              /
            </span>
            <span className="font-mono-num font-semibold text-slate-100 whitespace-nowrap">
              {currentIndex + 1} / {totalQuestions}
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hud-surface-subtle flex h-10 items-center gap-3 rounded-lg px-3.5 text-xs sm:text-sm">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-slate-400">점수</span>
              <span className="font-mono-num font-bold text-slate-50">
                {score.toLocaleString()}
              </span>
            </div>
            {combo >= 2 && (
              <>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono-num font-bold text-amber-400 whitespace-nowrap">
                  {combo} 콤보
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleAutoRotate}
            title={autoRotate ? '자동 회전 끄기' : '자동 회전 켜기'}
            aria-label={autoRotate ? '자동 회전 끄기' : '자동 회전 켜기'}
            className={`hud-surface-subtle inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              autoRotate
                ? 'text-amber-300 border-amber-500/40'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">자동 회전</span>
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            title="시점 초기화"
            aria-label="시점 초기화"
            className="hud-surface-subtle inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">시점 초기화</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? '소리 켜기' : '음소거'}
            aria-label={muted ? '소리 켜기' : '음소거'}
            className="hud-surface-subtle inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:text-white transition-colors shrink-0"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* 중앙 3D 뷰포트 완전 개방 */}
      <div className="flex-1" />

      {/* 하단 통합 쇼룸 컨트롤 독 */}
      <div className="pointer-events-none flex flex-col items-center px-3 pb-3 sm:px-5 sm:pb-5">
        {hintLevel > 0 && !answeredRecord && !dockCollapsed && (
          <div className="pointer-events-auto mb-2 w-full max-w-[840px]">
            <div className="hud-surface-subtle rounded-xl px-4 py-2.5 text-xs sm:text-sm text-slate-200 flex flex-col gap-1">
              <div className="flex items-start gap-2">
                <span className="font-mono-num text-amber-400 font-semibold shrink-0">
                  힌트 1
                </span>
                <span className="text-slate-300">
                  {question.car.country} · {question.car.segment} — {question.car.hints[0]}
                </span>
              </div>
              {hintLevel >= 2 && (
                <div className="flex items-start gap-2 pt-1 border-t border-white/8">
                  <span className="font-mono-num text-amber-400 font-semibold shrink-0">
                    힌트 2
                  </span>
                  <span className="text-slate-200">{question.car.hints[1]}</span>
                </div>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto hud-surface-subtle mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md px-3.5 py-1 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              퀴즈 패널 열기
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              뷰어만 보기
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full max-w-[840px] hud-surface rounded-2xl p-4 sm:p-5 shadow-2xl border-t border-white/15">
            {!answeredRecord ? (
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                    <h2 className="font-display text-base sm:text-lg font-semibold text-slate-50 truncate">
                      {promptText}
                    </h2>
                    {hideBrandEmblem && (
                      <span className="text-xs text-slate-400 whitespace-nowrap">
                        엠블럼 가림 · 정답 후 공개
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={onRevealHint}
                    disabled={hintLevel >= 2}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      hintLevel >= 2
                        ? 'border-white/5 bg-white/5 text-slate-500 cursor-not-allowed'
                        : 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                    }`}
                  >
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>
                      {hintLevel === 0
                        ? '힌트 보기 (1단계)'
                        : hintLevel === 1
                          ? '추가 힌트 (2단계)'
                          : '힌트 완료 (2/2)'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {question.options.map((option, idx) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => onSelectAnswer(option)}
                      className="group flex min-h-[48px] items-center gap-3 rounded-xl border border-white/10 bg-[#151c28] px-4 py-2.5 text-left transition-all duration-150 hover:border-amber-400/60 hover:bg-[#1c2536] active:scale-[0.99]"
                    >
                      <span className="font-mono-num flex h-6 w-6 items-center justify-center rounded-md bg-white/8 text-xs font-semibold text-slate-300 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-sm font-medium text-slate-100 truncate">
                        {option}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* 즉시 피드백 카드: 실제 제조사 인라인 SVG 로고 + 핵심 조사 정보 */
              <div className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {answeredRecord.isCorrect ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="h-6 w-6 text-rose-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span
                          className={`font-display text-base sm:text-lg font-bold ${
                            answeredRecord.isCorrect
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {answeredRecord.isCorrect
                            ? '정답입니다!'
                            : '아쉽습니다, 오답입니다'}
                        </span>
                        {answeredRecord.isCorrect ? (
                          <span className="font-mono-num text-xs sm:text-sm font-semibold text-amber-400">
                            +{answeredRecord.pointsEarned}점
                          </span>
                        ) : (
                          <span className="text-xs sm:text-sm text-slate-300">
                            정답:{' '}
                            <strong className="text-white">
                              {question.correctAnswer}
                            </strong>
                          </span>
                        )}
                        {(mode === 'brand' || mode === 'mixed') && (
                          <span className="text-xs text-slate-400">
                            · 차체 엠블럼 공개됨
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onNextQuestion}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all whitespace-nowrap shrink-0"
                  >
                    <span>{isLastQuestion ? '최종 결과 보기' : '다음 문제'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="h-px bg-white/10" />

                <div className="flex items-start gap-3.5">
                  <BrandLogo
                    carId={question.car.id}
                    brandName={question.car.brand}
                    size="lg"
                  />
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                      <span className="font-semibold text-white">
                        {question.car.brand}
                      </span>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-semibold text-amber-300">
                        {question.car.model}
                      </span>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs sm:text-sm text-slate-400">
                        {question.car.country} / {question.car.segment}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                      {question.car.fact}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
