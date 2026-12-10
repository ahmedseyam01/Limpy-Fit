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
  'w-full bg-[#0D0D0D] border border-[#262626] hover:border-[#333] focus:border-[#9CFF00] focus:ring-2 focus:ring-[#9CFF00]/15 text-white rounded-xl py-3 pr-11 text-sm outline-none transition-colors placeholder:text-gray-600';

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
    <div className="fixed inset-0 z-50 overflow-y-auto no-scrollbar bg-[#070707]">
      <div className="relative min-h-full lg:grid lg:grid-cols-2">
        {/* Coach photo: page background on phones, its own half on wide screens */}
        <div className="absolute inset-x-0 top-0 h-[72vh] lg:relative lg:h-auto lg:min-h-screen overflow-hidden" aria-hidden>
          <img
            src={COACH_PHOTOS.cover}
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-[45%_30%] lg:object-[45%_center]"
          />
          <div
            className="absolute inset-0 lg:hidden"
            style={{ background: 'linear-gradient(to bottom, rgba(7,7,7,0.55) 0%, rgba(7,7,7,0) 20%, rgba(7,7,7,0.25) 45%, rgba(7,7,7,0.92) 78%, #070707 100%)' }}
          />
          <div
            className="absolute inset-0 hidden lg:block"
            style={{
              background:
                'linear-gradient(to top, #070707 0%, rgba(7,7,7,0.9) 30%, rgba(7,7,7,0) 60%), linear-gradient(to left, rgba(7,7,7,0) 70%, #070707 100%)'
            }}
          />

          <div className="hidden lg:block absolute top-8 right-10">
            <LimbyLogo size="sm" showSubtitle={false} />
          </div>
          <div className="hidden lg:block absolute bottom-12 right-10 left-10">
            <Headline large />
            <div className="mt-8 max-w-lg">{features}</div>
          </div>
        </div>

        {/* Form column */}
        <div className="relative z-10 min-h-screen flex flex-col px-5 sm:px-8 pt-6 pb-6 lg:px-14 lg:justify-center">
          <div className="lg:hidden flex justify-center">
            <LimbyLogo size="sm" showSubtitle={false} />
          </div>
          <div className="lg:hidden flex-1 min-h-[350px] pt-5">
            <Headline />
          </div>

          <div className="w-full max-w-md mx-auto">
            <div className="rounded-3xl bg-[#101010]/85 backdrop-blur-xl border border-white/10 p-5 sm:p-7 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-white">{cfg.title}</h1>
                  <p className="mt-1 text-xs sm:text-sm text-gray-400 leading-relaxed">{cfg.subtitle}</p>
                </div>
                <span className="w-10 h-10 rounded-2xl bg-[#9CFF00] text-black flex items-center justify-center shrink-0">
                  <cfg.icon className="w-5 h-5" />
                </span>
              </div>

              <div role="tablist" aria-label="نوع الحساب" className="grid grid-cols-2 gap-1 p-1 bg-black/60 border border-white/10 rounded-2xl mb-5">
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
                      className={`py-2.5 rounded-xl text-sm font-black transition-colors flex items-center justify-center gap-2 cursor-pointer ${
                        selected ? 'bg-white text-black' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {ROLES[r].tab}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-id" className="block text-xs font-bold text-gray-300 mb-1.5">
                    {cfg.idLabel}
                  </label>
                  <div className="relative">
                    <cfg.idIcon className="w-4 h-4 text-gray-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                  <label htmlFor="login-password" className="block text-xs font-bold text-gray-300 mb-1.5">
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <cfg.passIcon className="w-4 h-4 text-gray-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-500 hover:text-white cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {role === 'trainee' && (
                    <p className="mt-1.5 text-[11px] text-gray-500">نسيت بياناتك؟ اطلبها من الكابتن بتاعك.</p>
                  )}
                </div>

                {error && (
                  <div role="alert" className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400 leading-relaxed">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#9CFF00] hover:bg-[#B4FF3D] disabled:opacity-70 text-black font-black py-3.5 rounded-2xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] shadow-[0_10px_30px_-10px_rgba(156,255,0,0.6)]"
                >
                  {loading ? (
                    <span className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" aria-label="جاري الدخول" />
                  ) : (
                    <>
                      <span>{cfg.submit}</span>
                      <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="lg:hidden mt-4">{features}</div>

            <div className="mt-6 text-center text-[10px] text-gray-500 font-mono tracking-[0.2em] uppercase space-y-1" dir="ltr">
              <p>LIMBY FIT © 2026 · All rights reserved</p>
              <p>
                Designed &amp; Developed by <span className="text-[#9CFF00] font-black normal-case tracking-normal whitespace-nowrap">Ahmed Seyam</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/** Brand headline in the same display type as the PDF cover. */
const Headline: React.FC<{ large?: boolean }> = ({ large }) => (
  <div>
    <span dir="ltr" className="block text-right text-[10px] sm:text-xs font-mono tracking-[0.4em] text-[#9CFF00] uppercase">
      Online coaching
    </span>
    <h2
      dir="ltr"
      className={`mt-2 text-right italic uppercase leading-[0.9] text-white ${large ? 'text-7xl xl:text-8xl' : 'text-[52px] sm:text-6xl'}`}
      style={{ fontFamily: "'Anton', 'Montserrat', sans-serif" }}
    >
      Fuel your
      <br />
      <span className="text-[#9CFF00]">progress</span>
    </h2>
    <p className={`mt-3 font-bold text-gray-200 ${large ? 'text-lg' : 'text-sm'}`}>أكل صح. تمرين صح. نتيجة حقيقية.</p>
  </div>
);
