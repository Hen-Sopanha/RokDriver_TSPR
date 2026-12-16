/* Flat illustrations and icons, drawn as inline SVG. */

const Y = '#ffd43b';
const NAVY = '#0f1738';
const WHITE = '#f4f6ff';
const WIN = '#2b3f86';

/* ---------- cars ---------- */

function SideShapes() {
  return (
    <g>
      <path
        d="M8 44 C8 36 14 34 24 33 L40 18 C43 15 47 14 52 14 H98 C104 14 108 16 112 20 L126 32 C140 33 150 36 152 42 V48 C152 50 150 52 148 52 H12 C10 52 8 50 8 48 Z"
        fill={WHITE}
      />
      <path d="M44 32 L56 19 H78 V32 Z" fill={WIN} />
      <path d="M83 32 V19 H98 C101 19 103 20 105 22 L116 32 Z" fill={WIN} />
      <rect x="146" y="38" width="6" height="5" rx="2" fill={Y} />
      <rect x="8" y="38" width="5" height="5" rx="2" fill="#ff7a6b" />
      {[42, 118].map((x) => (
        <g key={x}>
          <circle cx={x} cy="52" r="10" fill={NAVY} stroke={WHITE} strokeWidth="3" />
          <circle cx={x} cy="52" r="3" fill={WHITE} />
        </g>
      ))}
    </g>
  );
}

export function CarSide({ flip = false, style }) {
  return (
    <svg viewBox="0 0 160 64" style={{ ...style, transform: flip ? 'scaleX(-1)' : undefined }} aria-hidden="true">
      <SideShapes />
    </svg>
  );
}

export function CarFront({ style }) {
  return (
    <svg viewBox="0 0 120 90" style={style} aria-hidden="true">
      <path d="M14 56 C14 44 20 40 28 38 L36 18 C38 13 42 11 48 11 H72 C78 11 82 13 84 18 L92 38 C100 40 106 44 106 56 V70 H14 Z" fill={WHITE} />
      <path d="M40 36 L45 20 H75 L80 36 Z" fill={WIN} />
      <rect x="20" y="48" width="18" height="9" rx="4" fill={Y} />
      <rect x="82" y="48" width="18" height="9" rx="4" fill={Y} />
      <rect x="46" y="55" width="28" height="6" rx="3" fill={WIN} />
      <rect x="18" y="68" width="22" height="14" rx="5" fill={NAVY} stroke={WHITE} strokeWidth="2" />
      <rect x="80" y="68" width="22" height="14" rx="5" fill={NAVY} stroke={WHITE} strokeWidth="2" />
    </svg>
  );
}

export function CarBack({ style }) {
  return (
    <svg viewBox="0 0 120 90" style={style} aria-hidden="true">
      <path d="M14 56 C14 44 20 40 28 38 L36 18 C38 13 42 11 48 11 H72 C78 11 82 13 84 18 L92 38 C100 40 106 44 106 56 V70 H14 Z" fill={WHITE} />
      <path d="M42 35 L46 20 H74 L78 35 Z" fill={WIN} />
      <rect x="18" y="46" width="20" height="9" rx="4" fill="#ff7a6b" />
      <rect x="82" y="46" width="20" height="9" rx="4" fill="#ff7a6b" />
      <rect x="48" y="56" width="24" height="8" rx="2" fill="#dfe4f7" />
      <rect x="18" y="68" width="22" height="14" rx="5" fill={NAVY} stroke={WHITE} strokeWidth="2" />
      <rect x="80" y="68" width="22" height="14" rx="5" fill={NAVY} stroke={WHITE} strokeWidth="2" />
    </svg>
  );
}

/** Car picture for a given side name: front, back, left or right. */
export function SideCar({ side, style }) {
  if (side === 'front') return <CarFront style={style} />;
  if (side === 'back') return <CarBack style={style} />;
  return <CarSide flip={side === 'left'} style={style} />;
}

/* ---------- scooter ---------- */

export function Scooter({ style }) {
  return (
    <svg viewBox="0 0 120 100" style={style} fill="none" stroke={Y} strokeWidth="5" strokeLinecap="round" aria-hidden="true">
      <circle cx="22" cy="80" r="12" />
      <circle cx="100" cy="80" r="12" />
      <path d="M22 80 H100" />
      <path d="M100 80 L88 14" />
      <path d="M78 14 H98" />
    </svg>
  );
}

export function FoldedScooter({ style }) {
  return (
    <svg viewBox="0 0 90 36" style={style} fill="none" stroke={Y} strokeWidth="3.5" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="22" r="8" />
      <path d="M20 22 H72" />
      <path d="M72 22 L80 6" />
      <path d="M74 6 H86" />
      <circle cx="68" cy="26" r="5" />
    </svg>
  );
}

export function ScooterBoot({ out = false, style }) {
  const arrow = out ? (
    <polygon points="44,36 54,28 56,40" fill={Y} />
  ) : (
    <polygon points="133,88 125,76 140,78" fill={Y} />
  );
  return (
    <svg viewBox="0 0 320 130" style={style} aria-hidden="true">
      <g transform="translate(10,6)">
        <FoldedScooterShapes />
      </g>
      <path d={out ? 'M58 38 C95 28 118 52 130 84' : 'M56 36 C92 26 116 50 128 80'} stroke={Y} strokeWidth="3" fill="none" strokeLinecap="round" />
      {arrow}
      <g transform="translate(110,52) scale(1.45)">
        <SideShapes />
      </g>
      <path d="M118 96 L112 62" stroke={WHITE} strokeWidth="4" strokeLinecap="round" />
      <path d="M96 118 H306" stroke="#2a3875" strokeWidth="3" />
    </svg>
  );
}

function FoldedScooterShapes() {
  return (
    <g fill="none" stroke={Y} strokeWidth="3.5" strokeLinecap="round">
      <circle cx="12" cy="22" r="8" />
      <path d="M20 22 H72" />
      <path d="M72 22 L80 6" />
      <path d="M74 6 H86" />
      <circle cx="68" cy="26" r="5" />
    </g>
  );
}

/* ---------- night scene ---------- */

export function NightScene({ vehicle = 'car', style }) {
  const windows = [
    [16, 70], [28, 70], [16, 86], [60, 54], [72, 54], [60, 70], [96, 78], [108, 78], [96, 94],
  ];
  return (
    <svg viewBox="0 0 360 150" style={style} aria-hidden="true">
      <defs>
        <linearGradient id="beam" x1="0" x2="1">
          <stop offset="0" stopColor="#ffe08a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffe08a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="6" y="62" width="48" height="66" fill="#16225a" />
      <rect x="50" y="44" width="50" height="84" fill="#1a2866" />
      <rect x="92" y="70" width="40" height="58" fill="#16225a" />
      {windows.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="7" height="7" fill="#2c3d8f" />
      ))}
      {/* house */}
      <polygon points="262,78 308,40 354,78" fill="#243580" />
      <rect x="272" y="78" width="72" height="50" fill="#1b2a70" />
      <rect x="296" y="92" width="14" height="14" fill={Y} />
      <polygon points="330,128 362,128 362,138 320,138" fill="url(#beam)" opacity="0" />
      {/* road */}
      <path d="M0 136 H360" stroke="#2c3d8f" strokeWidth="3" strokeDasharray="14 12" />
      {vehicle === 'car' ? (
        <>
          <polygon points="196,108 330,86 330,132 196,128" fill="url(#beam)" />
          <g transform="translate(70,82) scale(1.45)">
            <SideShapes />
          </g>
        </>
      ) : (
        <>
          <polygon points="196,100 360,78 360,134 196,124" fill="url(#beam)" />
          <g transform="translate(120,40) scale(0.9)">
            <Scooter />
          </g>
        </>
      )}
    </svg>
  );
}

/* ---------- people ---------- */

export function Avatar({ size = 100, style }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={style} aria-hidden="true">
      <rect width="100" height="100" rx="16" fill="#2f55d4" />
      <path d="M14 100 C14 74 30 68 50 68 C70 68 86 74 86 100 Z" fill={Y} />
      <circle cx="50" cy="44" r="21" fill="#e9a15a" />
      <path d="M29 42 C28 24 42 20 52 21 C66 22 73 31 71 43 C66 36 58 34 50 34 C42 34 34 36 29 42 Z" fill="#161a2e" />
      <circle cx="43" cy="47" r="2.3" fill="#161a2e" />
      <circle cx="57" cy="47" r="2.3" fill="#161a2e" />
      <path d="M42 56 Q50 63 58 56" stroke="#161a2e" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- fake QR (looks like one, scans as nothing) ---------- */

export function FakeQR({ seed = 'x', size = 190 }) {
  const n = 25;
  let h = 0;
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => {
    h = (h * 1664525 + 1013904223) >>> 0;
    return h / 4294967296;
  };
  const finder = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
  const cells = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (finder(x, y)) continue;
      if (rnd() > 0.52) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  }
  const eye = (x, y) => (
    <g key={`${x}${y}`} transform={`translate(${x},${y})`}>
      <rect width="7" height="7" fill="#101640" />
      <rect x="1" y="1" width="5" height="5" fill="#fff" />
      <rect x="2" y="2" width="3" height="3" fill="#101640" />
    </g>
  );
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} style={{ background: '#fff', borderRadius: 12, padding: 6 }} aria-label="Sample QR code">
      <g fill="#101640">{cells}</g>
      {eye(0, 0)}
      {eye(n - 7, 0)}
      {eye(0, n - 7)}
    </svg>
  );
}

/* ---------- icons ---------- */

const ico = (path, extra = {}) =>
  function Icon({ size = 20, color = 'currentColor', style }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style} aria-hidden="true" {...extra}>
        {path}
      </svg>
    );
  };

export const IconPin = ico(
  <>
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </>,
);
export const IconHome = ico(
  <>
    <path d="M4 11l8-7 8 7" />
    <path d="M6 10v10h12V10" />
  </>,
);
export const IconCar = ico(
  <>
    <path d="M4 16v-4l2-5h12l2 5v4" />
    <path d="M3 16h18" />
    <circle cx="7.5" cy="17.5" r="1.8" />
    <circle cx="16.5" cy="17.5" r="1.8" />
  </>,
);
export const IconShield = ico(
  <>
    <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
    <path d="M9 12l2 2 4-4" />
  </>,
);
export const IconCheck = ico(<path d="M5 12.5l4.5 4.5L19 7.5" />, { strokeWidth: 2.6 });
export const IconCamera = ico(
  <>
    <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
    <circle cx="12" cy="13.5" r="3.5" />
  </>,
);
export const IconShare = ico(
  <>
    <path d="M12 15V4" />
    <path d="M8 8l4-4 4 4" />
    <path d="M5 12v8h14v-8" />
  </>,
);
export const IconBack = ico(<path d="M15 5l-7 7 7 7" />, { strokeWidth: 2.4 });
export const IconMenu = ico(
  <>
    <circle cx="12" cy="5" r="1.3" fill="currentColor" />
    <circle cx="12" cy="12" r="1.3" fill="currentColor" />
    <circle cx="12" cy="19" r="1.3" fill="currentColor" />
  </>,
);
export const IconLeft = ico(<path d="M9 14L4 9l5-5M4 9h9a6 6 0 0 1 6 6v5" />, { strokeWidth: 2.4 });
export const IconRight = ico(<path d="M15 14l5-5-5-5M20 9h-9a6 6 0 0 0-6 6v5" />, { strokeWidth: 2.4 });
export const IconStraight = ico(<path d="M12 20V5M6 11l6-6 6 6" />, { strokeWidth: 2.4 });
export const IconFlag = ico(
  <>
    <path d="M5 21V4" />
    <path d="M5 4h12l-2 4 2 4H5" />
  </>,
);

export function IconStar({ filled = false, size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? Y : 'none'} stroke={Y} strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1L3.2 9.6l6.1-.8z" />
    </svg>
  );
}
