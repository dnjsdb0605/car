import { useCallback, useState } from 'react';
import { soundFX } from '../audio/soundEffects';
import { CARS_DATA, type CarSpec } from '../data/carsData';
import { GarageView } from './GarageView';
import TrackRaceMode from './TrackRaceMode';

interface RacingAppProps {
  unlockedCarIds: string[];
  newCarIds: string[];
  onMarkCarSeen: (carId: string) => void;
  onUnlockAll: () => void;
  onResetProgress: () => void;
  onGoToQuiz: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onReturnHome: () => void;
}

/**
 * 레이싱 모드 진입점 ('트랙 달리기' 클릭 시에만 지연 로딩)
 * - 기본으로 '내 차고' 화면을 열고, 해금된 차량 선택 후 트랙 주행으로 전환합니다.
 * - 차고와 트랙을 번갈아 마운트해 WebGL 컨텍스트가 항상 1개만 유지되도록 합니다.
 */
export default function RacingApp({
  unlockedCarIds,
  newCarIds,
  onMarkCarSeen,
  onUnlockAll,
  onResetProgress,
  onGoToQuiz,
  muted,
  onToggleMute,
  onReturnHome,
}: RacingAppProps) {
  const [subView, setSubView] = useState<'garage' | 'track'>('garage');
  const [selectedCar, setSelectedCar] = useState<CarSpec>(
    () => CARS_DATA.find((c) => c.id === 'ioniq5') ?? CARS_DATA[0],
  );

  const handleSelectCar = useCallback(
    (car: CarSpec) => {
      soundFX.playClick();
      setSelectedCar(car);
      if (newCarIds.includes(car.id)) {
        onMarkCarSeen(car.id);
      }
    },
    [newCarIds, onMarkCarSeen],
  );

  const handleStartTrack = useCallback(
    (car: CarSpec) => {
      if (!unlockedCarIds.includes(car.id)) return;
      soundFX.playClick();
      setSelectedCar(car);
      setSubView('track');
    },
    [unlockedCarIds],
  );

  const handleChooseAnotherCar = useCallback(() => {
    soundFX.playClick();
    setSubView('garage');
  }, []);

  const handleResetAndSelectStarter = useCallback(() => {
    onResetProgress();
    const starter = CARS_DATA.find((c) => c.id === 'ioniq5') ?? CARS_DATA[0];
    setSelectedCar(starter);
  }, [onResetProgress]);

  if (subView === 'garage') {
    return (
      <GarageView
        selectedCar={selectedCar}
        unlockedCarIds={unlockedCarIds}
        newCarIds={newCarIds}
        onSelectCar={handleSelectCar}
        onStartTrackWithCar={handleStartTrack}
        onUnlockAll={onUnlockAll}
        onResetProgress={handleResetAndSelectStarter}
        onGoToQuiz={onGoToQuiz}
        muted={muted}
        onToggleMute={onToggleMute}
        onReturnHome={onReturnHome}
      />
    );
  }

  return (
    <TrackRaceMode
      car={selectedCar}
      muted={muted}
      onToggleMute={onToggleMute}
      onChooseAnotherCar={handleChooseAnotherCar}
      onReturnHome={onReturnHome}
    />
  );
}
