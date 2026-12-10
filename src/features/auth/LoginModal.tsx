import React, { useState } from 'react';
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

/** Forgot-password help: there is no self-service reset, so say who resets it. */
const FORGOT_HELP: Record<Role, string> = {
  admin: 'تواصل مع مطوّر السيستم عشان يعيد تعيين كلمة مرور الكابتن.',
  trainee: 'اطلب كلمة المرور الجديدة من الكابتن بتاعك.'
};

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

export const LoginModal: React.FC<LoginModalProps> = ({ onLogin }) => {
  const [role, setRole] = useState<Role>('admin');
  // Each role keeps what was typed in its own fields when switching tabs.
  const [fields, setFields] = useState<Record<Role, { id: string; password: string }>>({
    admin: { id: '', password: '' },
    trainee: { id: '', password: '' }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const cfg = ROLES[role];
  const current = fields[role];
  const setField = (key: 'id' | 'password', value: string) =>
    setFields(f => ({ ...f, [role]: { ...f[role], [key]: value } }));

  const switchRole = (next: Role) => {
    setRole(next);
    setError('');
    setShowForgot(false);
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

  const features = (
    <ul className="grid grid-cols-3 gap-2">
      {FEATURES.map(f => (
        <li key={f.label} className="flex flex-col items-center text-center gap-1.5 rounded-2xl bg-[#0d0d0d]/70 border border-white/10 px-2 py-3">
          <f.icon className="w-4 h-4 text-[#9CFF00]" />
          <span className="text-[11px] font-bold text-gray-200 leading-snug">{f.label}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden no-scrollbar bg-[#070707]">
      <div className="relative min-h-full flex flex-col lg:grid lg:grid-cols-2 overflow-hidden">
        {/* Coach photo: a header on phones, its own half on wide screens */}
        <div className="relative h-[32vh] min-h-[170px] max-h-[340px] lg:h-auto lg:max-h-none lg:min-h-screen shrink-0 overflow-hidden" aria-hidden>
          <img
            src={COACH_PHOTOS.cover}
            alt=""
            className="absolute top-0 h-full max-w-none w-[150%] -left-[22%] object-cover object-[50%_58%] lg:w-full lg:left-0 lg:object-[45%_center]"
          />
          <div
            className="absolute inset-0 lg:hidden"
            style={{ background: 'linear-gradient(to bottom, rgba(7,7,7,0.35) 0%, rgba(7,7,7,0) 30%, rgba(7,7,7,0.55) 72%, #070707 100%)' }}
          />
          <div
            className="absolute inset-0 hidden lg:block"
            style={{
              background:
                'linear-gradient(to top, #070707 0%, rgba(7,7,7,0.85) 28%, rgba(7,7,7,0) 58%), linear-gradient(to left, rgba(7,7,7,0) 70%, #070707 100%)'
            }}
          />
          <Slash className="left-0 top-[8%] h-[85%] w-12 lg:w-20" />

          <div className="absolute top-4 right-4 lg:top-8 lg:right-10">
            <LimbyLogo size="sm" showSubtitle={false} />
          </div>
          <div className="absolute right-4 bottom-[16%] lg:hidden">
            <Headline />
          </div>
          <div className="hidden lg:block absolute bottom-12 right-10 left-10">
            <div className="flex justify-end mb-8">
              <Headline />
            </div>
            <p className="text-lg font-bold text-gray-200 mb-5">أكل صح. تمرين صح. نتيجة حقيقية.</p>
            <div className="max-w-lg">{features}</div>
          </div>
        </div>

        {/* Form */}
        <div className="relative flex-1 flex flex-col justify-center px-6 sm:px-8 pt-3 pb-4 lg:px-14 lg:py-10">
          <Slash className="-right-1 -bottom-4 h-40 w-14 lg:hidden" />
          <div className="relative w-full max-w-md mx-auto">
            <div className="flex items-center gap-3" dir="ltr">
              <span className="flex-1 h-px bg-gradient-to-r from-transparent to-[#9CFF00]/60" />
              <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-[0.45em] text-[#9CFF00] uppercase">Online coaching</span>
              <span className="flex-1 h-px bg-gradient-to-l from-transparent to-[#9CFF00]/60" />
            </div>

            <div className="text-center mt-2 mb-4 [@media(max-height:700px)]:mb-3">
              <h1 className="text-2xl sm:text-3xl font-black text-white">{cfg.title}</h1>
              <p className="mt-1 text-xs sm:text-sm text-gray-400 [@media(max-height:700px)]:hidden">{cfg.subtitle}</p>
            </div>

            <div role="tablist" aria-label="نوع الحساب" className="grid grid-cols-2 gap-1 p-1 bg-[#111] border border-[#2a2a2a] rounded-full mb-4 [@media(max-height:700px)]:mb-3">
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

            <form onSubmit={handleSubmit} className="space-y-3.5 [@media(max-height:700px)]:space-y-2.5">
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
                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowForgot(v => !v)}
                    aria-expanded={showForgot}
                    className="text-xs text-[#9CFF00] underline underline-offset-4 decoration-[#9CFF00]/50 hover:decoration-[#9CFF00] cursor-pointer"
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>
                {showForgot && <p className="mt-1 text-[11px] text-gray-400 text-left">{FORGOT_HELP[role]}</p>}
              </div>

              {error && (
                <div role="alert" className="p-3 bg-red-500/10 border border-red-500/30 rounded-2xl text-xs text-red-400 leading-relaxed">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-b from-[#B8FF3D] to-[#8FE600] hover:from-[#C6FF5E] hover:to-[#9CFF00] disabled:opacity-70 text-black font-black py-3.5 [@media(max-height:700px)]:py-3 rounded-full text-base transition-colors flex items-center justify-center gap-2.5 cursor-pointer active:scale-[0.98] shadow-[0_0_28px_rgba(156,255,0,0.45)]"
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

            <div className="mt-5 [@media(max-height:700px)]:mt-3 pt-3 border-t border-[#262626] mx-6 text-center text-[10px] text-gray-400 font-mono tracking-[0.2em] uppercase space-y-1" dir="ltr">
              <p>LIMBY FIT © 2026 · All rights reserved</p>
              <p>
                Designed &amp; Developed by <span className="text-[#9CFF00] normal-case tracking-[0.1em] whitespace-nowrap">Ahmed Seyam</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/** Tilted brand headline with a neon swoosh, in the PDF cover's display type. */
const Headline: React.FC = () => (
  <div dir="ltr" className="-rotate-6 origin-bottom-right text-right">
    <h2
      className="italic uppercase leading-[0.88] text-[40px] sm:text-5xl lg:text-6xl xl:text-7xl"
      style={{ fontFamily: "'Anton', 'Montserrat', sans-serif" }}
    >
      <span className="block bg-gradient-to-b from-white to-[#b5b5b5] bg-clip-text text-transparent">Fuel your</span>
      <span className="block bg-gradient-to-b from-[#C6FF4D] to-[#7ACC00] bg-clip-text text-transparent pr-1">Progress</span>
    </h2>
    <svg viewBox="0 0 200 14" className="mt-1 mr-1 ml-auto w-[80%] h-3 lg:h-4" aria-hidden>
      <path d="M2 11 C 60 5, 130 3, 198 2 L 196 6 C 130 7, 70 10, 6 13 Z" fill="#9CFF00" />
    </svg>
  </div>
);
