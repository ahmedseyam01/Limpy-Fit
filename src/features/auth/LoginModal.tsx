import React, { useEffect, useRef, useState } from 'react';
import { LimbyLogo } from '../../components/layout/LimbyLogo';
import { Lock, Mail, ShieldCheck, UserCheck, KeyRound, User, Eye, EyeOff, ArrowLeft, Flame, Dumbbell, LineChart } from 'lucide-react';
import { ApiError, UnauthorizedError } from '../../lib/api';
import { COACH_PHOTOS } from '../../constants';

interface LoginModalProps {
  /** Verifies credentials on the server; throws on failure. */
  onLogin: (credential: string, password: string) => Promise<void>;
}

type Role = 'admin' | 'trainee';

function loginErrorMessage(err: unknown, tab: Role): string {
  if (err instanceof UnauthorizedError) {
    return tab === 'admin'
      ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة للكابتن!'
      : 'البيانات غير صحيحة. تأكد من البريد / رقم الهاتف وكلمة المرور، أو اطلبها من الكابتن.';
  }
  if (err instanceof ApiError) return `تعذر تسجيل الدخول: ${err.message}`;
  return 'تعذر الاتصال بالسيرفر. تأكد من الإنترنت وحاول مرة أخرى.';
}

/** Per-role wording and input settings; both roles share one form. */
const ROLES: Record<
  Role,
  {
    tab: string;
    icon: React.ElementType;
    title: string;
    subtitle: string;
    idLabel: string;
    idIcon: React.ElementType;
    idType: 'email' | 'text';
    idPlaceholder: string;
    passIcon: React.ElementType;
    submit: string;
  }
> = {
  admin: {
    tab: 'الكابتن',
    icon: ShieldCheck,
    title: 'أهلاً يا كابتن',
    subtitle: 'ادخل لوحة التحكم عشان تجهّز الأنظمة وتتابع المتدربين.',
    idLabel: 'البريد الإلكتروني',
    idIcon: Mail,
    idType: 'email',
    idPlaceholder: 'coach@example.com',
    passIcon: Lock,
    submit: 'دخول لوحة التحكم'
  },
  trainee: {
    tab: 'المتدرب',
    icon: UserCheck,
    title: 'أهلاً بيك',
    subtitle: 'ادخل عشان تشوف نظامك الغذائي وجدول تمرينك وتسجّل وزنك.',
    idLabel: 'رقم الهاتف أو البريد الإلكتروني',
    idIcon: User,
    idType: 'text',
    idPlaceholder: '01xxxxxxxxx',
    passIcon: KeyRound,
    submit: 'دخول لنظامي'
  }
};

const FEATURES = [
  { icon: Flame, label: 'سعرات محسوبة لجسمك' },
  { icon: Dumbbell, label: 'جدول أكل وتمرين' },
  { icon: LineChart, label: 'متابعة التقدّم' }
];

const inputClass =
  'w-full bg-[#111111] border border-[#2a2a2a] hover:border-[#3a3a3a] focus:border-[#9CFF00] focus:ring-2 focus:ring-[#9CFF00]/15 text-white rounded-2xl py-3 [@media(max-height:700px)]:py-2.5 pr-12 text-sm outline-none transition-colors placeholder:text-gray-500';

/** Green bar + label, as in the brand style. */
const FieldLabel: React.FC<{ htmlFor: string; children: React.ReactNode }> = ({ htmlFor, children }) => (
  <label htmlFor={htmlFor} className="flex items-center gap-2 text-xs font-bold text-gray-200 mb-1.5">
    <span className="w-[3px] h-3.5 rounded-full bg-[#9CFF00]" />
    {children}
  </label>
);

/** Neon diagonal slashes used on the edges of the screen. */
const Slash: React.FC<{ className: string }> = ({ className }) => (
  <svg viewBox="0 0 100 300" preserveAspectRatio="none" className={`absolute pointer-events-none ${className}`} aria-hidden>
    <polygon points="70,0 100,0 30,300 0,300" fill="#9CFF00" />
    <polygon points="92,0 96,0 26,300 22,300" fill="#0a0a0a" />
  </svg>
);

/**
 * Frames coach-pose.jpg (896×1195) so the band from just above his head (31%) to his waist (78%)
 * fills the header, with him placed a third of the way in from the left.
 */
function coachFrame({ w, h }: { w: number; h: number }): React.CSSProperties {
  if (!w || !h) return { inset: 0, width: '100%', height: '100%', objectPosition: '39% 40%' };
  const height = h / 0.47;
  const width = Math.max(height * (896 / 1195), w);
  const left = Math.min(0, Math.max(w - width, w * 0.34 - width * 0.39));
  return { height, width, top: -height * 0.3, left, objectPosition: '39% 0' };
}

export const LoginModal: React.FC<LoginModalProps> = ({ onLogin }) => {
  const [role, setRole] = useState<Role>('admin');
  // Each role keeps what was typed in its own fields when switching tabs.
  const [fields, setFields] = useState<Record<Role, { id: string; password: string }>>({
    admin: { id: '', password: '' },
    trainee: { id: '', password: '' }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Phone header size, used to frame the coach photo from head to waist.
  const headerRef = useRef<HTMLDivElement>(null);
  const [header, setHeader] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setHeader({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const cfg = ROLES[role];
  const current = fields[role];
  const setField = (key: 'id' | 'password', value: string) =>
    setFields(f => ({ ...f, [role]: { ...f[role], [key]: value } }));

  const switchRole = (next: Role) => {
    setRole(next);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await onLogin(current.id.trim(), current.password);
    } catch (err) {
      setError(loginErrorMessage(err, role));
      setLoading(false);
    }
  };

  const form = (
    <>
      <div className="text-center mb-4 [@media(max-height:700px)]:mb-3 lg:mb-6">
        <h1 className="text-2xl sm:text-3xl font-black text-white">{cfg.title}</h1>
        <p className="mt-1 text-xs sm:text-sm text-gray-400 [@media(max-height:700px)]:hidden lg:!block">{cfg.subtitle}</p>
      </div>

      <div role="tablist" aria-label="نوع الحساب" className="grid grid-cols-2 gap-1 p-1 bg-[#111] border border-[#2a2a2a] rounded-full mb-4 [@media(max-height:700px)]:mb-3 lg:mb-5">
        {(Object.keys(ROLES) as Role[]).map(r => {
          const Icon = ROLES[r].icon;
          const selected = role === r;
          return (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => switchRole(r)}
              className={`py-2.5 rounded-full text-sm font-black transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                selected
                  ? 'bg-gradient-to-b from-[#B8FF3D] to-[#8FE600] text-black shadow-[0_0_18px_rgba(156,255,0,0.45)]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {ROLES[r].tab}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5 [@media(max-height:700px)]:space-y-2.5 lg:space-y-4">
        <div>
          <FieldLabel htmlFor="login-id">{cfg.idLabel}</FieldLabel>
          <div className="relative">
            <cfg.idIcon className="w-[18px] h-[18px] text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="login-id"
              key={`id-${role}`}
              type={cfg.idType}
              dir="ltr"
              name="username"
              value={current.id}
              onChange={e => setField('id', e.target.value)}
              required
              autoComplete="username"
              inputMode={cfg.idType === 'email' ? 'email' : 'text'}
              placeholder={cfg.idPlaceholder}
              className={`${inputClass} pl-4 text-left`}
            />
          </div>
        </div>

        <div>
          <FieldLabel htmlFor="login-password">كلمة المرور</FieldLabel>
          <div className="relative">
            <cfg.passIcon className="w-[18px] h-[18px] text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="login-password"
              key={`pw-${role}`}
              type={showPassword ? 'text' : 'password'}
              dir="ltr"
              name="password"
              value={current.password}
              onChange={e => setField('password', e.target.value)}
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className={`${inputClass} pl-12 text-left`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-400 hover:text-white cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
            </button>
          </div>
        </div>

        {error && (
          <div role="alert" className="p-3 bg-red-500/10 border border-red-500/30 rounded-2xl text-xs text-red-400 leading-relaxed">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full !mt-5 bg-gradient-to-b from-[#B8FF3D] to-[#8FE600] hover:from-[#C6FF5E] hover:to-[#9CFF00] disabled:opacity-70 text-black font-black py-3.5 [@media(max-height:700px)]:py-3 rounded-full text-base transition-colors flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.98] shadow-[0_0_28px_rgba(156,255,0,0.45)]"
        >
          {loading ? (
            <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" aria-label="جاري الدخول" />
          ) : (
            <>
              <span>{cfg.submit}</span>
              <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
            </>
          )}
        </button>
      </form>
    </>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden no-scrollbar bg-[#070707]">
      <div className="relative min-h-full flex flex-col overflow-hidden">
        <PhoneDecor />

        {/* Wide screens: coach photo behind the whole page, fading into the form side */}
        <div className="hidden lg:block absolute inset-0 pointer-events-none" aria-hidden>
          <img src={COACH_PHOTOS.cover} alt="" className="absolute left-0 top-0 h-full w-[64%] object-cover object-[50%_62%]" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(to right, rgba(7,7,7,0.35) 0%, rgba(7,7,7,0.15) 30%, rgba(7,7,7,0.75) 52%, #070707 64%), linear-gradient(to top, #070707 0%, rgba(7,7,7,0.6) 22%, rgba(7,7,7,0) 45%)'
            }}
          />
          <Slash className="-left-6 bottom-0 h-40 w-16 rotate-180" />
          <Slash className="left-[46%] -top-6 h-64 w-24" />
          <Slash className="right-0 top-0 h-48 w-16" />
        </div>

        {/* Wide screens: top bar */}
        <div className="hidden lg:flex relative items-center justify-between px-12 pt-7" dir="ltr">
          <LimbyLogo size="sm" showSubtitle={false} />
          <span className="text-xs font-mono tracking-[0.4em] text-gray-300 uppercase">
            Train <span className="text-[#9CFF00]">•</span> Track <span className="text-[#9CFF00]">•</span> Improve
          </span>
        </div>

        {/* Phones: photo header that takes whatever height the form leaves */}
        <div ref={headerRef} className="lg:hidden relative flex-1 min-h-[170px] overflow-hidden" aria-hidden>
          {/* Sized from the header height so the coach is shown from head to waist on any phone */}
          <img
            src={COACH_PHOTOS.cover}
            alt=""
            className="absolute max-w-none object-cover"
            style={coachFrame(header)}
          />
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(to bottom, rgba(7,7,7,0.3) 0%, rgba(7,7,7,0) 25%, rgba(7,7,7,0.35) 70%, #070707 98%)' }}
          />
          <div className="absolute top-4 right-4">
            <LimbyLogo size="sm" showSubtitle={false} />
          </div>
          <div className="absolute right-4 bottom-[12%]">
            <Headline />
          </div>
        </div>

        <div className="relative z-10 shrink-0 lg:flex-1 lg:flex lg:items-center lg:gap-10 lg:px-12 lg:py-6">
          {/* Form: first in RTL, so it sits on the right on wide screens */}
          <div className="relative px-6 pt-1 pb-4 lg:p-0 lg:w-[430px] xl:w-[470px] lg:shrink-0">
            <div className="relative max-w-md mx-auto lg:max-w-none">
              <div className="lg:hidden flex items-center gap-3 mb-2" dir="ltr">
                <span className="flex-1 h-px bg-gradient-to-r from-transparent to-[#9CFF00]/60" />
                <span className="text-[10px] font-mono font-bold tracking-[0.45em] text-[#9CFF00] uppercase">Online coaching</span>
                <span className="flex-1 h-px bg-gradient-to-l from-transparent to-[#9CFF00]/60" />
              </div>

              <div className="lg:rounded-3xl lg:bg-[#0d0d0d]/90 lg:border lg:border-white/10 lg:p-8 lg:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
                {form}
              </div>

              <div className="lg:hidden mt-5 [@media(max-height:700px)]:mt-3 pt-3 border-t border-[#262626] mx-4 text-center text-[10px] text-gray-300 font-mono tracking-[0.14em] uppercase space-y-1" dir="ltr">
                <p>LIMBY FIT © 2026 · All rights reserved</p>
                <p>
                  Designed &amp; Developed by <span className="text-[#9CFF00] normal-case tracking-[0.1em] whitespace-nowrap">Ahmed Seyam</span>
                </p>
              </div>
            </div>
          </div>

          {/* Wide screens: brand hero on the left */}
          <div className="hidden lg:flex flex-1 self-stretch flex-col justify-end" dir="ltr">
            <Headline large />
            <p className="mt-6 text-xs xl:text-sm font-mono tracking-[0.45em] text-gray-200 uppercase">
              Stronger <span className="text-[#9CFF00]">•</span> Healthier <span className="text-[#9CFF00]">•</span> Happier
            </p>
            <ul className="mt-7 flex gap-10" dir="rtl">
              {FEATURES.map(f => (
                <li key={f.label} className="flex flex-col items-start gap-2 text-sm font-bold text-gray-100">
                  <f.icon className="w-6 h-6 text-[#9CFF00]" />
                  {f.label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Wide screens: footer bar */}
        <div className="hidden lg:flex relative items-center justify-center gap-4 border-t border-white/10 px-12 py-4 text-[11px] font-mono tracking-[0.2em] text-gray-400 uppercase" dir="ltr">
          <span>LIMBY FIT © 2026 · All rights reserved</span>
          <span className="text-gray-600">|</span>
          <span>
            Designed &amp; Developed by <span className="text-[#9CFF00] normal-case tracking-[0.1em]">Ahmed Seyam</span>
          </span>
        </div>
      </div>
    </div>
  );
};

/** Brand headline with a neon swoosh: heavy slanted display type, silver and neon. */
const Headline: React.FC<{ large?: boolean }> = ({ large }) => (
  <div dir="ltr" className={`-rotate-[7deg] ${large ? 'origin-bottom-left text-left' : 'origin-bottom-right text-right'}`}>
    <h2
      className={`uppercase leading-[0.92] ${large ? 'text-7xl xl:text-8xl' : 'text-[42px] sm:text-[52px]'}`}
      style={{ fontFamily: "'Anton', 'Montserrat', sans-serif", transform: 'skewX(-10deg)' }}
    >
      <span className="block bg-gradient-to-b from-white via-[#e6e6e6] to-[#8f8f8f] bg-clip-text text-transparent">Fuel your</span>
      <span className={`block bg-gradient-to-b from-[#D4FF5C] via-[#A8FF0F] to-[#6FBF00] bg-clip-text text-transparent ${large ? 'pl-8' : ''}`}>
        Progress
      </span>
    </h2>
    <svg viewBox="0 0 200 14" className={`mt-1 h-3 ${large ? 'w-[75%] ml-10 h-4' : 'w-[78%] mr-2 ml-auto'}`} aria-hidden>
      <path d="M2 11 C 60 5, 130 3, 198 2 L 196 6 C 130 7, 70 10, 6 13 Z" fill="#9CFF00" />
    </svg>
  </div>
);

/** Phone-only neon bands on the sides and dumbbells in the bottom corner. */
const PhoneDecor: React.FC = () => (
  <div className="lg:hidden absolute inset-0 z-[5] pointer-events-none overflow-hidden" aria-hidden>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute left-0 top-0 w-[40%] h-[42%]">
      <defs>
        <linearGradient id="lf-band-a" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#9CFF00" stopOpacity="0.95" />
          <stop offset="0.6" stopColor="#9CFF00" stopOpacity="0.55" />
          <stop offset="1" stopColor="#9CFF00" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points="0,64 0,84 72,0 50,0" fill="url(#lf-band-a)" />
      <polygon points="0,90 0,93 78,0 76,0" fill="#9CFF00" opacity="0.8" />
      <line x1="0" y1="58" x2="48" y2="0" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="0.5" />
    </svg>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute right-0 bottom-0 w-[26%] h-[22%]">
      <defs>
        <linearGradient id="lf-band-b" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9CFF00" stopOpacity="0" />
          <stop offset="0.45" stopColor="#9CFF00" stopOpacity="0.6" />
          <stop offset="1" stopColor="#9CFF00" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <polygon points="100,8 100,34 46,100 22,100" fill="url(#lf-band-b)" />
      <polygon points="100,44 100,47 60,100 57,100" fill="#9CFF00" opacity="0.7" />
    </svg>
    <Dumbbells className="absolute -left-5 -bottom-2 w-[165px] opacity-80" />
  </div>
);

/** Two dark gym dumbbells, drawn in SVG so no extra image is downloaded. */
const Dumbbells: React.FC<{ className: string }> = ({ className }) => (
  <svg viewBox="0 0 220 150" className={className}>
    <defs>
      <linearGradient id="lf-plate" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#7a7a7a" />
        <stop offset="0.45" stopColor="#3a3a3a" />
        <stop offset="1" stopColor="#161616" />
      </linearGradient>
      <linearGradient id="lf-bar" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#d0d0d0" />
        <stop offset="0.5" stopColor="#7a7a7a" />
        <stop offset="1" stopColor="#333" />
      </linearGradient>
    </defs>
    {/* back dumbbell */}
    <g transform="translate(30 20) rotate(-18 60 40)" opacity="0.7">
      <rect x="30" y="36" width="70" height="8" rx="3" fill="url(#lf-bar)" />
      <rect x="10" y="14" width="20" height="52" rx="7" fill="url(#lf-plate)" />
      <rect x="100" y="14" width="20" height="52" rx="7" fill="url(#lf-plate)" />
    </g>
    {/* front dumbbell */}
    <g transform="translate(10 62) rotate(-12 100 40)">
      <rect x="52" y="34" width="96" height="11" rx="4" fill="url(#lf-bar)" />
      <rect x="46" y="30" width="8" height="19" rx="2" fill="#3a3a3a" />
      <rect x="146" y="30" width="8" height="19" rx="2" fill="#3a3a3a" />
      <rect x="14" y="4" width="32" height="72" rx="10" fill="url(#lf-plate)" stroke="#9CFF00" strokeOpacity="0.35" />
      <rect x="154" y="4" width="32" height="72" rx="10" fill="url(#lf-plate)" stroke="#9CFF00" strokeOpacity="0.35" />
      <rect x="20" y="12" width="4" height="56" rx="2" fill="#ffffff" opacity="0.25" />
      <rect x="160" y="12" width="4" height="56" rx="2" fill="#ffffff" opacity="0.25" />
    </g>
  </svg>
);
