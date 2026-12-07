import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CarSpec } from '../data/carsData';
import { disposeObject3D } from '../three/carMaterials';
import { buildProceduralCar } from '../three/proceduralCars';

interface GaragePreviewCanvasProps {
  car: CarSpec;
  locked?: boolean;
}

function applyDarkSilhouette(root: THREE.Object3D): void {
  const silhouetteMat = new THREE.MeshStandardMaterial({
    color: '#070a10',
    roughness: 0.78,
    metalness: 0.14,
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  });

  const oldMaterials = new Set<THREE.Material>();
  const oldTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const matList = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    for (const mat of matList) {
      oldMaterials.add(mat);
      const rec = mat as unknown as Record<string, unknown>;
      for (const key of Object.keys(rec)) {
        const val = rec[key];
        if (
          val &&
          typeof val === 'object' &&
          'isTexture' in val &&
          !(val as THREE.Texture).userData?.shared
        ) {
          oldTextures.add(val as THREE.Texture);
        }
      }
    }
    mesh.material = silhouetteMat;
  });

  oldTextures.forEach((t) => t.dispose());
  oldMaterials.forEach((m) => m.dispose());
}

function probeWebGL2(): { supported: boolean; isSoftwareGl: boolean } {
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

function createFloorShadowTex(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
    grad.addColorStop(0, 'rgba(3, 6, 12, 0.78)');
    grad.addColorStop(0.55, 'rgba(3, 6, 12, 0.36)');
    grad.addColorStop(1, 'rgba(3, 6, 12, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const PREVIEW_DIR = new THREE.Vector3(0.68, 0.27, 0.72).normalize();

/**
 * 차고 전용 3D 턴테이블 프리뷰
 * - 선택한 차량 1대만 생성하고, 다른 차량 선택 시 이전 모델을 즉시 dispose해 메모리를 가볍게 유지합니다.
 * - 잠긴 차량은 검은 실루엣 재질로 변환해 윤곽만 보여 줍니다.
 */
export function GaragePreviewCanvas({
  car,
  locked = false,
}: GaragePreviewCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [loadingCar, setLoadingCar] = useState<boolean>(true);
  const [webglOk, setWebglOk] = useState<boolean>(true);

  const sceneCtxRef = useRef<{
    carHolder: THREE.Group;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    shadowPlane: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    maxAniso: number;
    currentCar: THREE.Group | null;
    loadToken: number;
    requestSingleRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const probe = probeWebGL2();
    if (!probe.supported) {
      setWebglOk(false);
      setLoadingCar(false);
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
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75),
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#101622');
    scene.fog = new THREE.Fog('#101622', 14, 34);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.15, 80);
    camera.position.set(4.5, 2.0, 4.8);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // 스튜디오 3점 조명
    const hemi = new THREE.HemisphereLight('#dbeafe', '#1e293b', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 2.2);
    keyLight.position.set(6, 9, 6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      const d = 4.6;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.9);
    rimLight.position.set(-6, 4.5, -5.5);
    scene.add(rimLight);

    // 차고 바닥 & 은은한 원형 턴테이블 링
    const floorGeo = new THREE.CircleGeometry(18, 48);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#131a27',
      roughness: 0.42,
      metalness: 0.35,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    scene.add(floor);

    const plinthGeo = new THREE.CylinderGeometry(3.3, 3.45, 0.06, 48);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#1a2334',
      roughness: 0.32,
      metalness: 0.45,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.03;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const ringGeo = new THREE.RingGeometry(3.26, 3.34, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.65,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.005;
    scene.add(ring);

    // 차량 하단 접지 그림자
    const shadowTex = createFloorShadowTex();
    const shadowGeo = new THREE.PlaneGeometry(3.2, 5.6);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.y = 0.01;
    scene.add(shadowPlane);

    const carHolder = new THREE.Group();
    scene.add(carHolder);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 1.45;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.minDistance = 3.2;
    controls.maxDistance = 12.0;

    let disposed = false;
    let frameId = 0;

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

    let renderBusy = false;
    let renderDirty = false;
    const requestSingleRender = () => {
      if (disposed || !isSoftwareGl) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        afterDraw(() => {
          renderBusy = false;
          if (renderDirty) requestSingleRender();
        });
      });
    };

    const tick = () => {
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      controls.addEventListener('change', requestSingleRender);
      requestSingleRender();
    } else {
      tick();
    }

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 1);
      const h = Math.max(Math.floor(entry.contentRect.height), 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (isSoftwareGl) requestSingleRender();
    });
    resizeObserver.observe(container);

    sceneCtxRef.current = {
      carHolder,
      camera,
      controls,
      shadowPlane,
      ringMat,
      maxAniso: renderer.capabilities.getMaxAnisotropy(),
      currentCar: null,
      loadToken: 0,
      requestSingleRender,
    };

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();

      if (sceneCtxRef.current?.currentCar) {
        carHolder.remove(sceneCtxRef.current.currentCar);
        disposeObject3D(sceneCtxRef.current.currentCar);
        sceneCtxRef.current.currentCar = null;
      }
      sceneCtxRef.current = null;

      floorGeo.dispose();
      floorMat.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();

      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // 선택된 차량 1대만 로드 & 이전 차량 메모리 즉시 정리
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;

    const myToken = ++ctx.loadToken;
    setLoadingCar(true);
    ctx.ringMat.color.set(locked ? '#475569' : '#f59e0b');
    ctx.ringMat.opacity = locked ? 0.5 : 0.65;

    buildProceduralCar(car, ctx.maxAniso)
      .then((nextModel) => {
        const activeCtx = sceneCtxRef.current;
        if (!activeCtx || activeCtx.loadToken !== myToken) {
          disposeObject3D(nextModel);
          return;
        }

        if (locked) {
          applyDarkSilhouette(nextModel);
        }

        // 이전 차량 모델 즉시 메모리 해제
        if (activeCtx.currentCar) {
          activeCtx.carHolder.remove(activeCtx.currentCar);
          disposeObject3D(activeCtx.currentCar);
          activeCtx.currentCar = null;
        }

        activeCtx.carHolder.add(nextModel);
        activeCtx.currentCar = nextModel;

        // 차량 크기에 맞춰 턴테이블 카메라 거리와 그림자 크기 자동 보정
        const box = new THREE.Box3().setFromObject(nextModel);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const sphere = new THREE.Sphere();
        box.getBoundingSphere(sphere);
        const radius = Math.max(sphere.radius, 1.8);

        const vFov = THREE.MathUtils.degToRad(activeCtx.camera.fov);
        const aspect = Math.max(0.75, activeCtx.camera.aspect);
        const tanV = Math.tan(vFov * 0.5);
        const tanH = tanV * aspect;

        const dist = Math.max(
          radius / (Math.min(tanV, tanH) * 0.68),
          size.z * 1.15,
          4.8,
        );

        activeCtx.controls.target.set(center.x, center.y * 0.85, center.z);
        activeCtx.camera.position
          .copy(activeCtx.controls.target)
          .addScaledVector(PREVIEW_DIR, dist);
        activeCtx.controls.minDistance = Math.max(2.8, radius * 1.3);
        activeCtx.controls.maxDistance = Math.max(11.0, dist * 1.9);
        activeCtx.controls.update();

        activeCtx.shadowPlane.scale.set(
          Math.max(0.65, size.x / 2.2),
          1,
          Math.max(0.65, size.z / 4.7),
        );

        activeCtx.requestSingleRender();
        setLoadingCar(false);
      })
      .catch(() => {
        if (sceneCtxRef.current?.loadToken === myToken) {
          setLoadingCar(false);
        }
      });
  }, [car, locked]);

  if (!webglOk) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#101622] p-4 text-center text-xs text-slate-300">
        3D 미리보기를 지원하지 않는 브라우저입니다. 차량을 선택해 달릴 수 있어요.
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#101622]">
      <div ref={mountRef} className="h-full w-full" />
      {loadingCar && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#101622]/55">
          <span className="rounded-lg bg-[#0c1017]/90 px-3 py-1.5 text-xs font-medium text-slate-200">
            3D 모델 불러오는 중...
          </span>
        </div>
      )}
    </div>
  );
}
