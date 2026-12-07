import {
  CarFront,
  ChevronLeft,
  ChevronRight,
  Flag,
  Home,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BrandLogo } from '../components/BrandLogo';
import { CARS_DATA, type CarSpec } from '../data/carsData';
import { disposeObject3D } from '../three/carMaterials';
import { buildProceduralCar } from '../three/proceduralCars';
import {
  AI_DOT_COLORS,
  pickRandomAiCars,
  type AiRacerSetup,
} from './aiRacers';
import { buildCarPhysicsProfile, getCarPerformanceStats } from './carStats';
import {
  ArcadeRaceEngine,
  extractCarWheelRig,
  formatRaceTime,
  TOTAL_LAPS,
  type RaceControlInput,
  type RaceHudSnapshot,
} from './raceEngine';
import {
  buildDaytimeTrackCircuit,
  type TrackSample,
} from './trackCircuit';

interface TrackRaceModeProps {
  car: CarSpec;
  muted: boolean;
  onToggleMute: () => void;
  onChooseAnotherCar: () => void;
  onReturnHome: () => void;
}

interface WebGL2Probe {
  supported: boolean;
  isSoftwareGl: boolean;
}

interface MinimapData {
  pathD: string;
  startLine: { x1: number; y1: number; x2: number; y2: number };
  project: (x: number, z: number) => { mx: number; my: number };
}

function probeWebGL2(): WebGL2Probe {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

/**
 * 차량 하단 부드러운 접지 그림자 텍스처 (4대 모두 가볍게 접지감 표현)
 */
function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 256);
    const grad = ctx.createRadialGradient(64, 128, 12, 64, 128, 62);
    grad.addColorStop(0, 'rgba(8, 12, 18, 0.58)');
    grad.addColorStop(0.65, 'rgba(8, 12, 18, 0.28)');
    grad.addColorStop(1, 'rgba(8, 12, 18, 0)');
    ctx.save();
    ctx.scale(1, 2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 컴퓨터 차 3대는 실시간 그림자 패스에서 제외하고 접지 그림자 평면만 사용해
 * 학교 컴퓨터·전자칠판에서도 부드럽게 60fps에 가깝게 유지합니다.
 */
function optimizeAiCarForTrack(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    }
  });
}

/**
 * 트랙 중심선 샘플을 오른쪽 미니맵 SVG 좌표계(120x132)로 투영합니다.
 */
function buildMinimapData(samples: TrackSample[]): MinimapData {
  const W = 120;
  const H = 132;
  const PAD = 14;

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const s of samples) {
    if (s.pos.x < minX) minX = s.pos.x;
    if (s.pos.x > maxX) maxX = s.pos.x;
    if (s.pos.z < minZ) minZ = s.pos.z;
    if (s.pos.z > maxZ) maxZ = s.pos.z;
  }

  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const scale = Math.min((W - PAD * 2) / spanX, (H - PAD * 2) / spanZ);
  const offsetX = (W - spanX * scale) * 0.5;
  const offsetY = (H - spanZ * scale) * 0.5;

  // 위쪽이 +Z(출발선 전진 방향)가 되도록 Z축 반전 매핑해 직관적인 시점 유지
  const project = (x: number, z: number) => ({
    mx: offsetX + (maxX - x) * scale,
    my: offsetY + (maxZ - z) * scale,
  });

  const parts: string[] = [];
  for (let i = 0; i < samples.length; i += 2) {
    const p = project(samples[i].pos.x, samples[i].pos.z);
    parts.push(
      `${i === 0 ? 'M' : 'L'}${p.mx.toFixed(1)},${p.my.toFixed(1)}`,
    );
  }
  parts.push('Z');

  const s0 = samples[0];
  const pLeft = project(
    s0.pos.x - s0.right.x * 7.5,
    s0.pos.z - s0.right.z * 7.5,
  );
  const pRight = project(
    s0.pos.x + s0.right.x * 7.5,
    s0.pos.z + s0.right.z * 7.5,
  );

  return {
    pathD: parts.join(' '),
    startLine: {
      x1: pLeft.mx,
      y1: pLeft.my,
      x2: pRight.mx,
      y2: pRight.my,
    },
    project,
  };
}

// 1등 우승 축하용 경량 CSS 색종이 (GPU transform/opacity 전용)
const CONFETTI_PIECES = Array.from({ length: 28 }, (_, i) => {
  const colors = ['#fbbf24', '#38bdf8', '#34d399', '#fb7185', '#c084fc', '#fde047'];
  return {
    id: i,
    left: `${(i * 3.7 + (i % 3) * 1.4) % 98}%`,
    color: colors[i % colors.length],
    delay: `${((i * 0.17) % 2.1).toFixed(2)}s`,
    duration: `${(2.3 + (i % 5) * 0.35).toFixed(2)}s`,
    dx: `${(i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 14)}px`,
    width: i % 3 === 0 ? 10 : 7,
    height: i % 2 === 0 ? 14 : 9,
  };
});

const INITIAL_HUD: RaceHudSnapshot = {
  phase: 'countdown',
  countdownStep: 3,
  lap: 1,
  totalLaps: TOTAL_LAPS,
  rank: 4,
  totalRacers: 4,
  elapsedMs: 0,
  currentLapMs: 0,
  lapTimesMs: [],
  fastestLapMs: null,
  speedKmh: 0,
  offRoad: false,
  wrongWay: false,
  needsTrackRecovery: false,
  lapBanner: null,
  racerDots: [],
  standings: [],
};

const _carShadowPos = new THREE.Vector3();

export default function TrackRaceMode({
  car,
  muted,
  onToggleMute,
  onChooseAnotherCar,
  onReturnHome,
}: TrackRaceModeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArcadeRaceEngine | null>(null);
  const mutedRef = useRef<boolean>(muted);

  const keyInputRef = useRef<RaceControlInput>({
    left: false,
    right: false,
    accelerate: false,
    brake: false,
  });
  const touchInputRef = useRef<RaceControlInput>({
    left: false,
    right: false,
    accelerate: false,
    brake: false,
  });
  // 멀티터치 + 손가락 미끄러짐 유지용 포인터 ID -> 조작 키 맵
  const activePointersRef = useRef<Map<number, keyof RaceControlInput>>(
    new Map(),
  );

  const [hud, setHud] = useState<RaceHudSnapshot>(INITIAL_HUD);
  const [minimap, setMinimap] = useState<MinimapData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [webglStatus, setWebglStatus] = useState<'ok' | 'no_webgl2' | 'lost'>(
    'ok',
  );
  const [pressedTouch, setPressedTouch] = useState<RaceControlInput>({
    left: false,
    right: false,
    accelerate: false,
    brake: false,
  });

  useEffect(() => {
    mutedRef.current = muted;
    engineRef.current?.sound.setMuted(muted);
  }, [muted]);

  const syncTouchInputsFromPointers = useCallback(() => {
    const next: RaceControlInput = {
      left: false,
      right: false,
      accelerate: false,
      brake: false,
    };
    activePointersRef.current.forEach((ctrl) => {
      next[ctrl] = true;
    });
    const prev = touchInputRef.current;
    if (
      prev.left === next.left &&
      prev.right === next.right &&
      prev.accelerate === next.accelerate &&
      prev.brake === next.brake
    ) {
      return;
    }
    touchInputRef.current = next;
    setPressedTouch(next);
  }, []);

  const clearAllTouchPointers = useCallback(() => {
    if (activePointersRef.current.size === 0) return;
    activePointersRef.current.clear();
    syncTouchInputsFromPointers();
  }, [syncTouchInputsFromPointers]);

  const releasePointerId = useCallback(
    (pointerId: number) => {
      if (!activePointersRef.current.has(pointerId)) return;
      activePointersRef.current.delete(pointerId);
      syncTouchInputsFromPointers();
    },
    [syncTouchInputsFromPointers],
  );

  const handleRestartRace = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    clearAllTouchPointers();
    engine.reset();
    setHud(engine.getSnapshot());
  }, [clearAllTouchPointers]);

  const handleRecoverToTrack = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.recoverToTrack();
    setHud(engine.getSnapshot());
  }, []);

  // 방향키 / WASD 키보드 입력 + 전역 pointerup/pointercancel로 미끄러진 터치·마우스 안전 해제
  useEffect(() => {
    const mapKey = (code: string): keyof RaceControlInput | null => {
      switch (code) {
        case 'ArrowLeft':
        case 'KeyA':
          return 'left';
        case 'ArrowRight':
        case 'KeyD':
          return 'right';
        case 'ArrowUp':
        case 'KeyW':
          return 'accelerate';
        case 'ArrowDown':
        case 'KeyS':
          return 'brake';
        default:
          return null;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const mapped = mapKey(e.code);
      if (mapped) {
        e.preventDefault();
        keyInputRef.current[mapped] = true;
      } else if (e.code === 'KeyR' && engineRef.current) {
        e.preventDefault();
        handleRecoverToTrack();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = mapKey(e.code);
      if (mapped) {
        keyInputRef.current[mapped] = false;
      }
    };

    const onGlobalPointerRelease = (e: PointerEvent) => {
      releasePointerId(e.pointerId);
    };

    const clearInputs = () => {
      keyInputRef.current = {
        left: false,
        right: false,
        accelerate: false,
        brake: false,
      };
      clearAllTouchPointers();
    };

    const onVisibilityChange = () => {
      if (document.hidden) clearInputs();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onGlobalPointerRelease);
    window.addEventListener('pointercancel', onGlobalPointerRelease);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onGlobalPointerRelease);
      window.removeEventListener('pointercancel', onGlobalPointerRelease);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [clearAllTouchPointers, handleRecoverToTrack, releasePointerId]);

  // 완주 화면 진입 시 눌려 있던 터치 상태 정리
  useEffect(() => {
    if (hud.phase === 'finished') {
      clearAllTouchPointers();
    }
  }, [hud.phase, clearAllTouchPointers]);

  // 3D 낮 서킷 + 내 차 1대 + 컴퓨터 차 3대 WebGL2 씬 초기화
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probe = probeWebGL2();
    if (!probe.supported) {
      setWebglStatus('no_webgl2');
      setLoading(false);
      return;
    }

    const isSoftwareGl = probe.isSoftwareGl;
    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    // 컴퓨터 차 3대 포함 총 4대가 학교 PC·전자칠판에서도 부드럽게 돌아가도록 픽셀 비율 최대 1.25로 경량화
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25),
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglStatus('lost');
    };
    const onContextRestored = () => {
      setWebglStatus('ok');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored,
    );

    // 밝은 낮 하늘과 지평선 안개
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#9cd1f5');
    scene.fog = new THREE.Fog('#bfe0fa', 105, 290);

    const camera = new THREE.PerspectiveCamera(47, width / height, 0.25, 340);

    // 차량 금속/도장 반사용 절차적 환경맵
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // 낮 자연광 (학교 PC 부담을 줄인 512px 경량 태양 그림자 + 내 차 위주)
    const hemiLight = new THREE.HemisphereLight('#d6eeff', '#4b7a44', 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff8eb', 2.25);
    sunLight.position.set(45, 72, 32);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(512, 512);
      sunLight.shadow.camera.near = 15;
      sunLight.shadow.camera.far = 140;
      const d = 14;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0008;
      sunLight.shadow.normalBias = 0.03;
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
    const track = buildDaytimeTrackCircuit(maxAniso);
    scene.add(track.group);
    setMinimap(buildMinimapData(track.samples));

    // 4대 차량이 공유하는 접지 그림자 지오메트리·재질 (드로우 자원 절약)
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.55, 5.15);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    });

    const createCarRigContainer = () => {
      const carContainer = new THREE.Group();
      const carBodyTiltGroup = new THREE.Group();
      carContainer.add(carBodyTiltGroup);
      const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
      shadowPlane.position.y = 0.02;
      carContainer.add(shadowPlane);
      scene.add(carContainer);
      return { carContainer, carBodyTiltGroup, shadowPlane };
    };

    const playerRig = createCarRigContainer();

    // 50종 중 내 차와 겹치지 않는 컴퓨터 차 3대 무작위 선택
    const aiCars = pickRandomAiCars(CARS_DATA, car.id, 3);
    const aiRigs = aiCars.map(() => createCarRigContainer());

    let disposed = false;
    let frameId = 0;
    const builtCarModels: THREE.Group[] = [];
    let engine: ArcadeRaceEngine | null = null;
    let lastTime = performance.now();
    let lastHudPush = 0;
    let lastPhase = INITIAL_HUD.phase;
    let lastCountdown = INITIAL_HUD.countdownStep;
    let lastLap = INITIAL_HUD.lap;
    let lastRank = INITIAL_HUD.rank;
    let lastBanner: string | null = null;
    let lastWrongWay = false;
    let lastNeedsRecovery = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (engine) {
        const combinedInput: RaceControlInput = {
          left: keyInputRef.current.left || touchInputRef.current.left,
          right: keyInputRef.current.right || touchInputRef.current.right,
          accelerate:
            keyInputRef.current.accelerate || touchInputRef.current.accelerate,
          brake: keyInputRef.current.brake || touchInputRef.current.brake,
        };

        const snapshot = engine.step(dt, combinedInput, camera);

        if (!isSoftwareGl) {
          engine.getCarWorldPosition(_carShadowPos);
          sunLight.target.position.copy(_carShadowPos);
          sunLight.position.set(
            _carShadowPos.x + 26,
            _carShadowPos.y + 44,
            _carShadowPos.z + 20,
          );
          sunLight.target.updateMatrixWorld();
        }

        const stateChanged =
          snapshot.phase !== lastPhase ||
          snapshot.countdownStep !== lastCountdown ||
          snapshot.lap !== lastLap ||
          snapshot.rank !== lastRank ||
          snapshot.lapBanner !== lastBanner ||
          snapshot.wrongWay !== lastWrongWay ||
          snapshot.needsTrackRecovery !== lastNeedsRecovery;

        if (stateChanged || now - lastHudPush >= 65) {
          lastHudPush = now;
          lastPhase = snapshot.phase;
          lastCountdown = snapshot.countdownStep;
          lastLap = snapshot.lap;
          lastRank = snapshot.rank;
          lastBanner = snapshot.lapBanner;
          lastWrongWay = snapshot.wrongWay;
          lastNeedsRecovery = snapshot.needsTrackRecovery;
          setHud(snapshot);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 1);
      const h = Math.max(Math.floor(entry.contentRect.height), 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // 내 차 + 컴퓨터 차 3대 병렬 생성
    setLoading(true);
    Promise.all([
      buildProceduralCar(car, maxAniso),
      ...aiCars.map((aiCar) => buildProceduralCar(aiCar, maxAniso)),
    ])
      .then(([playerBuilt, ...aiBuiltList]) => {
        if (disposed) {
          disposeObject3D(playerBuilt);
          for (const m of aiBuiltList) disposeObject3D(m);
          return;
        }

        builtCarModels.push(playerBuilt, ...aiBuiltList);
        playerRig.carBodyTiltGroup.add(playerBuilt);

        const measureBox = new THREE.Box3();
        const measureSize = new THREE.Vector3();

        measureBox.setFromObject(playerBuilt).getSize(measureSize);
        const playerDimensions = {
          width: Math.max(1.2, measureSize.x),
          height: Math.max(1.0, measureSize.y),
          length: Math.max(2.5, measureSize.z),
        };
        playerRig.shadowPlane.scale.set(
          Math.max(0.6, (playerDimensions.width * 1.32) / 2.55),
          1,
          Math.max(0.55, (playerDimensions.length * 1.14) / 5.15),
        );

        const aiSetups: AiRacerSetup[] = aiCars.map((aiCar, idx) => {
          const model = aiBuiltList[idx];
          optimizeAiCarForTrack(model);
          const rig = aiRigs[idx];
          rig.carBodyTiltGroup.add(model);

          measureBox.setFromObject(model).getSize(measureSize);
          const dims = {
            width: Math.max(1.2, measureSize.x),
            height: Math.max(1.0, measureSize.y),
            length: Math.max(2.5, measureSize.z),
          };
          rig.shadowPlane.scale.set(
            Math.max(0.6, (dims.width * 1.32) / 2.55),
            1,
            Math.max(0.55, (dims.length * 1.14) / 5.15),
          );

          return {
            car: aiCar,
            carContainer: rig.carContainer,
            carBodyTiltGroup: rig.carBodyTiltGroup,
            wheelRig: extractCarWheelRig(model),
            dimensions: dims,
            gridSlotIndex: idx,
            skillTier: idx as 0 | 1 | 2,
            dotColor: AI_DOT_COLORS[idx % AI_DOT_COLORS.length],
          };
        });

        const physicsProfile = buildCarPhysicsProfile(
          getCarPerformanceStats(car.id),
        );
        const playerWheelRig = extractCarWheelRig(playerBuilt);
        engine = new ArcadeRaceEngine(
          track,
          car,
          playerRig.carContainer,
          playerRig.carBodyTiltGroup,
          playerWheelRig,
          physicsProfile,
          playerDimensions,
          aiSetups,
        );
        engine.sound.setMuted(mutedRef.current);
        engineRef.current = engine;

        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }

        setHud(engine.getSnapshot());
        setLoading(false);
        lastTime = performance.now();
        tick();
      })
      .catch(() => {
        if (!disposed) setLoading(false);
      });

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );

      engine?.dispose();
      engineRef.current = null;
      for (const m of builtCarModels) {
        disposeObject3D(m);
      }
      track.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();

      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [car]);

  /**
   * 멀티터치 + 손가락 미끄러짐 유지 + 전자칠판 마우스/펜 동시 지원 버튼 바인딩
   * - 버튼 위에서 눌린 pointerId를 Map에 등록하고, 손가락이 버튼 밖으로 미끄러져도
   *   실제로 손을 뗄 때(pointerup/pointercancel)까지 계속 눌린 상태를 유지합니다.
   */
  const bindTouchButton = (control: keyof RaceControlInput) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // 일부 구형 브라우저에서는 무시 (전역 pointerup 리스너가 안전하게 해제)
      }
      activePointersRef.current.set(e.pointerId, control);
      syncTouchInputsFromPointers();
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      releasePointerId(e.pointerId);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      releasePointerId(e.pointerId);
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onDragStart: (e: React.DragEvent) => e.preventDefault(),
  });

  const isFirstPlace = hud.phase === 'finished' && hud.rank === 1;

  return (
    <div
      className="race-no-select touch-none fixed inset-0 h-screen w-screen overflow-hidden bg-[#9cd1f5]"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      {/* 3D 캔버스 전용 마운트 컨테이너 */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* WebGL2 미지원 / 컨텍스트 손실 폴백 */}
      {webglStatus !== 'ok' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[#0c1017]/95 p-6 text-center text-slate-100">
          <p className="text-lg font-bold">
            {webglStatus === 'no_webgl2'
              ? '이 브라우저에서는 3D 트랙 렌더링(WebGL2)을 사용할 수 없습니다.'
              : '3D 그래픽 연결이 잠시 중단되었습니다.'}
          </p>
          <button
            type="button"
            onClick={onReturnHome}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950"
          >
            <Home className="h-4 w-4" />
            처음으로
          </button>
        </div>
      )}

      {/* 로딩 오버레이 */}
      {loading && webglStatus === 'ok' && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#0f172a]/90 text-slate-100">
          <Flag className="h-8 w-8 text-amber-400" />
          <p className="text-sm font-semibold">
            트랙과 {car.model} · 라이벌 3대를 준비하고 있어요...
          </p>
        </div>
      )}

      {/* 상단 레이싱 HUD 바 (순위 · 바퀴 · 시간 · 속도 km/h) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-1.5 p-2.5 lg:gap-3 lg:p-5">
        {/* 좌측: 차량 이름 + 순위 X/4 · 바퀴 X/3 (한 줄 고정) */}
        <div className="pointer-events-auto flex shrink-0 items-center rounded-xl border border-white/15 bg-[#0c1017]/88 px-2.5 py-1.5 lg:px-3.5 lg:py-2.5 text-slate-100 shadow-lg max-w-[180px] sm:max-w-[205px] lg:max-w-[310px]">
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[10px] lg:text-[11px] font-medium text-slate-400">
              {car.model}
            </span>
            <div className="mt-0.5 flex items-baseline gap-1.5 lg:gap-2.5 whitespace-nowrap">
              <div className="font-mono-num whitespace-nowrap text-sm lg:text-xl font-bold leading-tight text-white">
                순위{' '}
                <span className="text-emerald-400">{hud.rank}</span>/
                {hud.totalRacers}
              </div>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <div className="font-mono-num whitespace-nowrap text-sm lg:text-xl font-bold leading-tight text-white">
                바퀴 <span className="text-amber-400">{hud.lap}</span>/
                {hud.totalLaps}
              </div>
            </div>
          </div>
        </div>

        {/* 중앙: 주행 시간 & 도로 이탈 / 역주행 복귀 버튼 */}
        <div className="pointer-events-none flex min-w-0 flex-col items-center gap-1.5 lg:gap-2">
          <div className="rounded-xl border border-white/15 bg-[#0c1017]/88 px-2.5 py-1.5 lg:px-4 lg:py-2 text-center text-slate-100 shadow-lg">
            <div className="text-[10px] font-medium text-slate-400">시간</div>
            <div className="font-mono-num whitespace-nowrap text-base sm:text-lg lg:text-2xl font-bold tracking-tight text-white leading-tight">
              {formatRaceTime(hud.elapsedMs)}
            </div>
          </div>
          {hud.phase === 'racing' && hud.wrongWay && (
            <div className="rounded-lg bg-rose-600/95 px-3 py-1 text-xs font-bold text-white shadow whitespace-nowrap">
              반대 방향 주행 중
            </div>
          )}
          {hud.phase === 'racing' && !hud.wrongWay && hud.offRoad && (
            <div className="rounded-lg bg-amber-600/95 px-2.5 py-1 text-xs font-bold text-white shadow whitespace-nowrap">
              도로 밖 · 감속 중 (최고 40km/h)
            </div>
          )}
          {hud.phase === 'racing' && hud.needsTrackRecovery && (
            <button
              type="button"
              onClick={handleRecoverToTrack}
              className="pointer-events-auto inline-flex h-10 lg:h-11 items-center gap-2 rounded-xl border border-amber-300/70 bg-amber-500 px-3.5 lg:px-4 text-xs sm:text-sm font-bold text-slate-950 shadow-xl hover:bg-amber-400 active:scale-95 transition-transform whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              트랙으로 돌아가기 (R)
            </button>
          )}
        </div>

        {/* 우측: 속도(km/h) + 소리 + 차고 + 처음으로 (1024px 미만에서는 아이콘 전용으로 잘림 방지) */}
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 lg:gap-2">
          <div className="rounded-xl border border-white/15 bg-[#0c1017]/88 px-2.5 py-1.5 lg:px-3.5 lg:py-2 text-right text-slate-100 shadow-lg min-w-[74px] sm:min-w-[82px] lg:min-w-[110px]">
            <div className="text-[10px] font-medium text-slate-400">속도</div>
            <div className="font-mono-num whitespace-nowrap text-sm sm:text-base lg:text-xl font-bold leading-tight text-sky-300">
              {hud.speedKmh}
              <span className="ml-0.5 lg:ml-1 text-[10px] lg:text-xs font-medium text-slate-300">
                km/h
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? '소리 켜기' : '음소거'}
            aria-label={muted ? '소리 켜기' : '음소거'}
            className="inline-flex h-10 w-10 lg:h-11 lg:w-11 items-center justify-center rounded-xl border border-white/15 bg-[#0c1017]/88 text-slate-200 hover:bg-[#161e2e] hover:text-white transition-colors shrink-0"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onChooseAnotherCar}
            title="내 차고"
            aria-label="내 차고"
            className="inline-flex h-10 w-10 lg:h-11 lg:w-auto items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0c1017]/88 lg:px-3 text-xs lg:text-sm font-semibold text-slate-100 hover:bg-[#161e2e] transition-colors whitespace-nowrap shrink-0"
          >
            <CarFront className="h-4 w-4" />
            <span className="hidden lg:inline">차고</span>
          </button>

          <button
            type="button"
            onClick={onReturnHome}
            title="처음으로"
            aria-label="처음으로"
            className="inline-flex h-10 w-10 lg:h-11 lg:w-auto items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#0c1017]/88 lg:px-3.5 text-xs lg:text-sm font-semibold text-slate-100 hover:bg-[#161e2e] transition-colors whitespace-nowrap shrink-0"
          >
            <Home className="h-4 w-4" />
            <span className="hidden lg:inline">처음으로</span>
          </button>
        </div>
      </div>

      {/* 오른쪽 작은 트랙 지도 (미니맵: 상단 버튼과 겹치지 않는 위치에 고정) */}
      {minimap && !loading && hud.phase !== 'finished' && (
        <div
          aria-label="트랙 미니맵"
          className="pointer-events-none fixed right-2.5 top-[74px] z-20 rounded-xl border border-white/15 bg-[#0c1017]/82 p-1.5 shadow-lg lg:right-5 lg:top-[88px] lg:p-2"
        >
          <svg
            viewBox="0 0 120 132"
            className="h-[108px] w-[98px] lg:h-[144px] lg:w-[132px]"
          >
            {/* 도로 외곽선 */}
            <path
              d={minimap.pathD}
              fill="none"
              stroke="#1e293b"
              strokeWidth="12"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* 도로 노면 */}
            <path
              d={minimap.pathD}
              fill="none"
              stroke="#64748b"
              strokeWidth="7.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {/* 출발선 표시 */}
            <line
              x1={minimap.startLine.x1}
              y1={minimap.startLine.y1}
              x2={minimap.startLine.x2}
              y2={minimap.startLine.y2}
              stroke="#f8fafc"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* 차량 점 (AI 3대 먼저, 내 차 점 맨 위) */}
            {hud.racerDots.map((dot) => {
              const p = minimap.project(dot.x, dot.z);
              return (
                <circle
                  key={dot.id}
                  cx={p.mx}
                  cy={p.my}
                  r={dot.isPlayer ? 5.2 : 3.9}
                  fill={dot.color}
                  stroke={dot.isPlayer ? '#ffffff' : '#0f172a'}
                  strokeWidth={dot.isPlayer ? 2 : 1.3}
                />
              );
            })}
          </svg>
        </div>
      )}

      {/* 중앙 출발 카운트다운 (3 - 2 - 1 - 출발!) */}
      {!loading && hud.countdownStep >= 0 && hud.phase !== 'finished' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div
            className={`rounded-2xl border px-8 py-4 text-center shadow-2xl ${
              hud.countdownStep === 0
                ? 'border-emerald-400/60 bg-emerald-950/90 text-emerald-300'
                : 'border-amber-400/50 bg-[#0c1017]/90 text-amber-400'
            }`}
          >
            <div className="font-display text-5xl sm:text-7xl font-black tracking-tight">
              {hud.countdownStep === 0 ? '출발!' : hud.countdownStep}
            </div>
          </div>
        </div>
      )}

      {/* 랩 통과 알림 배너 */}
      {hud.lapBanner && hud.phase === 'racing' && hud.countdownStep < 0 && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-20 flex justify-center">
          <div className="rounded-xl border border-amber-400/50 bg-[#0c1017]/92 px-5 py-2 text-base sm:text-lg font-bold text-amber-300 shadow-xl">
            {hud.lapBanner}
          </div>
        </div>
      )}

      {/* 화면 하단 대형 멀티터치/마우스 조작 버튼 (왼쪽/오른쪽, 브레이크/가속) */}
      {hud.phase !== 'finished' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between p-3 sm:p-6">
          {/* 왼쪽 / 오른쪽 조향 버튼 */}
          <div className="pointer-events-auto flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              aria-label="왼쪽"
              {...bindTouchButton('left')}
              className={`touch-none flex h-20 w-20 sm:h-24 sm:w-24 flex-col items-center justify-center rounded-2xl border-2 text-xs sm:text-sm font-bold shadow-xl transition-transform ${
                pressedTouch.left
                  ? 'scale-95 border-amber-300 bg-amber-500 text-slate-950'
                  : 'border-white/25 bg-[#0c1017]/88 text-slate-100 hover:border-white/40'
              }`}
            >
              <ChevronLeft className="h-9 w-9 sm:h-10 sm:w-10" />
              <span>왼쪽</span>
            </button>
            <button
              type="button"
              aria-label="오른쪽"
              {...bindTouchButton('right')}
              className={`touch-none flex h-20 w-20 sm:h-24 sm:w-24 flex-col items-center justify-center rounded-2xl border-2 text-xs sm:text-sm font-bold shadow-xl transition-transform ${
                pressedTouch.right
                  ? 'scale-95 border-amber-300 bg-amber-500 text-slate-950'
                  : 'border-white/25 bg-[#0c1017]/88 text-slate-100 hover:border-white/40'
              }`}
            >
              <ChevronRight className="h-9 w-9 sm:h-10 sm:w-10" />
              <span>오른쪽</span>
            </button>
          </div>

          {/* 데스크톱 하단 간결 조작 안내 */}
          <div className="hidden lg:flex items-center gap-2 rounded-xl border border-white/10 bg-[#0c1017]/82 px-3.5 py-2 text-xs text-slate-300">
            <span>방향키 / WASD 운전</span>
            <span aria-hidden="true">·</span>
            <span>R 트랙으로 돌아가기</span>
          </div>

          {/* 브레이크 / 가속 페달 버튼 */}
          <div className="pointer-events-auto flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              aria-label="브레이크"
              {...bindTouchButton('brake')}
              className={`touch-none flex h-20 w-24 sm:h-24 sm:w-28 flex-col items-center justify-center rounded-2xl border-2 text-sm sm:text-base font-bold shadow-xl transition-transform ${
                pressedTouch.brake
                  ? 'scale-95 border-rose-300 bg-rose-500 text-white'
                  : 'border-rose-400/45 bg-[#0c1017]/88 text-rose-200 hover:border-rose-400/70'
              }`}
            >
              <span>브레이크</span>
              <span className="mt-0.5 text-[11px] font-medium opacity-80">
                감속/후진
              </span>
            </button>
            <button
              type="button"
              aria-label="가속"
              {...bindTouchButton('accelerate')}
              className={`touch-none flex h-20 w-24 sm:h-24 sm:w-28 flex-col items-center justify-center rounded-2xl border-2 text-sm sm:text-base font-bold shadow-xl transition-transform ${
                pressedTouch.accelerate
                  ? 'scale-95 border-emerald-200 bg-emerald-400 text-slate-950'
                  : 'border-emerald-300/60 bg-emerald-600/92 text-white hover:bg-emerald-500/95'
              }`}
            >
              <span>가속</span>
              <span className="mt-0.5 text-[11px] font-medium opacity-90">
                전진
              </span>
            </button>
          </div>
        </div>
      )}

      {/* 3바퀴 완주 기록 화면 + 1~4등 최종 순위표 + 1등 축하 효과 */}
      {hud.phase === 'finished' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0c1017]/78 p-4">
          {/* 1등 우승 시 경량 CSS 색종이 축하 효과 */}
          {isFirstPlace && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 overflow-hidden"
            >
              {CONFETTI_PIECES.map((piece) => (
                <span
                  key={piece.id}
                  className="confetti-piece absolute top-0 rounded-xs"
                  style={
                    {
                      left: piece.left,
                      width: `${piece.width}px`,
                      height: `${piece.height}px`,
                      backgroundColor: piece.color,
                      animationDelay: piece.delay,
                      animationDuration: piece.duration,
                      '--confetti-dx': piece.dx,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
          )}

          <div
            className={`relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col rounded-2xl border bg-[#101622] p-5 sm:p-6 text-slate-100 shadow-2xl ${
              isFirstPlace ? 'border-amber-400/60' : 'border-white/15'
            }`}
          >
            {/* 헤더 */}
            <div className="flex shrink-0 items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                  {isFirstPlace && <Sparkles className="h-3.5 w-3.5" />}
                  <span>
                    {isFirstPlace
                      ? '1등 우승을 축하합니다!'
                      : `${hud.rank}등으로 ${hud.totalLaps}바퀴 완주`}
                  </span>
                </div>
                <h2 className="font-display mt-1 text-2xl sm:text-3xl font-bold text-white">
                  {isFirstPlace ? '1등 우승!' : `${hud.rank}등 완주 기록`}
                </h2>
                <div className="mt-2 flex items-center gap-2.5">
                  <BrandLogo
                    carId={car.id}
                    brandName={car.brand}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-100">
                      {car.model}
                    </div>
                    <div className="truncate text-xs text-slate-400">
                      {car.brand} · {car.country}
                    </div>
                  </div>
                </div>
              </div>
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                  isFirstPlace
                    ? 'bg-amber-400 text-slate-950 shadow-lg'
                    : 'bg-amber-500/15 text-amber-400'
                }`}
              >
                <Trophy className="h-6 w-6" />
              </div>
            </div>

            {/* 스크롤 영역: 시간 요약 + 최종 순위표 (1~4등) + 바퀴별 기록 */}
            <div className="mt-4 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-[#0a0f18] p-3.5">
                  <div className="text-xs font-medium text-slate-400">
                    총 시간
                  </div>
                  <div className="font-mono-num mt-1 text-xl sm:text-2xl font-bold text-white">
                    {formatRaceTime(hud.elapsedMs)}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-400/30 bg-[#0a0f18] p-3.5">
                  <div className="text-xs font-medium text-amber-300">
                    가장 빠른 바퀴
                  </div>
                  <div className="font-mono-num mt-1 text-xl sm:text-2xl font-bold text-amber-400">
                    {hud.fastestLapMs !== null
                      ? formatRaceTime(hud.fastestLapMs)
                      : '--:--.--'}
                  </div>
                </div>
              </div>

              {/* 최종 순위표 (1~4등, 차 이름) */}
              {hud.standings.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-400">
                    최종 순위 (1~{hud.standings.length}등)
                  </h3>
                  <div className="mt-2 divide-y divide-white/8 overflow-hidden rounded-xl border border-white/10 bg-[#0a0f18]">
                    {hud.standings.map((entry) => {
                      const rankColor =
                        entry.rank === 1
                          ? 'text-amber-400'
                          : entry.rank === 2
                            ? 'text-slate-200'
                            : entry.rank === 3
                              ? 'text-orange-300'
                              : 'text-slate-400';
                      return (
                        <div
                          key={entry.id}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
                            entry.isPlayer ? 'bg-amber-500/12' : ''
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`font-mono-num w-9 shrink-0 text-sm font-extrabold ${rankColor}`}
                            >
                              {entry.rank}등
                            </span>
                            <BrandLogo
                              carId={entry.car.id}
                              brandName={entry.car.brand}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`truncate text-sm font-semibold ${
                                    entry.isPlayer
                                      ? 'text-amber-300'
                                      : 'text-slate-100'
                                  }`}
                                >
                                  {entry.car.model}
                                </span>
                                {entry.isPlayer && (
                                  <span className="shrink-0 text-[11px] font-bold text-amber-400">
                                    (내 차)
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono-num shrink-0 text-xs font-semibold text-slate-300">
                            {entry.finishTimeMs !== null
                              ? formatRaceTime(entry.finishTimeMs)
                              : '주행 중'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 바퀴별 세부 기록 */}
              {hud.lapTimesMs.length > 0 && (
                <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0a0f18] px-4">
                  {hud.lapTimesMs.map((lapMs, idx) => {
                    const isFastest =
                      hud.fastestLapMs !== null && lapMs === hud.fastestLapMs;
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between py-2 text-sm"
                      >
                        <span className="text-slate-300">
                          {idx + 1}바퀴
                          {isFastest && (
                            <span className="ml-2 text-xs font-semibold text-amber-400">
                              · 최고 기록
                            </span>
                          )}
                        </span>
                        <span
                          className={`font-mono-num font-semibold ${
                            isFastest ? 'text-amber-300' : 'text-slate-100'
                          }`}
                        >
                          {formatRaceTime(lapMs)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 하단 버튼 */}
            <div className="mt-5 flex shrink-0 flex-col gap-2.5">
              <button
                type="button"
                onClick={handleRestartRace}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                다시 달리기
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onChooseAnotherCar}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-[#122226] px-4 text-sm font-semibold text-emerald-200 hover:bg-[#173035] hover:text-white transition-colors whitespace-nowrap"
                >
                  <CarFront className="h-4 w-4" />
                  다른 차 고르기
                </button>
                <button
                  type="button"
                  onClick={onReturnHome}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#192233] px-4 text-sm font-semibold text-slate-100 hover:bg-[#222d42] transition-colors whitespace-nowrap"
                >
                  <Home className="h-4 w-4" />
                  처음으로
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
