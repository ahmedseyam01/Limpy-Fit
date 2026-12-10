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
  { icon: Flame, label: 'سعرات وماكروز محسوبة لكل جسم' },
  { icon: Dumbbell, label: 'جدول أكل وتمرين أسبوعي' },
  { icon: LineChart, label: 'متابعة الوزن والتقدّم' }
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

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto no-scrollbar bg-[#070707]">
      <div className="min-h-full flex flex-col lg:flex-row">
        {/* Coach visual: a banner on phones, a full-height panel on wide screens */}
        <div className="relative h-56 sm:h-72 lg:h-auto lg:min-h-screen lg:w-1/2 shrink-0 overflow-hidden">
          <img
            src={COACH_PHOTOS.cover}
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-[45%_46%] lg:object-[45%_center]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070707] via-[#070707]/40 to-[#070707]/20 lg:bg-gradient-to-l lg:from-[#070707] lg:via-[#070707]/30 lg:to-[#070707]/10" />
          <div
            className="hidden lg:block absolute inset-0"
            style={{ background: 'linear-gradient(to top, #070707 0%, rgba(7,7,7,0.94) 32%, rgba(7,7,7,0) 62%)' }}
          />

          <div className="absolute top-5 right-5 lg:top-8 lg:right-8">
            <LimbyLogo size="sm" showSubtitle={false} />
          </div>

          <div className="hidden lg:block absolute bottom-12 right-10 left-10">
            <span dir="ltr" className="block text-right text-xs font-mono tracking-[0.35em] text-[#9CFF00] uppercase">
              Online coaching
            </span>
            <h2 className="mt-3 text-4xl xl:text-5xl font-black text-white leading-tight">
              أكل صح. تمرين صح.
              <br />
              <span className="text-[#9CFF00]">نتيجة حقيقية.</span>
            </h2>
            <ul className="mt-6 space-y-3">
              {FEATURES.map(f => (
                <li key={f.label} className="flex items-center gap-3 text-sm font-bold text-gray-200">
                  <span className="w-9 h-9 rounded-xl bg-[#9CFF00]/10 border border-[#9CFF00]/30 text-[#9CFF00] flex items-center justify-center shrink-0">
                    <f.icon className="w-4 h-4" />
                  </span>
                  {f.label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Form */}
        <div className="flex-1 flex items-center justify-center px-4 sm:px-8 pb-8 -mt-10 lg:mt-0 lg:py-12 relative z-10">
          <div className="w-full max-w-md">
            <div className="bg-[#121212] border border-[#242424] rounded-3xl p-5 sm:p-8 shadow-2xl">
              <div className="mb-6">
                <h1 className="text-2xl sm:text-3xl font-black text-white">{cfg.title}</h1>
                <p className="mt-1.5 text-sm text-gray-400 leading-relaxed">{cfg.subtitle}</p>
              </div>

              <div role="tablist" aria-label="نوع الحساب" className="grid grid-cols-2 gap-1 p-1 bg-[#0A0A0A] border border-[#222] rounded-2xl mb-6">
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
                        selected ? 'bg-[#9CFF00] text-black' : 'text-gray-400 hover:text-white'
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
                  className="w-full bg-[#9CFF00] hover:bg-[#8BE600] disabled:opacity-70 text-black font-black py-3.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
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

            <div className="mt-6 text-center text-[11px] text-gray-500 font-mono tracking-widest uppercase space-y-1" dir="ltr">
              <p>LIMBY FIT © 2026 · All rights reserved</p>
              <p>
                Designed &amp; Developed by <span className="text-[#9CFF00] font-black normal-case whitespace-nowrap">Ahmed Seyam</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
