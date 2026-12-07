import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { CarSpec } from '../data/carsData';
import { buildProceduralCar } from './proceduralCars';

const gltfLoader = new GLTFLoader();

const TARGET_CAR_LENGTH = 4.55;

/**
 * 차량 데이터에 modelUrl(.glb/.gltf)이 지정되어 있으면 GLTFLoader로 우선 로드하고,
 * 비어 있거나 로드에 실패하면 실사풍 곡면 프로시저럴 3D 모델로 안전하게 폴백합니다.
 */
export async function loadCarModel(
  car: CarSpec,
  maxAnisotropy = 4,
): Promise<{
  group: THREE.Group;
  source: 'glb' | 'procedural';
}> {
  const url = car.modelUrl.trim();
  if (url.length > 0) {
    try {
      const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
        gltfLoader.load(url, resolve, undefined, reject);
      });

      const model = gltf.scene;
      model.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });

      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxHorizontal = Math.max(size.x, size.z, 0.001);
      const scale = TARGET_CAR_LENGTH / maxHorizontal;
      model.scale.setScalar(scale);

      const scaledBox = new THREE.Box3().setFromObject(model);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);
      model.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

      const wrapper = new THREE.Group();
      wrapper.name = `glb_wrapper_${car.id}`;
      wrapper.add(model);
      return { group: wrapper, source: 'glb' };
    } catch {
      // 외부 GLB 로드 실패 시 프로시저럴 모델로 즉시 폴백
    }
  }

  return {
    group: await buildProceduralCar(car, maxAnisotropy),
    source: 'procedural',
  };
}
