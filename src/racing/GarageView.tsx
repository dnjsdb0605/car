import {
  ArrowLeft,
  Check,
  Flag,
  HelpCircle,
  Lock,
  RotateCcw,
  Unlock,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BrandLogo } from '../components/BrandLogo';
import { CARS_DATA, type CarSpec } from '../data/carsData';
import { getCarPerformanceStats, type StatLevel } from './carStats';
import { GaragePreviewCanvas } from './GaragePreviewCanvas';

type RegionFilter = 'all' | 'korea' | 'global';
type ConfirmDialogType = 'unlockAll' | 'reset' | null;

interface GarageViewProps {
  selectedCar: CarSpec;
  unlockedCarIds: string[];
  newCarIds: string[];
  onSelectCar: (car: CarSpec) => void;
  onStartTrackWithCar: (car: CarSpec) => void;
  onUnlockAll: () => void;
  onResetProgress: () => void;
  onGoToQuiz: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onReturnHome: () => void;
}

const STAT_ROWS: {
  key: 'topSpeed' | 'acceleration' | 'handling';
  label: string;
  barClass: string;
}[] = [
  { key: 'topSpeed', label: '최고 속도', barClass: 'bg-amber-400' },
  { key: 'acceleration', label: '가속', barClass: 'bg-emerald-400' },
  { key: 'handling', label: '핸들링', barClass: 'bg-sky-400' },
];

function StatBar5({
  label,
  value,
  barClass,
}: {
  label: string;
  value: StatLevel;
  barClass: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 shrink-0 text-xs font-semibold text-slate-300">
        {label}
      </span>
      <div
        className="flex flex-1 items-center gap-1.5"
        role="meter"
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={value}
      >
        {[1, 2, 3, 4, 5].map((step) => {
          const filled = step <= value;
          return (
            <div
              key={step}
              className={`h-2.5 flex-1 rounded-sm transition-colors ${
                filled ? barClass : 'bg-white/10'
              }`}
            />
          );
        })}
      </div>
      <span className="font-mono-num w-8 shrink-0 text-right text-xs font-bold text-slate-200">
        {value}/5
      </span>
    </div>
  );
}

export function GarageView({
  selectedCar,
  unlockedCarIds,
  newCarIds,
  onSelectCar,
  onStartTrackWithCar,
  onUnlockAll,
  onResetProgress,
  onGoToQuiz,
  muted,
  onToggleMute,
  onReturnHome,
}: GarageViewProps) {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [ownedOnly, setOwnedOnly] = useState<boolean>(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogType>(null);

  const unlockedSet = useMemo(() => new Set(unlockedCarIds), [unlockedCarIds]);
  const newSet = useMemo(() => new Set(newCarIds), [newCarIds]);

  const unlockedCount = unlockedSet.size;
  const totalCount = CARS_DATA.length;
  const progressPct =
    totalCount > 0 ? Math.round((unlockedCount / totalCount) * 100) : 0;

  const isSelectedUnlocked = unlockedSet.has(selectedCar.id);

  const counts = useMemo(() => {
    const korea = CARS_DATA.filter((c) => c.country === '대한민국').length;
    return {
      all: CARS_DATA.length,
      korea,
      global: CARS_DATA.length - korea,
    };
  }, []);

  const filteredCars = useMemo(() => {
    return CARS_DATA.filter((c) => {
      if (regionFilter === 'korea' && c.country !== '대한민국') return false;
      if (regionFilter === 'global' && c.country === '대한민국') return false;
      if (ownedOnly && !unlockedSet.has(c.id)) return false;
      return true;
    });
  }, [regionFilter, ownedOnly, unlockedSet]);

  useEffect(() => {
    if (!confirmDialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmDialog(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmDialog]);

  const stats = getCarPerformanceStats(selectedCar.id);

  const tabs: { id: RegionFilter; label: string; count: number }[] = [
    { id: 'all', label: '전체', count: counts.all },
    { id: 'korea', label: '한국', count: counts.korea },
    { id: 'global', label: '해외', count: counts.global },
  ];

  const handleConfirmAction = () => {
    if (confirmDialog === 'unlockAll') {
      onUnlockAll();
    } else if (confirmDialog === 'reset') {
      onResetProgress();
      setOwnedOnly(false);
    }
    setConfirmDialog(null);
  };

  return (
    <div className="fixed inset-0 flex h-screen w-screen flex-col overflow-hidden bg-[#0c1017] text-slate-100 select-none">
      {/* 상단 내 차고 헤더 + 모은 차 진행 막대 */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0d121b] px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#141c29] px-3 text-xs sm:text-sm font-semibold text-slate-200 hover:bg-[#1c2638] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            처음으로
          </button>
          <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
            내 차고
          </h1>
        </div>

        {/* 모은 차 X/50 진행 막대 */}
        <div className="order-3 flex w-full items-center gap-3 sm:order-2 sm:w-auto sm:min-w-[240px] sm:max-w-[340px] sm:flex-1">
          <span className="font-mono-num text-xs sm:text-sm font-bold text-slate-100 whitespace-nowrap shrink-0">
            모은 차{' '}
            <span className="text-amber-400">{unlockedCount}</span>/{totalCount}
          </span>
          <div
            className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label="모은 차 진행률"
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-valuenow={unlockedCount}
          >
            <div
              className="h-full rounded-full bg-amber-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-mono-num text-[11px] font-semibold text-slate-400 whitespace-nowrap shrink-0">
            {progressPct}%
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? '소리 켜기' : '음소거'}
          aria-label={muted ? '소리 켜기' : '음소거'}
          className="order-2 sm:order-3 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-[#141c29] text-slate-300 hover:bg-[#1c2638] hover:text-white transition-colors shrink-0"
        >
          {muted ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>
      </header>

      {/* 본문: 데스크톱(좌 목록 · 우 3D/성능), 모바일(상 3D/성능 · 하 목록) */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* 오른쪽(모바일은 위): 선택 차량 3D 회전 프리뷰 + 정보/잠금 안내 + CTA */}
        <section className="order-1 lg:order-2 flex shrink-0 flex-col border-b border-white/10 bg-[#101622] lg:min-h-0 lg:flex-1 lg:border-b-0 lg:border-l">
          {/* 3D 턴테이블 프리뷰 (잠긴 차량은 검은 실루엣) */}
          <div className="relative h-52 sm:h-64 lg:min-h-0 lg:flex-1">
            <GaragePreviewCanvas
              car={selectedCar}
              locked={!isSelectedUnlocked}
            />
            {!isSelectedUnlocked && (
              <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0c1017]/90 px-2.5 py-1 text-xs font-semibold text-slate-300">
                <Lock className="h-3.5 w-3.5 text-slate-400" />
                잠긴 차량 실루엣
              </div>
            )}
            <div className="pointer-events-none absolute right-3 bottom-2.5 text-[11px] text-slate-400">
              드래그해 360° 회전
            </div>
          </div>

          {/* 선택 차량 정보 + 5칸 성능 막대 또는 잠금 해제 안내 */}
          <div className="shrink-0 border-t border-white/10 bg-[#0d121c] p-4 sm:p-5">
            {isSelectedUnlocked ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <BrandLogo
                    carId={selectedCar.id}
                    brandName={selectedCar.brand}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display truncate text-lg sm:text-xl font-bold text-white">
                      {selectedCar.model}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                      <span>{selectedCar.brand}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedCar.country}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedCar.segment}</span>
                    </div>
                  </div>
                </div>

                {/* 성능 막대 3개 (각 5칸) */}
                <div className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-[#090d14] px-4 py-3">
                  {STAT_ROWS.map((row) => (
                    <StatBar5
                      key={row.key}
                      label={row.label}
                      value={stats[row.key]}
                      barClass={row.barClass}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onStartTrackWithCar(selectedCar)}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 text-sm sm:text-base font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all whitespace-nowrap"
                >
                  <Flag className="h-4 w-4" />
                  이 차로 달리기
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#141b28] text-slate-400">
                    <Lock className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display truncate text-lg sm:text-xl font-bold text-slate-300">
                      ???
                    </h2>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{selectedCar.country}</span>
                      <span aria-hidden="true">·</span>
                      <span>잠긴 차량</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#090d14] px-4 py-4 text-sm text-slate-300">
                  <HelpCircle className="h-5 w-5 shrink-0 text-amber-400" />
                  <span>퀴즈에서 이 차를 맞히면 열려요</span>
                </div>

                <button
                  type="button"
                  onClick={onGoToQuiz}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 text-sm sm:text-base font-bold text-slate-950 hover:bg-amber-400 active:scale-[0.99] transition-all whitespace-nowrap"
                >
                  퀴즈 풀러 가기
                </button>
              </div>
            )}
          </div>
        </section>

        {/* 왼쪽(모바일은 아래): 전체 · 한국 · 해외 탭 + 모은 차만 필터 + 50종 카드 목록 + 하단 교사용 버튼 */}
        <section className="order-2 lg:order-1 flex min-h-0 flex-1 flex-col bg-[#0c1017] lg:w-[46%] lg:max-w-[580px] lg:flex-none">
          {/* 필터 바 */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="차량 지역 필터"
                className="inline-flex rounded-xl border border-white/10 bg-[#090d14] p-1"
              >
                {tabs.map((tab) => {
                  const active = regionFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setRegionFilter(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-100 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tab.label}{' '}
                      <span className="font-mono-num opacity-75">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-pressed={ownedOnly}
                onClick={() => setOwnedOnly((prev) => !prev)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  ownedOnly
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : 'border-white/12 bg-[#090d14] text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {ownedOnly && <Check className="h-3.5 w-3.5" />}
                모은 차만
              </button>
            </div>

            <span className="font-mono-num text-xs text-slate-400 whitespace-nowrap">
              {filteredCars.length}대
            </span>
          </div>

          {/* 50종 차량 카드 그리드 */}
          <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4">
            {filteredCars.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#101622] px-4 py-10 text-center">
                <p className="text-sm font-semibold text-slate-300">
                  이 조건에 맞는 모은 차가 아직 없어요
                </p>
                <p className="text-xs text-slate-400">
                  퀴즈를 맞히면 새 차가 차고에 추가됩니다
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {filteredCars.map((car) => {
                  const isSelected = car.id === selectedCar.id;
                  const isUnlocked = unlockedSet.has(car.id);
                  const isNew = isUnlocked && newSet.has(car.id);

                  if (!isUnlocked) {
                    return (
                      <button
                        key={car.id}
                        type="button"
                        onClick={() => onSelectCar(car)}
                        aria-pressed={isSelected}
                        className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                          isSelected
                            ? 'border-slate-400 bg-[#151c29]'
                            : 'border-white/8 bg-[#0b0f16] hover:border-white/20 hover:bg-[#101622]'
                        }`}
                      >
                        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/8 bg-[#070a10] text-slate-500">
                          <Lock className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-slate-400">
                              ???
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-600">
                            <span className="shrink-0">{car.country}</span>
                            <span aria-hidden="true">·</span>
                            <span>잠김</span>
                          </div>
                        </div>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={car.id}
                      type="button"
                      onClick={() => onSelectCar(car)}
                      aria-pressed={isSelected}
                      className={`relative flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                        isSelected
                          ? 'border-amber-400 bg-[#1a2335]'
                          : 'border-white/10 bg-[#121824] hover:border-white/25 hover:bg-[#161e2d]'
                      }`}
                    >
                      <BrandLogo
                        carId={car.id}
                        brandName={car.brand}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`truncate text-sm font-semibold ${
                              isSelected ? 'text-amber-300' : 'text-slate-100'
                            }`}
                          >
                            {car.model}
                          </span>
                          {isNew && (
                            <span className="shrink-0 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-slate-950">
                              NEW
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
                          <span className="truncate">
                            {car.brand.split(' (')[0]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">{car.country}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 하단 작은 글씨 버튼 2개: 수업용 전체 열기 / 기록 초기화 */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0a0e15] px-4 py-2.5 sm:px-5">
            <button
              type="button"
              onClick={() => setConfirmDialog('unlockAll')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-amber-300 transition-colors whitespace-nowrap"
            >
              <Unlock className="h-3.5 w-3.5" />
              수업용 전체 열기
            </button>
            <button
              type="button"
              onClick={() => setConfirmDialog('reset')}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-400 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              기록 초기화
            </button>
          </div>
        </section>
      </div>

      {/* 수업용 전체 열기 / 기록 초기화 확인 창 */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/82 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="garage-confirm-title"
        >
          <div className="w-full max-w-[400px] rounded-2xl border border-white/15 bg-[#111826] p-5 shadow-2xl">
            <h2
              id="garage-confirm-title"
              className="font-display text-lg font-bold text-white"
            >
              {confirmDialog === 'unlockAll'
                ? '수업용으로 50대 모두 열까요?'
                : '모은 차와 기록을 초기화할까요?'}
            </h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              {confirmDialog === 'unlockAll'
                ? '모든 차량 50대를 바로 트랙에서 달릴 수 있게 엽니다. 나중에 아래 기록 초기화로 다시 잠글 수 있어요.'
                : '현대 아이오닉 5, 기아 레이, 폭스바겐 비틀 3대만 남고 나머지 차량과 최고 점수가 처음 상태로 돌아갑니다.'}
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 text-sm font-semibold text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className={`inline-flex h-10 items-center justify-center rounded-xl px-4 text-sm font-bold transition-colors whitespace-nowrap ${
                  confirmDialog === 'unlockAll'
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'bg-rose-500 text-white hover:bg-rose-400'
                }`}
              >
                {confirmDialog === 'unlockAll' ? '50대 모두 열기' : '초기화'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
