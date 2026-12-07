export type BrandKey =
  | 'hyundai'
  | 'porsche'
  | 'tesla'
  | 'mercedes'
  | 'ferrari'
  | 'toyota'
  | 'ford'
  | 'mini'
  | 'volkswagen'
  | 'lamborghini'
  | 'jeep'
  | 'bmw'
  | 'kia'
  | 'audi'
  | 'volvo'
  | 'genesis'
  | 'landrover'
  | 'fiat'
  | 'citroen'
  | 'chevrolet'
  | 'nissan'
  | 'bugatti'
  | 'rollsroyce'
  | 'smart'
  | 'honda'
  | 'mazda'
  | 'mclaren'
  | 'astonmartin'
  | 'bentley'
  | 'cadillac'
  | 'dodge'
  | 'rivian'
  | 'renault'
  | 'levc';

export const CAR_ID_TO_BRAND_KEY: Record<string, BrandKey> = {
  ioniq5: 'hyundai',
  porsche911: 'porsche',
  cybertruck: 'tesla',
  gclass: 'mercedes',
  ferrarif40: 'ferrari',
  prius: 'toyota',
  mustang: 'ford',
  minicooper: 'mini',
  beetle: 'volkswagen',
  aventador: 'lamborghini',
  wrangler: 'jeep',
  bmwm4: 'bmw',
  kiaev9: 'kia',
  audir8: 'audi',
  volvoxc90: 'volvo',
  grandeur: 'hyundai',
  casper: 'hyundai',
  porter2: 'hyundai',
  santafe: 'hyundai',
  ioniq6: 'hyundai',
  kiaray: 'kia',
  carnival: 'kia',
  kiaev6: 'kia',
  genesisg90: 'genesis',
  genesisgv80: 'genesis',
  defender: 'landrover',
  fordf150: 'ford',
  idbuzz: 'volkswagen',
  fiat500: 'fiat',
  citroen2cv: 'citroen',
  corvettec8: 'chevrolet',
  nissangtr: 'nissan',
  chiron: 'bugatti',
  phantom: 'rollsroyce',
  countach: 'lamborghini',
  smartfortwo: 'smart',
  mb300sl: 'mercedes',
  civictyper: 'honda',
  mazdamx5: 'mazda',
  landcruiser250: 'toyota',
  mclaren720s: 'mclaren',
  astondb5: 'astonmartin',
  bentleygt: 'bentley',
  escalade: 'cadillac',
  challenger: 'dodge',
  rivianr1t: 'rivian',
  renault5: 'renault',
  levctx: 'levc',
  golfgti: 'volkswagen',
  staria: 'hyundai',
};

export interface BrandLogoMeta {
  key: BrandKey;
  aspect: number; // 3D 엠블럼 가로/세로 비율
  badgeBg: string; // UI 및 3D 엠블럼 배경 베이스
  svg: string; // 순수 인라인 SVG 문자열 (외부 URL 없음)
}

/**
 * 글로벌 15개 자동차 제조사 정밀 인라인 SVG 로고 모음
 * - 외부 이미지 URL 없이 코드 내 순수 벡터로 렌더링됩니다.
 * - UI 피드백 카드, 결과 리포트, 3D 차량 전면 그릴·후면 엠블럼 텍스처에 공통 사용됩니다.
 */
export const BRAND_LOGOS: Record<BrandKey, BrandLogoMeta> = {
  hyundai: {
    key: 'hyundai',
    aspect: 1.75,
    badgeBg: '#0f172a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 96">
      <defs>
        <linearGradient id="hy-m" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f8fafc"/>
          <stop offset="50%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="48" rx="71" ry="39" fill="#0d1320" stroke="url(#hy-m)" stroke-width="7"/>
      <path d="M41 72 L57 24 L68 24 L59 50 C71 48 89 45 101 41 L110 24 L121 24 L105 72 L94 72 L102 49 C90 52 72 56 56 59 L52 72 Z" fill="url(#hy-m)"/>
    </svg>`,
  },

  porsche: {
    key: 'porsche',
    aspect: 0.82,
    badgeBg: '#111318',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 122">
      <defs>
        <linearGradient id="po-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f6d365"/>
          <stop offset="50%" stop-color="#d4a02c"/>
          <stop offset="100%" stop-color="#9e6d14"/>
        </linearGradient>
      </defs>
      <path d="M10 10 H90 V66 C90 95 50 114 50 114 C50 114 10 95 10 66 Z" fill="url(#po-g)" stroke="#1a1a1a" stroke-width="3.5"/>
      <rect x="14" y="13" width="72" height="14" fill="#d4a02c" stroke="#1a1a1a" stroke-width="1.5"/>
      <text x="50" y="23.5" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="9.5" letter-spacing="1.4" fill="#141414">PORSCHE</text>
      <!-- 좌상/우하 사슴뿔 쿼드런트 -->
      <path d="M16 30 H49 V64 H16 Z" fill="#e5b842" stroke="#1a1a1a" stroke-width="1.2"/>
      <path d="M22 39 H42 M23 47 H42 M25 55 H41" stroke="#141414" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M51 64 H84 V78 C80 91 64 101 51 106 Z" fill="#e5b842" stroke="#1a1a1a" stroke-width="1.2"/>
      <path d="M57 74 H77 M57 82 H74 M57 90 H69" stroke="#141414" stroke-width="2.4" stroke-linecap="round"/>
      <!-- 우상/좌하 레드&블랙 스트라이프 -->
      <path d="M51 30 H84 V64 H51 Z" fill="#b91c1c" stroke="#1a1a1a" stroke-width="1.2"/>
      <rect x="51" y="37" width="33" height="6" fill="#141414"/>
      <rect x="51" y="50" width="33" height="6" fill="#141414"/>
      <path d="M16 64 H49 V106 C36 101 20 91 16 78 Z" fill="#b91c1c" stroke="#1a1a1a" stroke-width="1.2"/>
      <rect x="17" y="71" width="32" height="6" fill="#141414"/>
      <rect x="21" y="84" width="28" height="6" fill="#141414"/>
      <!-- 중앙 슈투트가르트 미니 방패 & 도약하는 말 -->
      <path d="M35 45 H65 V68 C65 78 50 86 50 86 C50 86 35 78 35 68 Z" fill="#f3c84d" stroke="#141414" stroke-width="2"/>
      <path d="M47 75 C44 70 43 64 46 60 C44 58 44 54 47 52 C49 51 51 50 53 52 C55 54 55 56 53 58 C56 60 57 65 55 71 L57 76 L53 76 L51 70 L49 76 Z" fill="#111111"/>
    </svg>`,
  },

  tesla: {
    key: 'tesla',
    aspect: 0.96,
    badgeBg: '#12151c',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="ts-m" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f8fafc"/>
          <stop offset="55%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <!-- 상단 아치 바 -->
      <path d="M14 25 C42 14 78 14 106 25 L103 31 C76 21 44 21 17 31 Z" fill="url(#ts-m)"/>
      <!-- 메인 T 크레스트 -->
      <path d="M22 36 C45 27 75 27 98 36 L91 44 C78 39 70 39 66 43 L60 107 L54 43 C50 39 42 39 29 44 Z" fill="url(#ts-m)"/>
      <path d="M49 34 L60 40 L71 34 C64 33 56 33 49 34 Z" fill="#12151c"/>
    </svg>`,
  },

  mercedes: {
    key: 'mercedes',
    aspect: 1,
    badgeBg: '#0f131a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="mb-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="50%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="52" fill="#0d1118" stroke="url(#mb-s)" stroke-width="6.5"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#94a3b8" stroke-width="1.2"/>
      <!-- 삼각별 -->
      <polygon points="60,12 66.5,56 102,84 60,65.5 18,84 53.5,56" fill="url(#mb-s)"/>
      <polygon points="60,12 60,60 53.5,56" fill="#ffffff" opacity="0.7"/>
      <polygon points="102,84 60,60 66.5,56" fill="#64748b" opacity="0.55"/>
    </svg>`,
  },

  ferrari: {
    key: 'ferrari',
    aspect: 0.78,
    badgeBg: '#facc15',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 128">
      <rect x="6" y="6" width="88" height="116" rx="8" fill="#facc15" stroke="#18181b" stroke-width="4"/>
      <!-- 이탈리아 삼색기 상단 -->
      <rect x="9" y="9" width="82" height="5.5" fill="#15803d"/>
      <rect x="9" y="14.5" width="82" height="5.5" fill="#ffffff"/>
      <rect x="9" y="20" width="82" height="5.5" fill="#dc2626"/>
      <!-- 도약하는 검은 말(카발리노 람판테) -->
      <path d="M55 34 C59 35 64 38 64 43 C64 46 61 48 58 48 C62 52 68 58 67 66 C66 72 60 76 58 82 L66 95 L59 97 L51 84 L46 97 L39 95 L44 79 C38 77 33 72 34 65 C35 58 41 55 43 51 C38 49 34 45 36 41 C38 38 43 39 46 42 C47 36 51 33 55 34 Z" fill="#111111"/>
      <path d="M35 66 C28 69 25 76 28 82 C31 78 33 74 37 72 Z" fill="#111111"/>
      <text x="50" y="114" text-anchor="middle" font-family="serif" font-weight="800" font-size="11.5" letter-spacing="1.2" fill="#111111">Ferrari</text>
    </svg>`,
  },

  toyota: {
    key: 'toyota',
    aspect: 1.5,
    badgeBg: '#11151d',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 100">
      <defs>
        <linearGradient id="ty-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <ellipse cx="75" cy="50" rx="66" ry="42" fill="#0d1118" stroke="url(#ty-s)" stroke-width="6.5"/>
      <ellipse cx="75" cy="50" rx="20" ry="38" fill="none" stroke="url(#ty-s)" stroke-width="6"/>
      <ellipse cx="75" cy="34" rx="44" ry="15" fill="none" stroke="url(#ty-s)" stroke-width="6"/>
    </svg>`,
  },

  ford: {
    key: 'ford',
    aspect: 2.1,
    badgeBg: '#0b3c8a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 86">
      <defs>
        <linearGradient id="fd-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1d5bbf"/>
          <stop offset="55%" stop-color="#0d3b87"/>
          <stop offset="100%" stop-color="#07255c"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="43" rx="84" ry="37" fill="url(#fd-b)" stroke="#e2e8f0" stroke-width="5"/>
      <ellipse cx="90" cy="43" rx="76" ry="30" fill="none" stroke="#cbd5e1" stroke-width="1.6"/>
      <text x="90" y="55" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="40" letter-spacing="1" fill="#ffffff">Ford</text>
    </svg>`,
  },

  mini: {
    key: 'mini',
    aspect: 2.35,
    badgeBg: '#0f131a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 90">
      <defs>
        <linearGradient id="mn-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <!-- 좌우 날개 -->
      <path d="M12 28 H78 L72 36 H22 Z M20 40 H74 L70 47 H28 Z M30 51 H72 L68 58 H38 Z" fill="url(#mn-s)"/>
      <path d="M198 28 H132 L138 36 H188 Z M190 40 H136 L140 47 H182 Z M180 51 H138 L142 58 H172 Z" fill="url(#mn-s)"/>
      <!-- 중앙 블랙 라운델 -->
      <circle cx="105" cy="45" r="32" fill="#0d1118" stroke="url(#mn-s)" stroke-width="5"/>
      <text x="105" y="51" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="17" letter-spacing="2" fill="#ffffff">MINI</text>
    </svg>`,
  },

  volkswagen: {
    key: 'volkswagen',
    aspect: 1,
    badgeBg: '#0c2340',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="53" fill="#0e2a4d" stroke="#e2e8f0" stroke-width="6"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#cbd5e1" stroke-width="2"/>
      <!-- 상단 V -->
      <path d="M35 24 L60 66 L85 24" fill="none" stroke="#f8fafc" stroke-width="8" stroke-linejoin="miter"/>
      <!-- 하단 W -->
      <path d="M22 46 L44 95 L60 66 L76 95 L98 46" fill="none" stroke="#f8fafc" stroke-width="8" stroke-linejoin="miter"/>
      <line x1="48" y1="62" x2="72" y2="62" stroke="#0e2a4d" stroke-width="3.5"/>
    </svg>`,
  },

  lamborghini: {
    key: 'lamborghini',
    aspect: 0.84,
    badgeBg: '#121214',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 104 124">
      <defs>
        <linearGradient id="lb-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="50%" stop-color="#d4a02c"/>
          <stop offset="100%" stop-color="#926713"/>
        </linearGradient>
      </defs>
      <path d="M12 12 C34 6 70 6 92 12 V68 C92 94 52 115 52 115 C52 115 12 94 12 68 Z" fill="#111114" stroke="url(#lb-g)" stroke-width="4.5"/>
      <text x="52" y="27" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="8.2" letter-spacing="0.9" fill="#facc15">LAMBORGHINI</text>
      <!-- 돌진하는 황금 황소 -->
      <path d="M26 78 C31 66 39 58 49 55 C55 53 62 50 67 45 C71 42 75 43 78 46 L73 49 C78 51 82 55 81 60 C77 61 73 60 70 63 L76 80 L69 83 L61 71 L53 84 L46 82 L50 70 C44 71 39 76 36 84 L29 83 Z" fill="url(#lb-g)"/>
      <path d="M74 44 C78 39 83 38 86 41 C83 42 80 44 78 47 Z" fill="#fde047"/>
    </svg>`,
  },

  jeep: {
    key: 'jeep',
    aspect: 2.3,
    badgeBg: '#12151c',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 82">
      <defs>
        <linearGradient id="jp-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f8fafc"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="182" height="74" rx="10" fill="#111620" stroke="#475569" stroke-width="2.5"/>
      <text x="95" y="57" text-anchor="middle" font-family="Arial Black, sans-serif" font-weight="900" font-size="48" letter-spacing="-1" fill="url(#jp-s)">Jeep</text>
    </svg>`,
  },

  bmw: {
    key: 'bmw',
    aspect: 1,
    badgeBg: '#10141c',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <circle cx="60" cy="60" r="54" fill="#111318" stroke="#e2e8f0" stroke-width="4.5"/>
      <circle cx="60" cy="60" r="35" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
      <!-- 바이에른 블루 2·4사분면 -->
      <path d="M60 60 L60 26 A34 34 0 0 0 26 60 Z" fill="#1c69d4"/>
      <path d="M60 60 L94 60 A34 34 0 0 1 60 94 Z" fill="#1c69d4"/>
      <line x1="60" y1="26" x2="60" y2="94" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="26" y1="60" x2="94" y2="60" stroke="#94a3b8" stroke-width="1.5"/>
      <text x="31" y="34" transform="rotate(-40 31 34)" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" fill="#f8fafc">B</text>
      <text x="60" y="20" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" fill="#f8fafc">M</text>
      <text x="89" y="34" transform="rotate(40 89 34)" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" fill="#f8fafc">W</text>
    </svg>`,
  },

  kia: {
    key: 'kia',
    aspect: 2.6,
    badgeBg: '#0f141d',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 80">
      <defs>
        <linearGradient id="ka-s" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#f8fafc"/>
          <stop offset="50%" stop-color="#e2e8f0"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <!-- 신규 기아 대칭 연속 사선 워드마크 -->
      <path d="M22 62 V20 L34 16 V41 L66 19 H84 L52 40 L76 62 H59 L40 44 L34 48 V62 Z" fill="url(#ka-s)"/>
      <path d="M96 62 V21 L109 16 V57 Z" fill="url(#ka-s)"/>
      <path d="M122 62 L159 18 H174 V62 H161 V35 L138 62 Z" fill="url(#ka-s)"/>
    </svg>`,
  },

  audi: {
    key: 'audi',
    aspect: 2.75,
    badgeBg: '#0f141d',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 80">
      <defs>
        <linearGradient id="au-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="50%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <circle cx="46" cy="40" r="25" fill="none" stroke="url(#au-s)" stroke-width="7"/>
      <circle cx="88" cy="40" r="25" fill="none" stroke="url(#au-s)" stroke-width="7"/>
      <circle cx="130" cy="40" r="25" fill="none" stroke="url(#au-s)" stroke-width="7"/>
      <circle cx="172" cy="40" r="25" fill="none" stroke="url(#au-s)" stroke-width="7"/>
    </svg>`,
  },

  volvo: {
    key: 'volvo',
    aspect: 1.05,
    badgeBg: '#0f141d',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 124">
      <defs>
        <linearGradient id="vv-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="50%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <!-- 우상단 아이언마크 화살표 -->
      <path d="M90 34 L112 12 M92 12 H112 V32" fill="none" stroke="url(#vv-s)" stroke-width="7" stroke-linecap="square"/>
      <!-- 외곽 크롬 링 -->
      <circle cx="60" cy="64" r="44" fill="#0d121a" stroke="url(#vv-s)" stroke-width="8"/>
      <!-- 중앙 VOLVO 블루 크로스바 -->
      <rect x="13" y="51" width="94" height="26" rx="2" fill="#0f3d7a" stroke="#e2e8f0" stroke-width="2.5"/>
      <text x="60" y="69" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="16" letter-spacing="3" fill="#ffffff">VOLVO</text>
    </svg>`,
  },

  genesis: {
    key: 'genesis',
    aspect: 2.65,
    badgeBg: '#0d1118',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 90">
      <defs>
        <linearGradient id="gn-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="45%" stop-color="#e2e8f0"/>
          <stop offset="100%" stop-color="#7c8798"/>
        </linearGradient>
        <linearGradient id="gn-d" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e2430"/>
          <stop offset="100%" stop-color="#0a0d14"/>
        </linearGradient>
      </defs>
      <!-- 왼쪽 날개 (기요셰 깃털 레이어) -->
      <path d="M8 22 L92 31 L88 41 L18 33 Z" fill="url(#gn-s)"/>
      <path d="M22 37 L87 44 L84 53 L32 47 Z" fill="url(#gn-s)"/>
      <path d="M38 51 L83 56 L81 64 L48 60 Z" fill="url(#gn-s)"/>
      <!-- 오른쪽 날개 (기요셰 깃털 레이어) -->
      <path d="M232 22 L148 31 L152 41 L222 33 Z" fill="url(#gn-s)"/>
      <path d="M218 37 L153 44 L156 53 L208 47 Z" fill="url(#gn-s)"/>
      <path d="M202 51 L157 56 L159 64 L192 60 Z" fill="url(#gn-s)"/>
      <!-- 중앙 방패 크레스트 -->
      <path d="M86 24 L120 18 L154 24 L147 59 L120 75 L93 59 Z" fill="url(#gn-d)" stroke="url(#gn-s)" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M93 29 L120 24 L147 29 L141 55 L120 68 L99 55 Z" fill="none" stroke="#94a3b8" stroke-width="1.2"/>
      <text x="120" y="49" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="11.5" letter-spacing="1.6" fill="#f8fafc">GENESIS</text>
    </svg>`,
  },

  landrover: {
    key: 'landrover',
    aspect: 1.88,
    badgeBg: '#0b4a2b',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 96">
      <defs>
        <linearGradient id="lr-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#146b3e"/>
          <stop offset="100%" stop-color="#07351d"/>
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="48" rx="83" ry="41" fill="url(#lr-g)" stroke="#e2e8f0" stroke-width="5"/>
      <ellipse cx="90" cy="48" rx="75" ry="34" fill="none" stroke="#cbd5e1" stroke-width="1.6"/>
      <text x="64" y="43" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="21" letter-spacing="1.5" fill="#f8fafc">LAND</text>
      <text x="114" y="69" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="21" letter-spacing="1.5" fill="#f8fafc">ROVER</text>
      <path d="M126 35 L146 35 M34 61 L54 61" stroke="#e2e8f0" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,
  },

  fiat: {
    key: 'fiat',
    aspect: 0.98,
    badgeBg: '#991b1b',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="ft-r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#dc2626"/>
          <stop offset="100%" stop-color="#7f1d1d"/>
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="53" fill="#e2e8f0" stroke="#94a3b8" stroke-width="3"/>
      <path d="M22 28 C44 18 76 18 98 28 L93 90 C74 102 46 102 27 90 Z" fill="url(#ft-r)" stroke="#ffffff" stroke-width="3.2"/>
      <text x="60" y="71" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="30" letter-spacing="1.5" fill="#ffffff">FIAT</text>
    </svg>`,
  },

  citroen: {
    key: 'citroen',
    aspect: 1.05,
    badgeBg: '#10141c',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 126 120">
      <defs>
        <linearGradient id="ct-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="50%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <ellipse cx="63" cy="60" rx="54" ry="52" fill="#0f141e" stroke="url(#ct-s)" stroke-width="5.5"/>
      <!-- 시트로엥 더블 쉐브론 -->
      <path d="M26 57 L63 24 L100 57 L100 43 L63 11 L26 43 Z" fill="url(#ct-s)"/>
      <path d="M26 88 L63 55 L100 88 L100 74 L63 42 L26 74 Z" fill="url(#ct-s)"/>
    </svg>`,
  },

  chevrolet: {
    key: 'chevrolet',
    aspect: 2.35,
    badgeBg: '#10141c',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 90">
      <defs>
        <linearGradient id="ch-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="50%" stop-color="#d99b1e"/>
          <stop offset="100%" stop-color="#8f5f0c"/>
        </linearGradient>
      </defs>
      <!-- 쉐보레 골드 보타이 엠블럼 -->
      <polygon points="24,29 79,29 85,15 133,15 127,29 194,29 184,61 127,61 121,75 73,75 79,61 14,61" fill="url(#ch-g)" stroke="#e2e8f0" stroke-width="5" stroke-linejoin="miter"/>
    </svg>`,
  },

  nissan: {
    key: 'nissan',
    aspect: 1.18,
    badgeBg: '#0f131a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 142 120">
      <defs>
        <linearGradient id="ns-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <circle cx="71" cy="60" r="46" fill="#0d1118" stroke="url(#ns-s)" stroke-width="8"/>
      <rect x="8" y="45" width="126" height="30" rx="3" fill="#0d1118" stroke="url(#ns-s)" stroke-width="4.5"/>
      <text x="71" y="66" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="18.5" letter-spacing="3.5" fill="#f8fafc">NISSAN</text>
    </svg>`,
  },

  bugatti: {
    key: 'bugatti',
    aspect: 1.82,
    badgeBg: '#991b1b',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 182 100">
      <defs>
        <linearGradient id="bg-r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#dc2626"/>
          <stop offset="100%" stop-color="#991b1b"/>
        </linearGradient>
      </defs>
      <ellipse cx="91" cy="50" rx="85" ry="44" fill="#f8fafc" stroke="#cbd5e1" stroke-width="4"/>
      <ellipse cx="91" cy="50" rx="75" ry="36" fill="url(#bg-r)" stroke="#ffffff" stroke-width="2.5" stroke-dasharray="4 5"/>
      <text x="91" y="34" text-anchor="middle" font-family="Georgia, serif" font-weight="800" font-size="16" letter-spacing="1" fill="#111111">EB</text>
      <text x="91" y="66" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="25" letter-spacing="1.6" fill="#ffffff" stroke="#111111" stroke-width="1">BUGATTI</text>
    </svg>`,
  },

  rollsroyce: {
    key: 'rollsroyce',
    aspect: 0.68,
    badgeBg: '#0f131a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 140">
      <defs>
        <linearGradient id="rr-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="50%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="84" height="128" rx="4" fill="#0d1118" stroke="url(#rr-s)" stroke-width="5"/>
      <line x1="10" y1="30" x2="86" y2="30" stroke="#cbd5e1" stroke-width="2"/>
      <line x1="10" y1="110" x2="86" y2="110" stroke="#cbd5e1" stroke-width="2"/>
      <text x="48" y="23" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="12" letter-spacing="2" fill="#f8fafc">ROLLS</text>
      <text x="40" y="84" text-anchor="middle" font-family="Georgia, serif" font-weight="800" font-size="52" fill="url(#rr-s)">R</text>
      <text x="58" y="96" text-anchor="middle" font-family="Georgia, serif" font-weight="800" font-size="52" fill="url(#rr-s)" opacity="0.92">R</text>
      <text x="48" y="126" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="12" letter-spacing="2" fill="#f8fafc">ROYCE</text>
    </svg>`,
  },

  smart: {
    key: 'smart',
    aspect: 1.45,
    badgeBg: '#10141c',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 156 108">
      <defs>
        <linearGradient id="sm-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
        <linearGradient id="sm-y" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="144" height="96" rx="18" fill="#0e131c" stroke="#334155" stroke-width="3"/>
      <!-- Compact 'C' 아크 -->
      <path d="M84 26 A34 34 0 1 0 84 82 L75 71 A21 21 0 1 1 75 37 Z" fill="url(#sm-s)"/>
      <!-- Forward-thinking 화살표 -->
      <polygon points="88,24 134,54 88,84 102,54" fill="url(#sm-y)"/>
    </svg>`,
  },

  honda: {
    key: 'honda',
    aspect: 1.24,
    badgeBg: '#0f131a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 114">
      <defs>
        <linearGradient id="hd-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <path d="M22 14 H118 C126 14 131 20 129 29 L121 92 C119 101 113 105 104 105 H36 C27 105 21 101 19 92 L11 29 C9 20 14 14 22 14 Z" fill="#0d1118" stroke="url(#hd-s)" stroke-width="6.5"/>
      <path d="M32 24 H47 L53 60 H87 L93 24 H108 L99 95 H86 L84 72 H56 L54 95 H41 Z" fill="url(#hd-s)"/>
    </svg>`,
  },

  mazda: {
    key: 'mazda',
    aspect: 1.26,
    badgeBg: '#0f131a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 146 116">
      <defs>
        <linearGradient id="mz-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <path d="M73 10 C114 10 138 26 138 58 C138 92 114 106 73 106 C32 106 8 92 8 58 C8 26 32 10 73 10 Z" fill="#0d1118" stroke="url(#mz-s)" stroke-width="7"/>
      <path d="M18 32 C38 36 58 49 73 72 C88 49 108 36 128 32 C114 48 93 66 73 94 C53 66 32 48 18 32 Z" fill="url(#mz-s)"/>
    </svg>`,
  },

  mclaren: {
    key: 'mclaren',
    aspect: 2.35,
    badgeBg: '#0e1118',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 90">
      <defs>
        <linearGradient id="mc-o" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#fb923c"/>
          <stop offset="55%" stop-color="#f97316"/>
          <stop offset="100%" stop-color="#dc2626"/>
        </linearGradient>
      </defs>
      <path d="M18 68 C58 34 118 14 188 18 C196 19 198 25 190 32 C164 52 134 62 96 68 C126 52 146 40 156 32 C122 34 74 48 18 68 Z" fill="url(#mc-o)"/>
      <text x="86" y="76" text-anchor="middle" font-family="sans-serif" font-style="italic" font-weight="800" font-size="18" letter-spacing="2" fill="#f8fafc">McLAREN</text>
    </svg>`,
  },

  astonmartin: {
    key: 'astonmartin',
    aspect: 2.75,
    badgeBg: '#0c1218',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 248 90">
      <defs>
        <linearGradient id="am-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <!-- 좌·우 애스턴마틴 클래식 윙 -->
      <path d="M8 22 L124 22 L240 22 L222 44 L204 58 L124 72 L44 58 L26 44 Z" fill="url(#am-s)" stroke="#0f172a" stroke-width="3"/>
      <path d="M22 34 H226 M36 46 H212 M52 57 H196" stroke="#1e293b" stroke-width="2"/>
      <!-- 브리티시 레이싱 그린 중앙 플레이트 -->
      <rect x="44" y="24" width="160" height="22" rx="2" fill="#0b4d30" stroke="#e2e8f0" stroke-width="2"/>
      <text x="124" y="39" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="12.5" letter-spacing="2.2" fill="#ffffff">ASTON MARTIN</text>
    </svg>`,
  },

  bentley: {
    key: 'bentley',
    aspect: 2.75,
    badgeBg: '#0d1118',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 248 90">
      <defs>
        <linearGradient id="bt-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="55%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <!-- 좌·우 벤틀리 플라잉 윙 -->
      <path d="M10 24 C44 16 74 22 96 34 L92 60 C64 58 38 48 16 36 Z" fill="url(#bt-s)"/>
      <path d="M238 24 C204 16 174 22 152 34 L156 60 C184 58 210 48 232 36 Z" fill="url(#bt-s)"/>
      <path d="M22 33 L88 41 M28 42 L86 49 M38 50 L84 56" stroke="#1e293b" stroke-width="2"/>
      <path d="M226 33 L160 41 M220 42 L162 49 M210 50 L164 56" stroke="#1e293b" stroke-width="2"/>
      <!-- 중앙 블랙 B 타원 -->
      <ellipse cx="124" cy="46" rx="34" ry="30" fill="#0c0f16" stroke="url(#bt-s)" stroke-width="5.5"/>
      <text x="124" y="61" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="44" fill="#ffffff">B</text>
    </svg>`,
  },

  cadillac: {
    key: 'cadillac',
    aspect: 2.15,
    badgeBg: '#0f131a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 94">
      <defs>
        <linearGradient id="cd-s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <!-- 캐딜락 와이드 헤럴딕 크레스트 -->
      <path d="M18 14 L100 8 L182 14 L168 62 L100 86 L32 62 Z" fill="#111622" stroke="url(#cd-s)" stroke-width="5" stroke-linejoin="round"/>
      <rect x="34" y="20" width="46" height="18" fill="#eab308"/>
      <rect x="80" y="20" width="40" height="18" fill="#dc2626"/>
      <rect x="120" y="20" width="46" height="18" fill="#1d4ed8"/>
      <rect x="38" y="38" width="42" height="18" fill="#e2e8f0"/>
      <rect x="80" y="38" width="40" height="18" fill="#eab308"/>
      <rect x="120" y="38" width="42" height="18" fill="#0f172a"/>
      <polygon points="56,56 100,76 144,56" fill="#dc2626"/>
      <path d="M18 14 L100 8 L182 14 L168 62 L100 86 L32 62 Z" fill="none" stroke="url(#cd-s)" stroke-width="5"/>
    </svg>`,
  },

  dodge: {
    key: 'dodge',
    aspect: 2.5,
    badgeBg: '#0f131a',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 88">
      <rect x="4" y="4" width="212" height="80" rx="8" fill="#0d1118" stroke="#334155" stroke-width="2.5"/>
      <text x="82" y="57" text-anchor="middle" font-family="Arial Black, sans-serif" font-style="italic" font-weight="900" font-size="34" letter-spacing="1" fill="#f8fafc">DODGE</text>
      <!-- 시그니처 레드 더블 사선 롬버스 -->
      <polygon points="154,68 172,20 185,20 167,68" fill="#dc2626"/>
      <polygon points="176,68 194,20 207,20 189,68" fill="#dc2626"/>
    </svg>`,
  },

  rivian: {
    key: 'rivian',
    aspect: 1.0,
    badgeBg: '#0e1514',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="rv-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fde047"/>
          <stop offset="100%" stop-color="#ca8a04"/>
        </linearGradient>
      </defs>
      <!-- 리비안 4방향 나침반 다이아몬드 -->
      <polygon points="60,10 88,38 78,48 60,30 42,48 32,38" fill="url(#rv-g)"/>
      <polygon points="60,110 88,82 78,72 60,90 42,72 32,82" fill="url(#rv-g)"/>
      <polygon points="10,60 38,32 48,42 30,60 48,78 38,88" fill="url(#rv-g)"/>
      <polygon points="110,60 82,32 72,42 90,60 72,78 82,88" fill="url(#rv-g)"/>
      <polygon points="60,44 76,60 60,76 44,60" fill="#f8fafc"/>
    </svg>`,
  },

  renault: {
    key: 'renault',
    aspect: 0.84,
    badgeBg: '#0e1118',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 128">
      <defs>
        <linearGradient id="rn-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="50%" stop-color="#cbd5e1"/>
          <stop offset="100%" stop-color="#64748b"/>
        </linearGradient>
      </defs>
      <!-- 르노 인터로킹 다이아몬드 로장주 -->
      <path d="M54 8 L98 64 L54 120 L10 64 Z" fill="none" stroke="url(#rn-s)" stroke-width="9" stroke-linejoin="miter"/>
      <path d="M54 24 L84 64 L54 104 L24 64 Z" fill="none" stroke="url(#rn-s)" stroke-width="6.5" stroke-linejoin="miter"/>
      <line x1="39" y1="44" x2="69" y2="84" stroke="#0e1118" stroke-width="5"/>
    </svg>`,
  },

  levc: {
    key: 'levc',
    aspect: 2.1,
    badgeBg: '#0e1117',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 90">
      <rect x="6" y="6" width="178" height="78" rx="12" fill="#0d1118" stroke="#cbd5e1" stroke-width="4.5"/>
      <rect x="18" y="66" width="154" height="6" rx="3" fill="#f59e0b"/>
      <text x="95" y="54" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="38" letter-spacing="5" fill="#f8fafc">LEVC</text>
    </svg>`,
  },
};

export function getBrandLogoByCarId(carId: string): BrandLogoMeta {
  const key = CAR_ID_TO_BRAND_KEY[carId] ?? 'hyundai';
  return BRAND_LOGOS[key];
}
