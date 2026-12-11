import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, UserPlus, Sparkles, Copy, Check } from 'lucide-react';
import type { Trainee, Goal, ActivityLevel, Gender } from '../../types/nutrition';
import { computeTraineeNutritionStats } from '../../utils/calculator';
import { ACTIVITY_OPTIONS, CREDENTIALS_EMAIL_DOMAIN, DEFAULT_TRAINEE_PASSWORD, GOAL_OPTIONS } from '../../constants';
import { copyToClipboard, normalizePhone } from '../../utils/trainee';
import { todayIso } from '../../utils/date';

const DEFAULT_WORKOUT_DAYS = 4;

// Body numbers start empty for a new trainee: nothing is calculated until the coach enters them.
const DEFAULTS = { gender: 'male', goal: 'fat_loss', activityLevel: 'heavy' } as const;

/** Phone digits without leading zeros, so "+20 100…" and "0100…" compare equal. */
const phoneKey = (phone: string) => normalizePhone(phone).replace(/^0+/, '');

/** Accepted ranges for the body numbers; outside them the formulas give nonsense. */
const BODY_RANGES = {
  age: { min: 12, max: 90 },
  height: { min: 120, max: 230 },
  weight: { min: 30, max: 250 }
} as const;

const toNumberOrEmpty = (value: string): number | '' => (value === '' ? '' : Math.max(0, Number(value) || 0));

const generatePassword = () => `fit${Math.floor(1000 + Math.random() * 9000)}`;

/** Small "copy" button shown inside the credential inputs. */
function CopyButton({ value, title }: { value: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleCopy = async () => {
    if (!value || !(await copyToClipboard(value))) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="absolute left-2.5 bg-[#222] hover:bg-[#333] text-[#9CFF00] px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
      title={title}
    >
      {copied ? <Check className="w-3 h-3 text-[#9CFF00]" /> : <Copy className="w-3 h-3" />}
      <span>{copied ? 'تم!' : 'نسخ'}</span>
    </button>
  );
}

interface TraineeFormModalProps {
  isOpen: boolean;
  /** When set, the form edits this trainee instead of creating a new one. */
  trainee?: Trainee | null;
  /** All other trainees: their emails and phones must not be reused (login would match the wrong person). */
  otherTrainees: Trainee[];
  onClose: () => void;
  onSubmit: (trainee: Trainee) => void;
}

export const TraineeFormModal: React.FC<TraineeFormModalProps> = ({ isOpen, trainee, otherTrainees, onClose, onSubmit }) => {
  const isEdit = !!trainee;
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState<number | ''>('');
  const [gender, setGender] = useState<Gender>(DEFAULTS.gender);
  const [height, setHeight] = useState<number | ''>('');
  const [weight, setWeight] = useState<number | ''>('');
  const [goal, setGoal] = useState<Goal>(DEFAULTS.goal);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(DEFAULTS.activityLevel);
  const [notes, setNotes] = useState('');
  const [targetWeight, setTargetWeight] = useState<number | ''>('');
  const [workoutDays, setWorkoutDays] = useState<number | ''>(DEFAULT_WORKOUT_DAYS);
  const [bodyFat, setBodyFat] = useState<number | ''>('');
  const [waistCm, setWaistCm] = useState<number | ''>('');
  const [neckCm, setNeckCm] = useState<number | ''>('');
  const [hipCm, setHipCm] = useState<number | ''>('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isManualEmail, setIsManualEmail] = useState(false);
  const [isManualPassword, setIsManualPassword] = useState(false);
  const [formError, setFormError] = useState('');

  // Fill the form each time it opens: the trainee's data when editing, defaults when adding.
  useEffect(() => {
    if (!isOpen) return;
    setName(trainee?.name ?? '');
    setPhone(trainee?.phone ?? '');
    setAge(trainee?.age ?? '');
    setGender(trainee?.gender ?? DEFAULTS.gender);
    setHeight(trainee?.height ?? '');
    setWeight(trainee?.weight ?? '');
    setGoal(trainee?.goal ?? DEFAULTS.goal);
    setActivityLevel(trainee?.activityLevel ?? DEFAULTS.activityLevel);
    setNotes(trainee?.notes ?? '');
    setTargetWeight(trainee?.targetWeight ?? '');
    setWorkoutDays(trainee?.workoutDays ?? DEFAULT_WORKOUT_DAYS);
    setBodyFat(trainee?.bodyFatPercentage ?? '');
    setWaistCm(trainee?.waistCm ?? '');
    setNeckCm(trainee?.neckCm ?? '');
    setHipCm(trainee?.hipCm ?? '');
    setEmail(trainee?.email ?? '');
    setPassword(trainee?.password ?? '');
    setIsManualEmail(!!trainee);
    setIsManualPassword(!!trainee);
    setFormError('');
  }, [isOpen, trainee]);

  // Lock background body scroll while the modal is open
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, [isOpen]);

  const usedEmails = useMemo(
    () => new Set(otherTrainees.map(t => t.email?.trim().toLowerCase()).filter(Boolean)),
    [otherTrainees]
  );
  const usedPhones = useMemo(
    () => new Set(otherTrainees.map(t => phoneKey(t.phone || '')).filter(p => p.length >= 8)),
    [otherTrainees]
  );

  // Login email from the name (Latin letters) or "user", plus a number that no other trainee has.
  const generateUniqueEmail = (rawName: string): string => {
    if (!rawName.trim()) return '';
    const cleanLatin = rawName.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const base = cleanLatin.length >= 2 ? cleanLatin : 'user';
    for (let attempt = 0; attempt < 50; attempt++) {
      const candidate = `${base}${Math.floor(100 + Math.random() * 900)}@${CREDENTIALS_EMAIL_DOMAIN}`;
      if (!usedEmails.has(candidate)) return candidate;
    }
    return `${base}${Date.now().toString().slice(-6)}@${CREDENTIALS_EMAIL_DOMAIN}`;
  };

  // Auto-generate credentials based on name
  const handleNameChange = (val: string) => {
    setName(val);
    const hasName = !!val.trim();
    if (!isManualEmail) setEmail(hasName ? generateUniqueEmail(val) : '');
    if (!isManualPassword && (!hasName || !password)) setPassword(hasName ? generatePassword() : '');
  };

  const handleRegenerateCredentials = () => {
    setIsManualEmail(false);
    setIsManualPassword(false);
    setEmail(generateUniqueEmail(name));
    setPassword(generatePassword());
  };

  if (!isOpen) return null;

  // Live nutrition preview (also the base of the saved record).
  const tempTrainee: Trainee = {
    id: 'temp',
    name: name.trim() || 'متدرب جديد',
    phone: phone.trim(),
    email: email.trim(),
    password: password || DEFAULT_TRAINEE_PASSWORD,
    age: Number(age),
    gender,
    height: Number(height),
    weight: Number(weight),
    targetWeight: Number(targetWeight) || undefined,
    goal,
    activityLevel,
    workoutDays: Math.min(7, Number(workoutDays) || 0),
    bodyFatPercentage: Number(bodyFat) || undefined,
    waistCm: Number(waistCm) || undefined,
    neckCm: Number(neckCm) || undefined,
    hipCm: gender === 'female' ? Number(hipCm) || undefined : undefined,
    notes,
    createdAt: todayIso(),
    progressLogs: []
  };

  // Only calculate once age, height and weight are all entered and within the input ranges.
  const bodyFields = [
    { key: 'age', label: 'السن', unit: 'سنة', value: age, ...BODY_RANGES.age },
    { key: 'height', label: 'الطول', unit: 'سم', value: height, ...BODY_RANGES.height },
    { key: 'weight', label: 'الوزن', unit: 'كجم', value: weight, ...BODY_RANGES.weight }
  ] as const;
  const outOfRange = bodyFields.filter(f => f.value !== '' && (f.value < f.min || f.value > f.max));
  const missing = bodyFields.filter(f => f.value === '');
  const invalid = (key: keyof typeof BODY_RANGES) => outOfRange.some(f => f.key === key);
  const stats = missing.length === 0 && outOfRange.length === 0 ? computeTraineeNutritionStats(tempTrainee) : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const finalEmail = (email || generateUniqueEmail(name)).trim();
    if (usedEmails.has(finalEmail.toLowerCase())) {
      setFormError('البريد ده مستخدم لمتدرب تاني. غيّره أو دوس "إعادة توليد".');
      return;
    }
    const myPhone = phoneKey(phone);
    if (myPhone.length >= 8 && [...usedPhones].some(p => p.endsWith(myPhone) || myPhone.endsWith(p))) {
      setFormError('رقم الهاتف ده مسجل لمتدرب تاني.');
      return;
    }
    setFormError('');
    const finalPassword = password || generatePassword();

    const record: Trainee = isEdit
      ? {
          ...trainee,
          ...tempTrainee,
          id: trainee.id,
          createdAt: trainee.createdAt,
          progressLogs: trainee.progressLogs,
          email: finalEmail,
          password: finalPassword
        }
      : {
          ...tempTrainee,
          id: `tr-${Date.now()}`,
          email: finalEmail,
          password: finalPassword,
          progressLogs: [{ id: `p-${Date.now()}`, date: todayIso(), weight: Number(weight) }]
        };

    onSubmit(record);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2.5 sm:p-5 overscroll-none">
      <div className="bg-[#161616] border border-[#2A2A2A] rounded-3xl w-full max-w-2xl max-h-[85vh] sm:max-h-[90vh] flex flex-col shadow-2xl relative overflow-hidden my-auto">
        
        {/* Top Header Bar */}
        <div className="shrink-0 bg-[#161616] px-4 sm:px-6 py-3.5 border-b border-[#262626] flex items-center justify-between gap-2 rounded-t-3xl z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#9CFF00] text-black flex items-center justify-center font-black shrink-0 shadow-[0_0_10px_rgba(156,255,0,0.3)]">
              <UserPlus className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-base font-black text-white leading-tight truncate">{isEdit ? 'تعديل بيانات المتدرب' : 'إضافة متدرب جديد'}</h2>
              <p className="text-[11px] sm:text-[11px] text-gray-400 truncate">توليد النظام الغذائي وبيانات الدخول تلقائياً</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="bg-[#222222] hover:bg-red-500/20 text-gray-300 hover:text-red-400 border border-[#333333] hover:border-red-500/40 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 active:scale-95"
            title="إغلاق النافذة"
          >
            <X className="w-3.5 h-3.5 text-red-400" />
            <span>إغلاق</span>
          </button>
        </div>

        {/* Modal Scrollable Body Content (Direct scroll inside modal) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 touch-pan-y overscroll-contain no-scrollbar">

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          {/* Section 1: Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1">اسم المتدرب بالكامل *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="مثال: محمود عبد الله"
                className="w-full bg-[#0A0A0A] border border-[#2A2A2A] focus:border-[#9CFF00] text-white rounded-xl py-2 px-3 text-xs outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1">رقم الهاتف / الواتساب *</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+20 100 000 0000"
                className="w-full bg-[#0A0A0A] border border-[#2A2A2A] focus:border-[#9CFF00] text-white rounded-xl py-2 px-3 text-xs outline-none font-mono"
              />
            </div>
          </div>

          {/* Section 1.5: Auto-Generated User Credentials Box */}
          <div className="bg-[#0A0A0A] border border-[#9CFF00]/30 rounded-2xl p-3 sm:p-4 space-y-2.5 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1.5">
              <span className="text-xs font-bold text-[#9CFF00] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>بيانات دخول المتدرب (توليد أوتوماتيكي)</span>
              </span>
              <button
                type="button"
                onClick={handleRegenerateCredentials}
                className="text-[11px] bg-[#222] hover:bg-[#333] text-gray-300 px-2 py-0.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer self-end sm:self-auto"
              >
                <span>إعادة توليد 🔄</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-400 mb-1">البريد الإلكتروني للدخول *</label>
                <div className="relative flex items-center">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setIsManualEmail(true);
                    }}
                    placeholder={`user@${CREDENTIALS_EMAIL_DOMAIN}`}
                    className="w-full bg-[#141414] border border-[#262626] focus:border-[#9CFF00] text-[#9CFF00] rounded-xl py-2 pr-3 pl-10 text-xs outline-none font-mono"
                  />
                  <CopyButton value={email} title="نسخ البريد الإلكتروني" />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-400 mb-1">كلمة المرور (Passcode) *</label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setIsManualPassword(true);
                    }}
                    placeholder={DEFAULT_TRAINEE_PASSWORD}
                    className="w-full bg-[#141414] border border-[#262626] focus:border-[#9CFF00] text-white rounded-xl py-2 pr-3 pl-10 text-xs outline-none font-mono font-bold"
                  />
                  <CopyButton value={password} title="نسخ كلمة المرور" />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Body Measurements */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">السن (سنة) *</label>
              <input
                type="number"
                required
                min="12"
                max="90"
                value={age || ''}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setAge(toNumberOrEmpty(e.target.value))}
                className={`w-full bg-[#0A0A0A] border border-[#2A2A2A] focus:border-[#9CFF00] text-white rounded-xl py-2.5 px-3 text-xs outline-none text-center font-bold ${invalid('age') ? '!border-red-500/70 !text-red-400' : ''}`}
              />
              {invalid('age') && (
                <span className="mt-1 block text-center text-[10px] font-bold text-red-400">
                  من {BODY_RANGES.age.min} لـ {BODY_RANGES.age.max}
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">النوع (Gender) *</label>
              <select
                value={gender}
                required
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full bg-[#0A0A0A] border border-[#2A2A2A] focus:border-[#9CFF00] text-white rounded-xl py-2.5 px-2 text-xs outline-none font-bold"
              >
                <option value="male">ذكر (Male)</option>
                <option value="female">أنثى (Female)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">الطول (سم) *</label>
              <input
                type="number"
                required
                min="120"
                max="230"
                value={height || ''}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setHeight(toNumberOrEmpty(e.target.value))}
                className={`w-full bg-[#0A0A0A] border border-[#2A2A2A] focus:border-[#9CFF00] text-white rounded-xl py-2.5 px-3 text-xs outline-none text-center font-bold ${invalid('height') ? '!border-red-500/70 !text-red-400' : ''}`}
              />
              {invalid('height') && (
                <span className="mt-1 block text-center text-[10px] font-bold text-red-400">
                  من {BODY_RANGES.height.min} لـ {BODY_RANGES.height.max}
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">الوزن الحالي (كجم) *</label>
              <input
                type="number"
                required
                min="30"
                max="250"
                value={weight || ''}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setWeight(toNumberOrEmpty(e.target.value))}
                className={`w-full bg-[#0A0A0A] border border-[#2A2A2A] focus:border-[#9CFF00] text-white rounded-xl py-2.5 px-3 text-xs outline-none text-center font-bold text-[#9CFF00] ${invalid('weight') ? '!border-red-500/70 !text-red-400' : ''}`}
              />
              {invalid('weight') && (
                <span className="mt-1 block text-center text-[10px] font-bold text-red-400">
                  من {BODY_RANGES.weight.min} لـ {BODY_RANGES.weight.max}
                </span>
              )}
            </div>
          </div>

          {/* Section 2.5: Goal weight, training days & optional body measurements (used in the PDF report) */}
          <div className="bg-[#0A0A0A] border border-[#262626] rounded-2xl p-3 sm:p-4 space-y-3">
            <span className="text-xs font-bold text-[#9CFF00] block">قياسات إضافية لتقرير الـ PDF</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {([
                ['الوزن المستهدف (كجم)', targetWeight, setTargetWeight, '30', '250'],
                ['أيام التمرين في الأسبوع', workoutDays, setWorkoutDays, '0', '7'],
                ['نسبة الدهون % (لو متقاسة)', bodyFat, setBodyFat, '3', '70'],
                ['محيط الوسط (سم)', waistCm, setWaistCm, '40', '200'],
                ['محيط الرقبة (سم)', neckCm, setNeckCm, '20', '70'],
                ...(gender === 'female' ? [['محيط الأرداف (سم)', hipCm, setHipCm, '50', '200'] as const] : [])
              ] as const).map(([label, value, setter, min, max]) => (
                <div key={label}>
                  <label className="block text-[11px] font-bold text-gray-400 mb-1">{label}</label>
                  <input
                    type="number"
                    min={min}
                    max={max}
                    step="any"
                    inputMode="decimal"
                    value={value}
                    placeholder="—"
                    onFocus={(e) => e.target.select()}
                    onChange={(e) => setter(toNumberOrEmpty(e.target.value))}
                    className="w-full bg-[#141414] border border-[#262626] focus:border-[#9CFF00] text-white rounded-xl py-2 px-3 text-xs outline-none text-center font-bold"
                  />
                </div>
              ))}
            </div>
            <p className="text-[11px] text-gray-500 leading-relaxed">
              لو نسبة الدهون مش متقاسة، التقرير بيحسبها من مقاسات الوسط والرقبة{gender === 'female' ? ' والأرداف' : ''} (معادلة U.S. Navy)، ولو مفيش مقاسات بيقدّرها من الطول والوزن والسن.
            </p>
          </div>

          {/* Section 3: Goal & Activity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">الهدف التغذوي (Goal) *</label>
              <select
                value={goal}
                required
                onChange={(e) => setGoal(e.target.value as Goal)}
                className="w-full bg-[#0A0A0A] border border-[#2A2A2A] focus:border-[#9CFF00] text-white rounded-xl py-2.5 px-3 text-xs outline-none font-bold"
              >
                {GOAL_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-300 mb-1.5">مستوى النشاط (Activity Level) *</label>
              <select
                value={activityLevel}
                required
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                className="w-full bg-[#0A0A0A] border border-[#2A2A2A] focus:border-[#9CFF00] text-white rounded-xl py-2.5 px-3 text-xs outline-none font-bold"
              >
                {ACTIVITY_OPTIONS.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Calorie & Macro Calculation Card */}
          <div className="bg-[#0D0D0D] border border-[#9CFF00]/40 rounded-2xl p-4 relative overflow-hidden shadow-[0_0_20px_rgba(156,255,0,0.1)]">
            <div className="flex items-center justify-between mb-3 border-b border-[#222222] pb-2">
              <span className="text-xs font-bold text-[#9CFF00] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                الحساب التلقائي المباشر (Calculated Targets)
              </span>
              <span className="text-[11px] text-gray-400 font-mono">Mifflin-St Jeor Formula</span>
            </div>

            {stats ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="bg-[#161616] p-2.5 rounded-xl border border-[#262626]">
                  <span className="text-[11px] text-gray-400 block">احتياج السعرات</span>
                  <span dir="ltr" className="text-lg font-black text-[#9CFF00] block">{stats.targetCalories} kcal</span>
                  <span className="text-[10px] text-gray-500 block">TDEE: {stats.tdee}</span>
                </div>

                <div className="bg-[#161616] p-2.5 rounded-xl border border-[#262626]">
                  <span className="text-[11px] text-gray-400 block">البروتين اليومي</span>
                  <span className="text-lg font-black text-white">{stats.macros.proteinGrams}g</span>
                  <span className="text-[10px] text-blue-400 block">{stats.macros.proteinRatio}g / kg</span>
                </div>

                <div className="bg-[#161616] p-2.5 rounded-xl border border-[#262626]">
                  <span className="text-[11px] text-gray-400 block">النشويات (Carbs)</span>
                  <span className="text-lg font-black text-white">{stats.macros.carbsGrams}g</span>
                  <span className="text-[10px] text-emerald-400 block">طاقة التمرين</span>
                </div>

                <div className="bg-[#161616] p-2.5 rounded-xl border border-[#262626]">
                  <span className="text-[11px] text-gray-400 block">الدهون الصحّية</span>
                  <span className="text-lg font-black text-white">{stats.macros.fatsGrams}g</span>
                  <span className="text-[10px] text-amber-400 block">الهرمونات</span>
                </div>
              </div>
            ) : (
              <div className="py-3 text-center">
                {outOfRange.length > 0 ? (
                  <>
                    <p className="text-xs font-bold text-red-400">الأرقام دي مش منطقية، راجعها عشان نحسب:</p>
                    <div className="mt-2.5 flex flex-wrap justify-center gap-2">
                      {outOfRange.map(f => (
                        <span key={f.key} className="rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px] text-red-300">
                          {f.label} <b dir="ltr">{f.value}</b> {f.unit} · المسموح {f.min}–{f.max}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-gray-400">
                    دخّل {missing.map(f => f.label).join(' و')} عشان نحسب السعرات والماكروز.
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1.5">ملاحظات الكابتن عن المتدرب (اختياري)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: يعاني من حساسية ألبان، يفضل 5 وجبات يومياً... (يمكن تركها فارغة)"
              className="w-full bg-[#0A0A0A] border border-[#2A2A2A] focus:border-[#9CFF00] text-white rounded-xl py-2 px-3 text-xs outline-none resize-none"
            />
          </div>

          {formError && (
            <div role="alert" className="p-2.5 bg-red-500/10 border border-red-500/30 rounded-xl text-xs text-red-400">
              {formError}
            </div>
          )}

          {/* Submit Action Footer */}
          <div className="pt-4 border-t border-[#262626] flex items-center justify-end gap-3 mt-6 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 sm:px-5 py-2.5 rounded-xl bg-[#262626] hover:bg-[#333333] text-gray-300 text-xs font-bold transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 sm:px-6 py-3 rounded-xl bg-[#9CFF00] hover:bg-[#8BE600] text-black text-xs sm:text-sm font-black shadow-[0_0_20px_rgba(156,255,0,0.35)] transition-all cursor-pointer flex items-center gap-2 active:scale-95"
            >
              <UserPlus className="w-4 h-4 stroke-[2.5]" />
              <span>{isEdit ? 'حفظ التعديلات 💾' : 'حفظ المتدرب وإنشاء النظام 🦾'}</span>
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  );
};
