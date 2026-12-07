import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { soundFX } from './audio/soundEffects';
import {
  CarShowroomViewport,
  type StageMood,
} from './components/CarShowroomViewport';
import { QuizHUD } from './components/QuizHUD';
import { ResultOverlay } from './components/ResultOverlay';
import { TitleOverlay } from './components/TitleOverlay';
import { CARS_DATA, type CarSpec } from './data/carsData';
import {
  calculateRoundPoints,
  generateQuizQuestions,
  type AnsweredRecord,
  type QuizMode,
  type QuizQuestion,
} from './utils/quizLogic';
import {
  loadBestScore,
  loadNewCarIds,
  loadUnlockedCarIds,
  markCarAsSeen,
  resetAllRecords,
  saveBestScore,
  unlockAllCars,
  unlockCarById,
} from './utils/storage';

// 레이싱·차고 모드는 '트랙 달리기' 버튼을 누를 때만 동적으로 불러옵니다.
const RacingApp = lazy(() => import('./racing/RacingApp'));

const ALL_CAR_IDS = CARS_DATA.map((c) => c.id);

type GamePhase = 'title' | 'playing' | 'result' | 'racing';

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [mode, setMode] = useState<QuizMode>('mixed');
  const [roundCount, setRoundCount] = useState<number>(10);

  // 쇼룸 제어 상태
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  // 타이틀 쇼케이스 순환 차량 인덱스 (포르쉐 911부터 시작해 전시장 첫인상 극대화)
  const [showcaseIndex, setShowcaseIndex] = useState<number>(1);

  // 퀴즈 플레이 상태
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [hintLevel, setHintLevel] = useState<number>(0);
  const [answeredRecord, setAnsweredRecord] = useState<AnsweredRecord | null>(
    null,
  );
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [maxCombo, setMaxCombo] = useState<number>(0);

  // 차량 해금 컬렉션 & 이번 판 새로 얻은 차
  const [unlockedCarIds, setUnlockedCarIds] = useState<string[]>(() =>
    loadUnlockedCarIds(ALL_CAR_IDS),
  );
  const [newCarIds, setNewCarIds] = useState<string[]>(() =>
    loadNewCarIds(loadUnlockedCarIds(ALL_CAR_IDS)),
  );
  const [newlyUnlockedInSession, setNewlyUnlockedInSession] = useState<
    CarSpec[]
  >([]);

  // 최고 기록 & 결과 화면 3D 재관찰 상태
  const [bestScore, setBestScore] = useState<number>(() => loadBestScore());
  const [isNewBest, setIsNewBest] = useState<boolean>(false);
  const [inspectingCar, setInspectingCar] = useState<CarSpec | null>(null);

  // 시작 화면에서 7초마다 대표 차량 자동 순환 쇼케이스
  useEffect(() => {
    if (phase !== 'title') return;
    const timer = window.setInterval(() => {
      setShowcaseIndex((prev) => (prev + 1) % CARS_DATA.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [phase]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      if (!next) soundFX.playClick();
      return next;
    });
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    soundFX.playClick();
    setAutoRotate((prev) => !prev);
  }, []);

  const handleResetCamera = useCallback(() => {
    soundFX.playClick();
    setResetSignal((prev) => prev + 1);
  }, []);

  const startNewGame = useCallback(
    (selectedMode: QuizMode, count: number) => {
      soundFX.playClick();
      const generated = generateQuizQuestions(selectedMode, count, CARS_DATA);
      setQuestions(generated);
      setCurrentIndex(0);
      setHintLevel(0);
      setAnsweredRecord(null);
      setRecords([]);
      setNewlyUnlockedInSession([]);
      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setIsNewBest(false);
      setInspectingCar(null);
      setDockCollapsed(false);
      setPhase('playing');
      setResetSignal((prev) => prev + 1);
    },
    [],
  );

  const handleStartFromTitle = useCallback(() => {
    startNewGame(mode, roundCount);
  }, [mode, roundCount, startNewGame]);

  const handleStartRace = useCallback(() => {
    soundFX.playClick();
    setInspectingCar(null);
    setPhase('racing');
  }, []);

  const handleGoToQuizFromGarage = useCallback(() => {
    startNewGame(mode, roundCount);
  }, [mode, roundCount, startNewGame]);

  const handleMarkCarSeen = useCallback((carId: string) => {
    setNewCarIds((prev) => markCarAsSeen(carId, prev));
  }, []);

  const handleUnlockAllCars = useCallback(() => {
    soundFX.playClick();
    const res = unlockAllCars(ALL_CAR_IDS);
    setUnlockedCarIds(res.unlockedIds);
    setNewCarIds(res.newIds);
  }, []);

  const handleResetProgress = useCallback(() => {
    soundFX.playClick();
    const res = resetAllRecords();
    setUnlockedCarIds(res.unlockedIds);
    setNewCarIds(res.newIds);
    setBestScore(res.bestScore);
    setNewlyUnlockedInSession([]);
  }, []);

  const handleRevealHint = useCallback(() => {
    if (answeredRecord) return;
    setHintLevel((prev) => {
      if (prev >= 2) return prev;
      soundFX.playHint();
      return prev + 1;
    });
  }, [answeredRecord]);

  const handleSelectAnswer = useCallback(
    (option: string) => {
      if (answeredRecord) return;
      const currentQuestion = questions[currentIndex];
      if (!currentQuestion) return;

      const isCorrect = option === currentQuestion.correctAnswer;
      const nextCombo = isCorrect ? combo + 1 : 0;
      const pointsEarned = calculateRoundPoints(isCorrect, nextCombo, hintLevel);

      const record: AnsweredRecord = {
        question: currentQuestion,
        selectedOption: option,
        isCorrect,
        hintsUsed: hintLevel,
        pointsEarned,
      };

      setAnsweredRecord(record);
      setRecords((prev) => [...prev, record]);
      setScore((prev) => prev + pointsEarned);
      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));

      if (isCorrect) {
        soundFX.playCorrect(nextCombo);
        const unlocked = unlockCarById(
          currentQuestion.car.id,
          unlockedCarIds,
          newCarIds,
        );
        if (unlocked.wasNewlyUnlocked) {
          setUnlockedCarIds(unlocked.unlockedIds);
          setNewCarIds(unlocked.newIds);
          setNewlyUnlockedInSession((prev) =>
            prev.some((c) => c.id === currentQuestion.car.id)
              ? prev
              : [...prev, currentQuestion.car],
          );
        }
      } else {
        soundFX.playWrong();
      }
    },
    [
      answeredRecord,
      combo,
      currentIndex,
      hintLevel,
      newCarIds,
      questions,
      unlockedCarIds,
    ],
  );

  const handleNextQuestion = useCallback(() => {
    if (!answeredRecord) return;

    if (currentIndex + 1 >= questions.length) {
      const previousBest = bestScore;
      const updatedBest = saveBestScore(score);
      const brokeRecord = score > previousBest && score > 0;
      setBestScore(updatedBest);
      setIsNewBest(brokeRecord);
      setPhase('result');
      soundFX.playFinish(brokeRecord);
      return;
    }

    soundFX.playClick();
    setCurrentIndex((prev) => prev + 1);
    setHintLevel(0);
    setAnsweredRecord(null);
    setDockCollapsed(false);
    setResetSignal((prev) => prev + 1);
  }, [answeredRecord, bestScore, currentIndex, questions.length, score]);

  const handleReturnHome = useCallback(() => {
    soundFX.playClick();
    setInspectingCar(null);
    setPhase('title');
    setResetSignal((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (phase === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartFromTitle();
        }
        return;
      }

      if (phase === 'playing') {
        const currentQuestion = questions[currentIndex];
        if (!currentQuestion) return;

        if (!answeredRecord) {
          if (['1', '2', '3', '4'].includes(e.key)) {
            const idx = Number(e.key) - 1;
            const opt = currentQuestion.options[idx];
            if (opt) {
              e.preventDefault();
              handleSelectAnswer(opt);
            }
            return;
          }
          if (e.key === 'h' || e.key === 'H') {
            e.preventDefault();
            handleRevealHint();
            return;
          }
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNextQuestion();
          return;
        }

        if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleResetCamera();
        } else if (e.key === 'v' || e.key === 'V') {
          e.preventDefault();
          setDockCollapsed((prev) => !prev);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    answeredRecord,
    currentIndex,
    handleNextQuestion,
    handleResetCamera,
    handleRevealHint,
    handleSelectAnswer,
    handleStartFromTitle,
    phase,
    questions,
  ]);

  const activeCar: CarSpec =
    phase === 'title'
      ? CARS_DATA[showcaseIndex]
      : phase === 'result' && inspectingCar
        ? inspectingCar
        : questions[currentIndex]?.car ?? CARS_DATA[0];

  const stageMood: StageMood =
    phase === 'title'
      ? 'title'
      : phase === 'playing' && answeredRecord
        ? answeredRecord.isCorrect
          ? 'correct'
          : 'wrong'
        : 'neutral';

  // '제조사 맞추기'와 '혼합 모드'에서는 정답 선택 전까지 앞뒤 엠블럼을 무광 원판으로 가림
  const hideBrandEmblem =
    phase === 'playing' &&
    (mode === 'brand' || mode === 'mixed') &&
    !answeredRecord;

  if (phase === 'racing') {
    return (
      <main className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#0c1017] select-none">
        <Suspense
          fallback={
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#0c1017] text-slate-100">
              <p className="text-sm font-semibold">내 차고를 불러오는 중...</p>
            </div>
          }
        >
          <RacingApp
            unlockedCarIds={unlockedCarIds}
            newCarIds={newCarIds}
            onMarkCarSeen={handleMarkCarSeen}
            onUnlockAll={handleUnlockAllCars}
            onResetProgress={handleResetProgress}
            onGoToQuiz={handleGoToQuizFromGarage}
            muted={muted}
            onToggleMute={handleToggleMute}
            onReturnHome={handleReturnHome}
          />
        </Suspense>
      </main>
    );
  }

  return (
    <main className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#0c1017] select-none">
      <CarShowroomViewport
        car={activeCar}
        autoRotate={autoRotate}
        resetSignal={resetSignal}
        stageMood={stageMood}
        cameraPreset={phase === 'title' ? 'title' : 'quiz'}
        hideBrandEmblem={hideBrandEmblem}
      />

      {phase === 'title' && (
        <TitleOverlay
          showcaseCar={activeCar}
          mode={mode}
          onSelectMode={(next) => {
            soundFX.playClick();
            setMode(next);
          }}
          roundCount={roundCount}
          onSelectRoundCount={(next) => {
            soundFX.playClick();
            setRoundCount(next);
          }}
          bestScore={bestScore}
          autoRotate={autoRotate}
          onToggleAutoRotate={handleToggleAutoRotate}
          onResetCamera={handleResetCamera}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStartGame={handleStartFromTitle}
          onStartRace={handleStartRace}
        />
      )}

      {phase === 'playing' && questions[currentIndex] && (
        <QuizHUD
          mode={mode}
          question={questions[currentIndex]}
          currentIndex={currentIndex}
          totalQuestions={questions.length}
          score={score}
          combo={combo}
          hintLevel={hintLevel}
          answeredRecord={answeredRecord}
          hideBrandEmblem={hideBrandEmblem}
          autoRotate={autoRotate}
          muted={muted}
          dockCollapsed={dockCollapsed}
          onToggleAutoRotate={handleToggleAutoRotate}
          onResetCamera={handleResetCamera}
          onToggleMute={handleToggleMute}
          onToggleDock={() => {
            soundFX.playClick();
            setDockCollapsed((prev) => !prev);
          }}
          onRevealHint={handleRevealHint}
          onSelectAnswer={handleSelectAnswer}
          onNextQuestion={handleNextQuestion}
          onReturnHome={handleReturnHome}
        />
      )}

      {phase === 'result' && (
        <ResultOverlay
          mode={mode}
          records={records}
          totalScore={score}
          bestScore={bestScore}
          isNewBest={isNewBest}
          maxCombo={maxCombo}
          newlyUnlockedCars={newlyUnlockedInSession}
          unlockedCount={unlockedCarIds.length}
          totalCarCount={CARS_DATA.length}
          inspectingCar={inspectingCar}
          onInspectCar={(car) => {
            soundFX.playClick();
            setInspectingCar(car);
            if (car) setResetSignal((prev) => prev + 1);
          }}
          onPlayAgain={() => startNewGame(mode, roundCount)}
          onGoToGarage={handleStartRace}
          onChangeMode={handleReturnHome}
        />
      )}
    </main>
  );
}
