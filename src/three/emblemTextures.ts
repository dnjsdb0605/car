import * as THREE from 'three';
import { getBrandLogoByCarId } from '../data/brandLogos';

const logoTextureCache = new Map<string, THREE.CanvasTexture>();
let cachedMaskTexture: THREE.CanvasTexture | null = null;

/**
 * 인라인 SVG 브랜드 로고를 256×256 sRGB CanvasTexture로 변환하여
 * 3D 차량의 전면 그릴과 후면 트렁크 엠블럼에 선명하게 부착합니다.
 */
export function getBrandEmblemTexture(
  carId: string,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const cached = logoTextureCache.get(carId);
  if (cached) return cached;

  const meta = getBrandLogoByCarId(carId);
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    // SVG 로드 전에도 깨끗한 메탈릭 베이스 유지
    ctx.fillStyle = meta.badgeBg;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.userData.shared = true;
  texture.needsUpdate = true;

  // 순수 인라인 SVG 데이터 URI를 비동기 래스터화
  const encoded = encodeURIComponent(meta.svg);
  const img = new Image();
  img.onload = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    const pad = 16;
    const maxW = size - pad * 2;
    const maxH = size - pad * 2;
    const aspect = meta.aspect;
    let drawW = maxW;
    let drawH = drawW / aspect;
    if (drawH > maxH) {
      drawH = maxH;
      drawW = drawH * aspect;
    }
    const dx = (size - drawW) / 2;
    const dy = (size - drawH) / 2;
    ctx.drawImage(img, dx, dy, drawW, drawH);
    texture.needsUpdate = true;
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encoded}`;

  logoTextureCache.set(carId, texture);
  return texture;
}

/**
 * 제조사 맞추기 / 혼합 모드에서 정답 제출 전 엠블럼을 가리는
 * 무광 다크 차콜 원판(마스크 디스크) 텍스처를 생성합니다.
 */
export function getEmblemMaskTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  if (cachedMaskTexture) return cachedMaskTexture;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    // 무광 다크 슬레이트 원판
    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, size * 0.48);
    grad.addColorStop(0, '#2a303c');
    grad.addColorStop(0.85, '#1d222b');
    grad.addColorStop(1, '#12161d');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // 미세한 외곽 링
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.28)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    // 미세한 중앙 은은한 링
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.24, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  cachedMaskTexture = tex;
  return tex;
}
