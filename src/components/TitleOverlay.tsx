import { Flag, Play, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { CARS_DATA, type CarSpec } from '../data/carsData';
import type { QuizMode } from '../utils/quizLogic';
import { BrandLogo } from './BrandLogo';

interface TitleOverlayProps {
  showcaseCar: CarSpec;
  mode: QuizMode;
  onSelectMode: (mode: QuizMode) => void;
  roundCount: number;
  onSelectRoundCount: (count: number) => void;
  bestScore: number;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  onResetCamera: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onStartGame: () => void;
  onStartRace: () => void;
}

const MODES: { id: QuizMode; label: string }[] = [
  { id: 'brand', label: '제조사 맞추기' },
  { id: 'model', label: '차종 맞추기' },
  { id: 'mixed', label: '혼합 모드' },
];

const ROUND_OPTIONS: { count: number; label: string }[] = [
  { count: 5, label: '5문제' },
  { count: 10, label: '10문제' },
  { count: 20, label: '20문제' },
  { count: CARS_DATA.length, label: `전체(${CARS_DATA.length}문제)` },
];

export function TitleOverlay({
  showcaseCar,
  mode,
  onSelectMode,
  roundCount,
  onSelectRoundCount,
  bestScore,
  autoRotate,
  onToggleAutoRotate,
  onResetCamera,
  muted,
  onToggleMute,
  onStartGame,
  onStartRace,
}: TitleOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-6">
      {/* 상단 플래그십 전시장 헤더 */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3.5">
          <svg
            width="44"
            height="44"
            viewBox="0 0 44 44"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle
              cx="22"
              cy="22"
              r="20"
              stroke="#E2E8F0"
              strokeWidth="1.2"
              strokeOpacity="0.28"
            />
            <circle
              cx="22"
              cy="22"
              r="16.5"
              stroke="#F59E0B"
              strokeWidth="1.5"
              strokeOpacity="0.9"
            />
            <path
              d="M11.5 24.5C13.5 19.8 16.2 17.5 22 17.5C27.8 17.5 30.5 19.8 32.5 24.5"
              stroke="#F8FAFC"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <path
              d="M10 24.5H34V27.2C34 27.6 33.6 28 33.2 28H10.8C10.4 28 10 27.6 10 27.2V24.5Z"
              fill="#F59E0B"
              fillOpacity="0.2"
              stroke="#F8FAFC"
              strokeWidth="1.4"
            />
            <circle cx="15.5" cy="28" r="2.3" fill="#0C1017" stroke="#F59E0B" strokeWidth="1.5" />
            <circle cx="28.5" cy="28" r="2.3" fill="#0C1017" stroke="#F59E0B" strokeWidth="1.5" />
          </svg>
          <div>
            <div className="font-display text-[11px] font-semibold tracking-[0.26em] text-amber-400">
              AUTO 360° PAVILION
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-50 leading-tight [text-wrap:balance]">
              글로벌 3D 자동차 퀴즈
            </h1>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {bestScore > 0 && (
            <div className="hidden sm:flex items-center gap-2 px-3 py-2 text-xs text-slate-300">
              <span className="text-slate-400">최고 점수</span>
              <span className="font-mono-num font-semibold text-amber-400">
                {bestScore.toLocaleString()}
              </span>
            </div>
          )}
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
            className="hud-surface-subtle inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:text-white transition-colors shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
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

      {/* 중앙 3D 쇼룸 뷰포트 완전 개방 */}

      {/* 하단 쇼케이스 네임플레이트 + 통합 시작 콘솔 */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-[780px] flex-col gap-2.5">
        {/* 현재 전시 차량 미니 네임플레이트 */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <BrandLogo
              carId={showcaseCar.id}
              brandName={showcaseCar.brand}
              size="sm"
            />
            <div className="flex flex-wrap items-center gap-x-2 text-xs sm:text-sm">
              <span className="font-semibold text-slate-100">
                {showcaseCar.model}
              </span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="text-slate-400">
                {showcaseCar.brand} / {showcaseCar.country}
              </span>
            </div>
          </div>
          <span className="hidden sm:inline text-[11px] tracking-[0.14em] text-slate-400">
            전시장 프리뷰
          </span>
        </div>

        {/* 메인 컨트롤 콘솔 */}
        <div className="hud-surface rounded-2xl p-4 sm:p-5 shadow-2xl border-t border-white/15">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {/* 게임 모드 선택 */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-400">게임 모드</span>
                <div
                  role="radiogroup"
                  aria-label="게임 모드 선택"
                  className="inline-flex rounded-xl bg-[#090d14] p-1 border border-white/10"
                >
                  {MODES.map((item) => {
                    const active = mode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onSelectMode(item.id)}
                        className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-slate-100 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 라운드 수 선택 */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-400">라운드 수</span>
                <div
                  role="radiogroup"
                  aria-label="라운드 수 선택"
                  className="inline-flex rounded-xl bg-[#090d14] p-1 border border-white/10"
                >
                  {ROUND_OPTIONS.map((opt) => {
                    const active = roundCount === opt.count;
                    return (
                      <button
                        key={opt.count}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onSelectRoundCount(opt.count)}
                        className={`font-mono-num rounded-lg px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-slate-100 text-slate-950 font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="h-px bg-white/10" />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                <span>드래그·터치 360° 회전</span>
                <span aria-hidden="true">·</span>
                <span>스크롤 확대/축소</span>
                <span aria-hidden="true">·</span>
                <span>키보드 1–4 선택</span>
                {bestScore > 0 && (
                  <>
                    <span className="sm:hidden" aria-hidden="true">
                      ·
                    </span>
                    <span className="sm:hidden text-amber-400 font-mono-num">
                      최고 {bestScore.toLocaleString()}점
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onStartRace}
                  className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-[#112224] px-5 text-sm font-bold text-emerald-200 hover:border-emerald-300/70 hover:bg-[#163032] hover:text-white active:scale-[0.99] transition-all whitespace-nowrap shrink-0"
                >
                  <Flag className="h-4 w-4" />
                  트랙 달리기
                </button>
                <button
                  type="button"
                  onClick={onStartGame}
                  className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 text-sm font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4 fill-current" />
                  게임 시작
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
