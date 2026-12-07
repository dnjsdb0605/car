import { getBrandLogoByCarId } from '../data/brandLogos';

interface BrandLogoProps {
  carId: string;
  brandName: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'h-7 w-10 p-1',
  md: 'h-10 w-14 p-1.5',
  lg: 'h-12 w-16 p-2',
};

export function BrandLogo({ carId, brandName, size = 'md' }: BrandLogoProps) {
  const logo = getBrandLogoByCarId(carId);

  return (
    <div
      className={`inline-flex items-center justify-center rounded-lg border border-white/12 bg-[#0c111a] shrink-0 ${SIZE_CLASSES[size]}`}
      role="img"
      aria-label={`${brandName} 로고`}
      title={brandName}
    >
      <div
        className="flex h-full w-full items-center justify-center [&>svg]:h-full [&>svg]:w-full [&>svg]:max-h-full [&>svg]:max-w-full"
        // 코드 내부의 정적 신뢰된 인라인 SVG만 렌더링합니다.
        dangerouslySetInnerHTML={{ __html: logo.svg }}
      />
    </div>
  );
}
