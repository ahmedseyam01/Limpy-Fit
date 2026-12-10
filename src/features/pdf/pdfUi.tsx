import type React from 'react';

/** Coach photos bundled in /public/coach. Swap the files to change the PDF photos. */
export const COACH_PHOTOS = {
  cover: '/coach/coach-pose.jpg',
  welcome: '/coach/coach-flex.jpg'
} as const;

export const NEON = '#9CFF00';

export const FONT_DISPLAY = "'Anton', 'Cairo', sans-serif";
export const FONT_HAND = "'Permanent Marker', 'Cairo', cursive";
export const FONT_AR_DISPLAY = "'Lalezar', 'Cairo', sans-serif";

/** One A4 sheet (793×1122 CSS px ≈ 210×297 mm). `fixed` pages never grow past one printed page. */
export const Sheet: React.FC<{ children: React.ReactNode; fixed?: boolean; className?: string }> = ({
  children,
  fixed,
  className = ''
}) => (
  <section className={`pdf-sheet ${fixed ? 'pdf-sheet-fixed' : ''} relative overflow-hidden bg-[#0A0A0A] text-white ${className}`}>
    {children}
  </section>
);

/** Gritty dark backdrop: faint grain, diagonal hatching and a neon glow. */
export const GrungeBg: React.FC<{ glow?: 'top' | 'bottom' | 'none' }> = ({ glow = 'top' }) => (
  <div className="absolute inset-0 pointer-events-none" aria-hidden>
    <div
      className="absolute inset-0"
      style={{ background: 'radial-gradient(120% 70% at 50% 0%, #161a10 0%, #0b0b0b 55%, #070707 100%)' }}
    />
    <div
      className="absolute inset-0 opacity-[0.05]"
      style={{ backgroundImage: 'repeating-linear-gradient(135deg, #fff 0 1px, transparent 1px 14px)' }}
    />
    {glow !== 'none' && (
      <div
        className={`absolute ${glow === 'top' ? '-top-40' : '-bottom-40'} -left-24 w-[520px] h-[520px] rounded-full`}
        style={{ background: 'radial-gradient(circle, rgba(156,255,0,0.16) 0%, rgba(156,255,0,0) 70%)' }}
      />
    )}
  </div>
);

/** Rough neon paint swipe used behind headings. */
export const BrushStroke: React.FC<{ className?: string; color?: string }> = ({ className = '', color = NEON }) => (
  <svg viewBox="0 0 400 46" preserveAspectRatio="none" className={className} aria-hidden>
    <path
      d="M6 26 C40 12, 90 10, 140 13 C200 6, 260 9, 320 8 C350 7, 380 10, 396 16 L392 24 C360 22, 330 26, 300 27 C240 31, 180 30, 120 34 C80 37, 40 40, 10 38 C2 35, 2 30, 6 26 Z"
      fill={color}
    />
    <path d="M30 41 C90 38, 170 40, 250 37 L248 40 C170 43, 90 44, 32 44 Z" fill={color} opacity="0.55" />
  </svg>
);

/** Inner-page header: English display title over a brush, Arabic title beside it. */
export const PageHeader: React.FC<{ en: string; ar: string; kicker?: string; aside?: React.ReactNode }> = ({
  en,
  ar,
  kicker,
  aside
}) => (
  <header className="relative flex items-end justify-between gap-6 pb-5 border-b border-white/10">
    <div className="text-right">
      {kicker && <span className="block text-[11px] font-bold tracking-[0.3em] text-[#9CFF00] font-mono uppercase mb-1">{kicker}</span>}
      <h2 className="text-[40px] leading-none text-white" style={{ fontFamily: FONT_AR_DISPLAY }}>
        {ar}
      </h2>
      <div dir="ltr" className="mt-3 flex justify-end">
        <span
          className="block bg-[#9CFF00] text-black text-[20px] leading-none italic uppercase tracking-wide px-4 pt-1.5 pb-1"
          style={{ fontFamily: FONT_DISPLAY, clipPath: 'polygon(2% 0, 100% 6%, 98% 100%, 0 92%)' }}
        >
          {en}
        </span>
      </div>
    </div>
    {aside}
  </header>
);

export const PageFooter: React.FC<{ brand: string; page: number; total: number; instagram?: string }> = ({
  brand,
  page,
  total,
  instagram
}) => (
  <footer className="absolute bottom-0 inset-x-0 px-12 pb-6">
    <div className="h-px bg-gradient-to-l from-transparent via-[#9CFF00]/50 to-transparent mb-3" />
    <div dir="ltr" className="flex items-center justify-between text-[11px] font-mono tracking-widest uppercase text-gray-400">
      <span>
        <span className="text-white font-bold">{brand}</span> © 2026 · Designed &amp; Developed by{' '}
        <span className="text-[#9CFF00] font-bold">Ahmed Seyam</span>
      </span>
      {instagram && <span className="text-gray-400 normal-case">{instagram}</span>}
      <span>
        <span className="text-[#9CFF00] font-bold">{String(page).padStart(2, '0')}</span> / {String(total).padStart(2, '0')}
      </span>
    </div>
  </footer>
);

/** Small rounded neon icon tile. */
export const IconTile: React.FC<{ icon: React.ElementType; size?: number; solid?: boolean }> = ({ icon: Icon, size = 40, solid }) => (
  <span
    className={`inline-flex items-center justify-center rounded-xl shrink-0 ${
      solid ? 'bg-[#9CFF00] text-black' : 'bg-[#9CFF00]/10 text-[#9CFF00] border border-[#9CFF00]/30'
    }`}
    style={{ width: size, height: size }}
  >
    <Icon style={{ width: size * 0.5, height: size * 0.5 }} strokeWidth={2.2} />
  </span>
);

/** Donut chart of macro calorie shares. */
export const MacroDonut: React.FC<{ protein: number; carbs: number; fats: number; calories: number; size?: number }> = ({
  protein,
  carbs,
  fats,
  calories,
  size = 190
}) => {
  const parts = [
    { kcal: protein * 4, color: '#60A5FA' },
    { kcal: carbs * 4, color: NEON },
    { kcal: fats * 9, color: '#FBBF24' }
  ];
  const sum = parts.reduce((a, p) => a + p.kcal, 0) || 1;
  const r = 70;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
        <circle cx="90" cy="90" r={r} fill="none" stroke="#1d1d1d" strokeWidth="22" />
        {parts.map((p, i) => {
          const len = (p.kcal / sum) * c;
          const el = (
            <circle
              key={i}
              cx="90"
              cy="90"
              r={r}
              fill="none"
              stroke={p.color}
              strokeWidth="22"
              strokeDasharray={`${Math.max(0, len - 3)} ${c}`}
              strokeDashoffset={-offset}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[34px] leading-none text-white" style={{ fontFamily: FONT_DISPLAY }}>
          {calories}
        </span>
        <span className="text-[11px] font-mono tracking-widest text-gray-400 mt-1">KCAL / DAY</span>
      </div>
    </div>
  );
};
