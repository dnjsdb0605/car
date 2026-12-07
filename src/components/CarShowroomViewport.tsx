import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { CarSpec } from '../data/carsData';
import { disposeObject3D } from '../three/carMaterials';
import { loadCarModel } from '../three/modelLoader';
import { setVehicleEmblemHidden } from '../three/proceduralCars';
import { createStudioStage } from '../three/studioStage';

export type StageMood = 'neutral' | 'title' | 'correct' | 'wrong';

interface CarShowroomViewportProps {
  car: CarSpec;
  autoRotate: boolean;
  resetSignal: number;
  stageMood: StageMood;
  cameraPreset: 'title' | 'quiz';
  hideBrandEmblem: boolean;
}

interface VehicleBounds {
  size: THREE.Vector3;
  center: THREE.Vector3;
  radius: number;
}

interface CameraPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  minDistance: number;
  maxDistance: number;
}

// 클래식 앞쪽 3/4 시점 방향 (+X, +Y, +Z: 전면 그릴·헤드램프 + 측면 실루엣 + 루프라인이 한눈에 보임)
const FRONT_THREE_QUARTER_DIR = new THREE.Vector3(0.64, 0.25, 0.76).normalize();
const TITLE_THREE_QUARTER_DIR = new THREE.Vector3(0.68, 0.22, 0.72).normalize();

const FALLBACK_BOUNDS: VehicleBounds = {
  size: new THREE.Vector3(1.9, 1.45, 4.6),
  center: new THREE.Vector3(0, 0.72, 0),
  radius: 2.55,
};

/**
 * 차량 바운딩 박스와 화면 비율(FOV)에 맞춰 카메라 거리를 자동 계산합니다.
 * - 문제 화면('quiz'): 하단 퀴즈 패널 위쪽 열린 공간에 차량 전체가 잘리지 않고 여유 있게 보이도록
 *   target을 살짝 아래로 내려 차량을 화면 상단 중앙으로 들어 올립니다.
 */
function computeAutoFitPose(
  bounds: VehicleBounds,
  aspect: number,
  fovDeg: number,
  preset: 'title' | 'quiz',
): CameraPose {
  const safeAspect = Math.max(0.55, aspect);
  const vFovRad = THREE.MathUtils.degToRad(fovDeg);
  const tanHalfV = Math.tan(vFovRad * 0.5);
  const tanHalfH = tanHalfV * safeAspect;

  const dir = preset === 'title' ? TITLE_THREE_QUARTER_DIR : FRONT_THREE_QUARTER_DIR;

  // 앞쪽 3/4 각도에서 투영되는 실제 차량 가로/세로 크기 계산
  const yawCos = Math.abs(dir.z) / Math.hypot(dir.x, dir.z);
  const yawSin = Math.abs(dir.x) / Math.hypot(dir.x, dir.z);
  const projectedWidth = bounds.size.z * yawSin + bounds.size.x * yawCos;
  const projectedHeight =
    bounds.size.y * 0.96 + (bounds.size.z * 0.22 + bounds.size.x * 0.22) * dir.y;

  // 화면 폭이 좁은 모바일/세로 임베드에서도 여유 있게 들어가도록 가용 영역 비율 설정
  const isNarrow = safeAspect < 1.05;
  const usableWidthRatio = preset === 'quiz' ? (isNarrow ? 0.78 : 0.7) : 0.74;
  const usableHeightRatio = preset === 'quiz' ? (isNarrow ? 0.42 : 0.46) : 0.56;

  const distForWidth = (projectedWidth * 0.5) / (tanHalfH * usableWidthRatio);
  const distForHeight = (projectedHeight * 0.5) / (tanHalfV * usableHeightRatio);
  const distForSphere = bounds.radius / (Math.min(tanHalfH, tanHalfV) * 0.76);

  const dist = Math.max(distForWidth, distForHeight, distForSphere, 5.2);

  // target을 아래쪽으로 내려 차량이 퀴즈 패널 위쪽 시야에 깔끔하게 자리잡도록 보정
  const verticalShiftRatio = preset === 'quiz' ? (isNarrow ? 0.34 : 0.27) : 0.12;
  const targetY = bounds.center.y - dist * tanHalfV * verticalShiftRatio;

  const target = new THREE.Vector3(bounds.center.x, targetY, bounds.center.z);
  const position = target.clone().addScaledVector(dir, dist);

  return {
    position,
    target,
    minDistance: Math.max(2.9, bounds.radius * 1.45),
    maxDistance: Math.max(12.5, dist * 2.1),
  };
}

const RING_COLORS: Record<StageMood, THREE.Color> = {
  neutral: new THREE.Color('#64748b'),
  title: new THREE.Color('#d97706'),
  correct: new THREE.Color('#10b981'),
  wrong: new THREE.Color('#ef4444'),
};

interface WebGL2ProbeResult {
  supported: boolean;
  isSoftwareGl: boolean;
}

function probeWebGL2(): WebGL2ProbeResult {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }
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

export function CarShowroomViewport({
  car,
  autoRotate,
  resetSignal,
  stageMood,
  cameraPreset,
  hideBrandEmblem,
}: CarShowroomViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglStatus, setWebglStatus] = useState<'ok' | 'no_webgl2' | 'lost'>('ok');

  const autoRotateRef = useRef(autoRotate);
  const stageMoodRef = useRef<StageMood>(stageMood);
  const cameraPresetRef = useRef<'title' | 'quiz'>(cameraPreset);
  const hideEmblemRef = useRef<boolean>(hideBrandEmblem);

  const sceneApiRef = useRef<{
    loadVehicle: (nextCar: CarSpec) => void;
    triggerCameraReset: (preset: 'title' | 'quiz', immediate?: boolean) => void;
    syncEmblemMask: (hidden: boolean) => void;
  } | null>(null);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    stageMoodRef.current = stageMood;
  }, [stageMood]);

  useEffect(() => {
    hideEmblemRef.current = hideBrandEmblem;
    sceneApiRef.current?.syncEmblemMask(hideBrandEmblem);
  }, [hideBrandEmblem]);

  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
    sceneApiRef.current?.triggerCameraReset(cameraPreset, false);
  }, [cameraPreset]);

  useEffect(() => {
    if (resetSignal > 0) {
      sceneApiRef.current?.triggerCameraReset(cameraPresetRef.current, false);
    }
  }, [resetSignal]);

  useEffect(() => {
    sceneApiRef.current?.loadVehicle(car);
  }, [car]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probe = probeWebGL2();
    if (!probe.supported) {
      setWebglStatus('no_webgl2');
      return;
    }

    const isSoftwareGl = probe.isSoftwareGl;
    const isCompactDevice =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 900 || 'ontouchstart' in window);
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      const canvas = document.createElement('canvas');
      const gl2 = canvas.getContext('webgl2', {
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
      if (!gl2) {
        setWebglStatus('no_webgl2');
        return;
      }
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: gl2,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglStatus('no_webgl2');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    // 학교 노트북·태블릿 성능 보호: 픽셀 비율 최대 2 (소프트웨어 WebGL은 1)
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglStatus('lost');
    };
    const onContextRestored = () => {
      setWebglStatus('ok');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color('#0c1017');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#0c1017', 0.032);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 90);
    let activeBounds: VehicleBounds = FALLBACK_BOUNDS;
    const initialPose = computeAutoFitPose(
      activeBounds,
      width / height,
      camera.fov,
      cameraPresetRef.current,
    );
    camera.position.copy(initialPose.position);

    // 외부 파일 없이 RoomEnvironment + PMREMGenerator로 자동차 전시장 반사 환경 생성
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // 전시장 3점 조명 + 웜/쿨 대비 (단일 그림자 광원으로 성능 최적화)
    const hemiLight = new THREE.HemisphereLight('#cde0ff', '#161d29', 1.05);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff4e4', 2.45);
    keyLight.position.set(6.4, 9.2, 6.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      const shadowRes = isCompactDevice ? 1024 : 2048;
      keyLight.shadow.mapSize.set(shadowRes, shadowRes);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      keyLight.shadow.camera.left = -5.2;
      keyLight.shadow.camera.right = 5.2;
      keyLight.shadow.camera.top = 5.2;
      keyLight.shadow.camera.bottom = -5.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.022;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#9bc6ff', 1.45);
    rimLight.position.set(-7.5, 4.4, -6.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight('#e2e8f0', 0.65);
    fillLight.position.set(-5.2, 2.8, 5.2);
    scene.add(fillLight);

    // GPU 환경에서 스튜디오 소프트박스 반사 하이라이트
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const topSoftbox = new THREE.RectAreaLight('#ffffff', 2.8, 5.8, 2.4);
      topSoftbox.position.set(0, 4.6, 0.3);
      topSoftbox.lookAt(0, 0.5, 0);
      scene.add(topSoftbox);

      const sideSoftbox = new THREE.RectAreaLight('#dbeafe', 1.8, 4.4, 1.4);
      sideSoftbox.position.set(-4.6, 2.1, 3.0);
      sideSoftbox.lookAt(0, 0.7, 0);
      scene.add(sideSoftbox);
    }

    // 반사되는 고급 자동차 전시장 스테이지
    const maxAniso = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    const stage = createStudioStage(maxAniso, isSoftwareGl);
    scene.add(stage.group);

    // 차량 턴테이블 피벗
    const carPivot = new THREE.Group();
    carPivot.name = 'car_turntable_pivot';
    scene.add(carPivot);

    // OrbitControls (마우스 드래그 + 터치 360도 회전 및 확대/축소)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(initialPose.target);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.9;
    controls.minDistance = initialPose.minDistance;
    controls.maxDistance = initialPose.maxDistance;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI * 0.478;
    controls.update();

    let isCameraTransitioning = false;
    let userHasInteracted = false;
    const desiredCamPos = initialPose.position.clone();
    const desiredTarget = initialPose.target.clone();

    const onControlsStart = () => {
      isCameraTransitioning = false;
      userHasInteracted = true;
    };
    controls.addEventListener('start', onControlsStart);

    let currentCarMesh: THREE.Group | null = null;
    let loadToken = 0;
    let carScaleCurrent = 1;
    let carYawOffset = 0;

    const applyAutoFit = (
      preset: 'title' | 'quiz',
      immediate: boolean,
      resetTurntableYaw = false,
    ) => {
      const pose = computeAutoFitPose(
        activeBounds,
        camera.aspect,
        camera.fov,
        preset,
      );
      controls.minDistance = pose.minDistance;
      controls.maxDistance = pose.maxDistance;
      desiredCamPos.copy(pose.position);
      desiredTarget.copy(pose.target);

      if (resetTurntableYaw) {
        carPivot.rotation.y = 0;
      }

      if (immediate || prefersReducedMotion) {
        camera.position.copy(pose.position);
        controls.target.copy(pose.target);
        isCameraTransitioning = false;
        controls.update();
      } else {
        isCameraTransitioning = true;
      }
    };

    const syncEmblemMask = (hidden: boolean) => {
      if (currentCarMesh) {
        setVehicleEmblemHidden(currentCarMesh, hidden);
      }
    };

    const loadVehicle = (nextCar: CarSpec) => {
      const token = ++loadToken;
      loadCarModel(nextCar, maxAniso).then(({ group }) => {
        if (token !== loadToken) {
          disposeObject3D(group);
          return;
        }
        if (currentCarMesh) {
          carPivot.remove(currentCarMesh);
          disposeObject3D(currentCarMesh);
        }
        currentCarMesh = group;
        // 현재 게임 모드·정답 제출 여부에 맞춰 엠블럼 가림/공개 즉시 적용
        setVehicleEmblemHidden(group, hideEmblemRef.current);

        // 정확한 바운딩 박스 측정 (회전·스케일 적용 전 로컬 공간 기준)
        const box = new THREE.Box3().setFromObject(group);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        const sphere = new THREE.Sphere();
        box.getSize(size);
        box.getCenter(center);
        box.getBoundingSphere(sphere);
        if (size.lengthSq() > 0.1) {
          activeBounds = {
            size,
            center,
            radius: Math.max(1.8, sphere.radius),
          };
        }

        // 새 차량 등장 시 앞쪽 3/4 정면 시점으로 깔끔하게 정렬
        carPivot.rotation.y = 0;
        carPivot.add(group);
        userHasInteracted = false;

        // 차량 크기에 맞춰 카메라 거리 자동 맞춤 (퀴즈 패널 위쪽에 전체 표시)
        applyAutoFit(cameraPresetRef.current, isSoftwareGl, true);

        if (prefersReducedMotion) {
          carScaleCurrent = 1;
          carYawOffset = 0;
          carPivot.scale.setScalar(1);
        } else {
          carScaleCurrent = 0.92;
          carYawOffset = -0.18;
          carPivot.scale.setScalar(carScaleCurrent);
        }
      });
    };

    const triggerCameraReset = (
      preset: 'title' | 'quiz',
      immediate = false,
    ) => {
      userHasInteracted = false;
      applyAutoFit(preset, immediate, true);
    };

    sceneApiRef.current = {
      loadVehicle,
      triggerCameraReset,
      syncEmblemMask,
    };

    loadVehicle(car);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (!userHasInteracted) {
        applyAutoFit(cameraPresetRef.current, true, false);
      }
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    const currentRingColor = RING_COLORS[stageMoodRef.current].clone();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.05);

      if (Math.abs(1 - carScaleCurrent) > 0.001) {
        carScaleCurrent = THREE.MathUtils.damp(carScaleCurrent, 1, 9, dt);
        carPivot.scale.setScalar(carScaleCurrent);
      }
      if (Math.abs(carYawOffset) > 0.001) {
        const prev = carYawOffset;
        carYawOffset = THREE.MathUtils.damp(carYawOffset, 0, 8, dt);
        carPivot.rotation.y += prev - carYawOffset;
      }

      if (autoRotateRef.current && !prefersReducedMotion) {
        carPivot.rotation.y += dt * 0.34;
      }

      const targetColor = RING_COLORS[stageMoodRef.current];
      currentRingColor.lerp(targetColor, 1 - Math.exp(-7 * dt));
      stage.ringMaterial.emissive.copy(currentRingColor);
      stage.ringMaterial.color.copy(currentRingColor);

      if (isCameraTransitioning) {
        const alpha = 1 - Math.exp(-8 * dt);
        camera.position.lerp(desiredCamPos, alpha);
        controls.target.lerp(desiredTarget, alpha);
        if (
          camera.position.distanceToSquared(desiredCamPos) < 0.0008 &&
          controls.target.distanceToSquared(desiredTarget) < 0.0008
        ) {
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredTarget);
          isCameraTransitioning = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );
      if (currentCarMesh) {
        disposeObject3D(currentCarMesh);
      }
      stage.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneApiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0c1017]">
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label="3D 자동차 쇼룸 뷰어 — 드래그하여 360도 회전하고 스크롤로 확대·축소할 수 있습니다"
      />
      {webglStatus !== 'ok' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0c1017] p-6 text-center">
          <div className="hud-surface max-w-md rounded-2xl p-6 shadow-2xl">
            <div className="font-display text-xs font-semibold tracking-[0.2em] text-amber-400">
              WEBGL2 안내
            </div>
            <h2 className="font-display mt-2 text-lg font-bold text-slate-100">
              {webglStatus === 'no_webgl2'
                ? '이 기기에서는 WebGL2 3D 그래픽을 지원하지 않습니다'
                : '3D 그래픽 연결이 일시적으로 중단되었습니다'}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              {webglStatus === 'no_webgl2'
                ? '실사풍 3D 쇼룸을 실행하려면 WebGL2가 필요합니다. 최신 Chrome, Edge, Safari 브라우저를 사용하거나 브라우저 설정에서 하드웨어 가속을 켜 주세요.'
                : '페이지를 새로고침하면 3D 쇼룸이 다시 시작됩니다.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
