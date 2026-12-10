import type React from 'react';
import type { CoachProfile, DaySchedule, DietPlan, Meal, MealType, Trainee } from '../../types/nutrition';
import { goalLabel } from '../../constants';
import { ACTIVITY_MULTIPLIERS } from '../../utils/calculator';
import { isFreeTextItem } from '../../utils/plan';
import {
  bmiOf, bodyCompositionOf, dayNumbers, energyReport, fiberGrams, healthyWeightRange, hydrationOf, mealGapHours, mealNumbers,
  mealTimes, INTENSITY_MET, recommendedSleep, recommendedWaterLiters, sessionNumbers, sleepOf, type MealNumbers
} from '../../utils/bodyMetrics';
import { LimbyLogo } from '../../components/layout/LimbyLogo';
import {
  Activity, Apple, Ban, BedDouble, CalendarCheck, Camera, ClipboardCheck, Clock, Coffee, Droplets, Dumbbell,
  Flame, HeartPulse, Instagram, MessageCircle, Moon, NotebookPen, Phone, Pill, Quote, Ruler, Salad, Scale, Target,
  Timer, Trophy, TrendingUp, UtensilsCrossed, Zap
} from 'lucide-react';
import {
  BrushStroke, COACH_PHOTOS, FONT_AR_DISPLAY, FONT_DISPLAY, FONT_HAND, GrungeBg, IconTile, MacroDonut, PageFooter,
  PageHeader, Sheet
} from './pdfUi';

export interface PdfContext {
  trainee: Trainee;
  plan: DietPlan;
  coach: CoachProfile;
  days: DaySchedule[];
  total: number;
}

type PageProps = PdfContext & { page: number };

const round = (n: number) => Math.round(n || 0);
const round1 = (n: number) => Math.round(n * 10) / 10;
const hasWorkoutPlan = (days: DaySchedule[]) => days.some(d => (d.exercises?.length ?? 0) > 0);

const ACTIVITY_SHORT: Record<Trainee['activityLevel'], string> = {
  sedentary: 'خامل',
  light: 'نشاط خفيف',
  moderate: 'نشاط متوسط',
  heavy: 'نشاط عالي',
  athlete: 'رياضي محترف'
};

const MEAL_ICONS: Record<MealType, React.ElementType> = {
  breakfast: Coffee,
  snack_1: Apple,
  lunch: UtensilsCrossed,
  pre_workout: Zap,
  post_workout: Dumbbell,
  dinner: Moon,
  snack_2: Apple
};

/** "3. وجبة الغداء" → "وجبة الغداء" (the number is drawn separately). */
const cleanMealTitle = (title: string) => title.replace(/^\s*\d+\s*[.\-)]\s*/, '');

/** Plain goal label without the emoji the app adds. */
const plainGoal = (goal: Trainee['goal']) => goalLabel(goal).replace(/[^\p{L}\p{N}\s]/gu, '').trim();

/* ============================== 1. COVER ============================== */

export const CoverPage: React.FC<PageProps> = ({ trainee, plan, coach, days }) => {
  const cover = energyReport(trainee, plan);
  const features = [
    { icon: Flame, en: 'Custom Calories', ar: 'سعرات محسوبة لجسمك' },
    { icon: Target, en: 'Macro Targets', ar: 'بروتين · كارب · دهون' },
    { icon: UtensilsCrossed, en: '7-Day Meal Plan', ar: 'جدول وجبات أسبوع كامل' },
    ...(hasWorkoutPlan(days) ? [{ icon: Dumbbell, en: 'Training Split', ar: 'جدول تمارين أسبوعي' }] : []),
    { icon: Droplets, en: 'Hydration & Recovery', ar: 'مياه ونوم واستشفاء' },
    { icon: TrendingUp, en: 'Progress Tracking', ar: 'متابعة أسبوعية للنتائج' }
  ];

  return (
    <Sheet fixed>
      <GrungeBg glow="bottom" />
      {/* Coach photo on the left, fading into the page */}
      <div className="absolute left-0 top-0 h-full w-[66%]">
        <img src={COACH_PHOTOS.cover} alt="" className="w-full h-full object-cover object-[42%_center]" />
        <div className="absolute inset-0 bg-gradient-to-l from-[#0A0A0A] via-[#0A0A0A]/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-transparent to-[#0A0A0A]/60" />
      </div>

      {/* Top-left brand */}
      <div className="absolute top-10 left-10">
        <LimbyLogo size="md" showSubtitle />
      </div>

      {/* Vertical hand-written slogan */}
      <div
        dir="ltr"
        className="absolute left-6 bottom-32 origin-bottom-left -rotate-90 text-[20px] text-[#9CFF00]/80 whitespace-nowrap"
        style={{ fontFamily: FONT_HAND }}
      >
        Better food · Bigger results
      </div>

      {/* Right column */}
      <div className="absolute right-12 top-12 bottom-12 w-[340px] flex flex-col">
        <div dir="ltr" className="text-right font-mono text-[11px] tracking-[0.35em] text-gray-300 uppercase">
          Online coaching
          <span className="block text-[11px] tracking-[0.4em] text-[#9CFF00] mt-1">nutrition · training · results</span>
        </div>

        <div dir="ltr" className="mt-16 text-right">
          <div
            className="text-[92px] leading-[0.9] italic uppercase text-transparent"
            style={{ fontFamily: FONT_DISPLAY, WebkitTextStroke: '2px #ffffff', transform: 'skewY(-6deg)' }}
          >
            Nutrition
          </div>
          <div className="relative inline-block" style={{ transform: 'skewY(-6deg)' }}>
            <BrushStroke className="absolute -left-6 -right-4 top-8 h-[70px] w-[calc(100%+40px)] opacity-90" />
            <span
              className="relative block text-[150px] leading-[0.95] italic uppercase text-white"
              style={{ fontFamily: FONT_DISPLAY, textShadow: '0 6px 30px rgba(0,0,0,0.6)' }}
            >
              Plan
            </span>
          </div>
          <div className="mt-6 text-[22px] text-[#9CFF00]" style={{ fontFamily: FONT_HAND }}>
            by {coach.name}
          </div>
        </div>

        <ul className="mt-10 space-y-3.5">
          {features.map(f => (
            <li key={f.en} className="flex items-center justify-end gap-3">
              <div className="text-right">
                <span dir="ltr" className="block text-[13px] italic uppercase tracking-wide text-white" style={{ fontFamily: FONT_DISPLAY }}>
                  {f.en}
                </span>
                <span className="block text-[11px] text-gray-400 font-semibold">{f.ar}</span>
              </div>
              <IconTile icon={f.icon} size={38} />
            </li>
          ))}
        </ul>

        <div className="mt-auto rounded-2xl border border-[#9CFF00]/50 bg-[#0A0A0A]/90 overflow-hidden">
          <div className="flex items-stretch">
            <div className="w-1.5 bg-[#9CFF00]" />
            <div className="flex-1 p-4 text-right">
              <span className="block text-[12px] text-[#9CFF00] font-black">مُعد خصيصاً لـ</span>
              <span className="block text-[38px] leading-[1.15] text-white" style={{ fontFamily: FONT_AR_DISPLAY }}>
                {trainee.name}
              </span>
              <span className="block text-[13px] text-gray-200 font-bold">{plainGoal(trainee.goal)}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 border-t border-white/10 text-center">
            {[
              { v: `${plan.targetMacros.calories}`, l: 'kcal / يوم' },
              { v: `${trainee.weight}${trainee.targetWeight ? ` → ${trainee.targetWeight}` : ''}`, l: 'kg' },
              { v: cover.weeksToTarget ? `${cover.weeksToTarget}` : `${round(plan.targetMacros.proteinGrams)}g`, l: cover.weeksToTarget ? 'أسبوع للهدف' : 'بروتين / يوم' }
            ].map((x, i) => (
              <div key={i} className={`py-2.5 ${i ? 'border-r border-white/10' : ''}`}>
                <span dir="ltr" className="block text-[20px] leading-none text-white" style={{ fontFamily: FONT_DISPLAY }}>{x.v}</span>
                <span className="block text-[11px] text-gray-300 font-bold mt-1">{x.l}</span>
              </div>
            ))}
          </div>
          <div dir="ltr" className="flex items-center justify-between px-4 py-2 bg-[#9CFF00] text-black font-mono text-[11px] font-black tracking-widest uppercase">
            <span>{plan.createdAt}</span>
            <span>{coach.brandName}</span>
          </div>
        </div>
      </div>

      <div
        dir="ltr"
        className="absolute bottom-10 left-12 text-[13px] font-mono tracking-[0.45em] uppercase text-white/70"
      >
        Discipline <span className="text-[#9CFF00]">builds</span> freedom
      </div>
    </Sheet>
  );
};

/* ============================== 2. WELCOME ============================== */

export const WelcomePage: React.FC<PageProps> = ({ trainee, plan, coach, days, page, total }) => {
  const target = trainee.targetWeight;
  const diff = target ? round((target - trainee.weight) * 10) / 10 : null;
  const energy = energyReport(trainee, plan);
  const journey = [
    { icon: Scale, label: 'وزنك الحالي', value: `${trainee.weight} كجم` },
    ...(target ? [{ icon: Target, label: 'الوزن المستهدف', value: `${target} كجم` }] : []),
    ...(diff !== null && diff !== 0
      ? [{ icon: TrendingUp, label: diff > 0 ? 'زيادة مطلوبة' : 'نزول مطلوب', value: `${Math.abs(diff)} كجم` }]
      : []),
    ...(energy.weeklyChangeKg
      ? [{ icon: Activity, label: 'المعدل المتوقع', value: `${energy.weeklyChangeKg > 0 ? '+' : ''}${energy.weeklyChangeKg} كجم / أسبوع` }]
      : []),
    ...(energy.weeksToTarget ? [{ icon: CalendarCheck, label: 'الوصول للهدف', value: `≈ ${energy.weeksToTarget} أسبوع` }] : []),
    { icon: Trophy, label: 'الهدف', value: plainGoal(trainee.goal) },
    { icon: Dumbbell, label: 'أيام التمرين', value: `${days.filter(d => d.exercises?.length).length || trainee.workoutDays} أيام / أسبوع` }
  ];
  const m = plan.targetMacros;
  const contacts = [
    { icon: MessageCircle, value: coach.whatsapp },
    { icon: Instagram, value: coach.instagram },
    { icon: Phone, value: coach.phone }
  ].filter(c => c.value);

  return (
    <Sheet fixed>
      <GrungeBg glow="none" />
      <div className="absolute inset-x-0 top-0 h-[570px]">
        <img src={COACH_PHOTOS.welcome} alt="" className="w-full h-full object-cover object-[50%_32%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0A0A]/70 via-transparent to-[#0A0A0A]" />
      </div>

      <div dir="ltr" className="absolute top-9 inset-x-12 flex items-center justify-between font-mono text-[11px] tracking-[0.35em] uppercase text-white/80">
        <span>Online coaching</span>
        <span className="text-[#9CFF00]">Nutrition · Training · Results</span>
      </div>

      <div className="absolute inset-x-12 top-[390px] text-center">
        <h1 className="text-[78px] leading-none text-white drop-shadow-[0_6px_20px_rgba(0,0,0,0.9)]" style={{ fontFamily: FONT_AR_DISPLAY }}>
          مرحباً بك
        </h1>
        <div
          className="text-[92px] leading-[1.15] text-[#9CFF00] -mt-1"
          style={{ fontFamily: FONT_AR_DISPLAY, textShadow: '0 0 28px rgba(156,255,0,0.55), 0 0 2px #000' }}
        >
          {trainee.name}
        </div>
      </div>

      <div className="absolute inset-x-12 top-[615px] bottom-[60px] flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#111]/90 p-5">
          <h3 dir="ltr" className="text-right text-[18px] italic uppercase text-[#9CFF00] mb-3" style={{ fontFamily: FONT_DISPLAY }}>
            My results journey
          </h3>
          <ul className="space-y-2">
            {journey.map(j => (
              <li key={j.label} className="flex items-center gap-2.5 text-[13px]">
                <j.icon className="w-4 h-4 text-[#9CFF00] shrink-0" />
                <span className="text-gray-400 font-semibold">{j.label}:</span>
                <span className="text-white font-black mr-auto">{j.value}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111]/90 p-5">
          <h3 dir="ltr" className="text-right text-[18px] italic uppercase text-[#9CFF00] mb-3" style={{ fontFamily: FONT_DISPLAY }}>
            Your plan in numbers
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { v: m.calories, u: 'kcal', l: 'سعرات يومياً', hi: true },
              { v: round(m.proteinGrams), u: 'g', l: 'بروتين' },
              { v: round(m.carbsGrams), u: 'g', l: 'كارب' },
              { v: round(m.fatsGrams), u: 'g', l: 'دهون' }
            ].map(t => (
              <div key={t.l} className={`rounded-xl px-3 py-2.5 text-center ${t.hi ? 'bg-[#9CFF00] text-black' : 'bg-black/60 border border-[#9CFF00]/25'}`}>
                <span dir="ltr" className={`flex items-baseline justify-center gap-1 leading-none ${t.hi ? '' : 'text-white'}`}>
                  <span className="text-[26px]" style={{ fontFamily: FONT_DISPLAY }}>{t.v}</span>
                  <span className={`text-[13px] font-black ${t.hi ? 'text-black/80' : 'text-[#9CFF00]'}`}>{t.u}</span>
                </span>
                <span className={`block text-[12px] font-black mt-1.5 ${t.hi ? 'text-black' : 'text-gray-200'}`}>{t.l}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
        <div className="relative rounded-2xl border border-[#9CFF00]/30 bg-gradient-to-l from-[#9CFF00]/10 to-transparent px-5 py-4 pr-14">
          <Quote className="absolute right-4 top-4 w-7 h-7 text-[#9CFF00]" />
          <p className="text-[13px] leading-relaxed text-gray-200 font-semibold">
            {plan.coachNotes || 'النظام ده معمول مخصوص ليك على حسب جسمك وهدفك. التزامك هو اللي هيفرق — وأنا معاك خطوة بخطوة.'}
          </p>
          <span className="block mt-2 text-[16px] text-[#9CFF00]" style={{ fontFamily: FONT_HAND }} dir="ltr">
            — {coach.name}
          </span>
        </div>
        {contacts.length > 0 && (
          <div className="mt-auto flex items-center justify-center gap-6">
            <span dir="ltr" className="text-[15px] italic uppercase text-white" style={{ fontFamily: FONT_DISPLAY }}>
              Contact
            </span>
            {contacts.map((c, i) => (
              <span key={i} dir="ltr" className="flex items-center gap-1.5 text-[12px] font-bold text-gray-300">
                <c.icon className="w-4 h-4 text-[#9CFF00]" />
                {c.value}
              </span>
            ))}
          </div>
        )}
      </div>

      <PageFooter brand={coach.brandName} page={page} total={total} />
    </Sheet>
  );
};

/* ============================== 3. BODY & ENERGY ============================== */

const BMI_BANDS = [
  { max: 18.5, label: 'نحافة', color: '#60A5FA' },
  { max: 25, label: 'طبيعي', color: '#9CFF00' },
  { max: 30, label: 'وزن زائد', color: '#FBBF24' },
  { max: Infinity, label: 'سمنة', color: '#F87171' }
];

const BF_SOURCE_LABEL: Record<string, string> = {
  measured: 'قياس فعلي',
  navy: 'محسوبة من المقاسات (U.S. Navy)',
  'bmi-estimate': 'تقديرية من الطول والوزن والسن'
};

export const AnalysisPage: React.FC<PageProps> = ({ trainee, plan, coach, page, total }) => {
  const bmi = bmiOf(trainee.weight, trainee.height);
  const band = BMI_BANDS.find(b => bmi < b.max) ?? BMI_BANDS[BMI_BANDS.length - 1];
  const bmiPos = Math.min(100, Math.max(0, ((bmi - 15) / 25) * 100));
  const [healthyMin, healthyMax] = healthyWeightRange(trainee.height);

  const e = energyReport(trainee, plan);
  const m = plan.targetMacros;
  const energyMax = Math.max(e.bmr, e.tdee, m.calories) * 1.08 || 1;
  const body = bodyCompositionOf(trainee);
  const water = hydrationOf(trainee, plan);
  const sleep = sleepOf(trainee, plan);
  const [sleepMin, sleepMax] = recommendedSleep(trainee.age);

  const stats = [
    { icon: Scale, l: 'الوزن', v: `${trainee.weight}`, u: 'kg' },
    { icon: Ruler, l: 'الطول', v: `${trainee.height}`, u: 'cm' },
    { icon: CalendarCheck, l: 'السن', v: `${trainee.age}`, u: 'yrs' },
    { icon: Activity, l: 'النشاط', v: ACTIVITY_SHORT[trainee.activityLevel] ?? '—', u: '' }
  ];
  const macroRows = [
    { l: 'بروتين', en: 'Protein', g: m.proteinGrams, k: 4, c: '#60A5FA' },
    { l: 'كاربوهيدرات', en: 'Carbs', g: m.carbsGrams, k: 4, c: '#9CFF00' },
    { l: 'دهون صحية', en: 'Fats', g: m.fatsGrams, k: 9, c: '#FBBF24' }
  ];
  const macroKcal = macroRows.reduce((a, r) => a + r.g * r.k, 0) || 1;

  return (
    <Sheet fixed>
      <GrungeBg />
      <div className="relative px-12 pt-11">
        <PageHeader
          kicker={`Report · ${trainee.name}`}
          ar="تحليل الجسم والطاقة"
          en="Body & energy analysis"
          aside={<LimbyLogo size="md" showSubtitle={false} />}
        />

        <div className="grid grid-cols-4 gap-3 mt-5">
          {stats.map(s => (
            <div key={s.l} className="rounded-2xl bg-[#121212] border border-white/10 p-3 flex items-center gap-3">
              <IconTile icon={s.icon} size={34} />
              <div className="text-right">
                <span className="block text-[11px] text-gray-300 font-bold">{s.l}</span>
                <span dir="ltr" className="block text-[18px] text-white leading-tight" style={{ fontFamily: s.u ? FONT_DISPLAY : undefined, fontWeight: 900 }}>
                  {s.v}
                  {s.u && <span className="text-[12px] font-black text-[#9CFF00] ml-1">{s.u}</span>}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* BMI */}
        <div className="mt-4 rounded-2xl bg-[#121212] border border-white/10 p-4">
          <div className="flex items-center justify-between">
            <div className="text-right">
              <h3 className="text-[15px] font-black text-white">
                مؤشر كتلة الجسم <span dir="ltr" className="font-mono text-[11px] text-gray-400">BMI = kg / m²</span>
              </h3>
              <span className="text-[12px] text-gray-300 font-semibold">
                الوزن الصحي لطولك: <b dir="ltr" className="text-[#9CFF00]">{healthyMin} – {healthyMax} kg</b>
              </span>
            </div>
            <div dir="ltr" className="text-left">
              <span className="text-[40px] leading-none" style={{ fontFamily: FONT_DISPLAY, color: band.color }}>
                {bmi ? bmi.toFixed(1) : '—'}
              </span>
              <span className="block text-[12px] font-black text-right" style={{ color: band.color }}>{band.label}</span>
            </div>
          </div>
          <div dir="ltr" className="relative mt-3">
            <div className="flex h-3 rounded-full overflow-hidden">
              {[
                { w: 14, c: '#60A5FA' },
                { w: 26, c: '#9CFF00' },
                { w: 20, c: '#FBBF24' },
                { w: 40, c: '#F87171' }
              ].map((s, i) => (
                <div key={i} style={{ width: `${s.w}%`, background: s.c }} />
              ))}
            </div>
            {bmi > 0 && (
              <div className="absolute -top-1.5 w-0 h-0" style={{ left: `${bmiPos}%` }}>
                <div className="-translate-x-1/2 w-5 h-6 rounded-md bg-white border-2 border-black" />
              </div>
            )}
            <div className="relative h-4 mt-1.5 text-[11px] font-mono text-gray-300">
              {[15, 18.5, 25, 30, 40].map((t, i, all) => (
                <span
                  key={t}
                  className="absolute top-0"
                  style={{
                    left: `${((t - 15) / 25) * 100}%`,
                    transform: i === 0 ? 'none' : i === all.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)'
                  }}
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-5 gap-4">
          {/* Energy */}
          <div className="col-span-3 rounded-2xl bg-[#121212] border border-white/10 p-4">
            <h3 className="text-[15px] font-black text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#9CFF00]" /> معادلة الطاقة اليومية
            </h3>
            <div className="mt-3 space-y-3">
              {[
                { l: 'الحرق الأساسي BMR', d: 'Mifflin-St Jeor', v: e.bmr, c: '#52525b' },
                { l: 'الحرق الكلي TDEE', d: `BMR × ${ACTIVITY_MULTIPLIERS[trainee.activityLevel] ?? 1.55}`, v: e.tdee, c: '#a1a1aa' },
                { l: 'سعرات النظام', d: 'هدفك اليومي', v: m.calories, c: '#9CFF00' }
              ].map(r => (
                <div key={r.l}>
                  <div className="flex items-baseline justify-between text-[12px]">
                    <span className="font-black text-white">
                      {r.l} <span dir="ltr" className="text-gray-400 text-[11px] font-mono font-normal">{r.d}</span>
                    </span>
                    <span dir="ltr" className="font-mono font-black" style={{ color: r.c === '#9CFF00' ? '#9CFF00' : '#f4f4f5' }}>
                      {r.v} kcal
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 rounded-full bg-black/60 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(r.v / energyMax) * 100}%`, background: r.c }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
              <div className="rounded-xl bg-black/50 border border-white/10 px-3 py-2">
                <span className="block text-gray-300 font-bold">
                  {e.balance < 0 ? 'عجز يومي' : e.balance > 0 ? 'فائض يومي' : 'تثبيت'}
                </span>
                <b dir="ltr" className="block font-mono text-[#9CFF00] text-[14px]">
                  {e.balance > 0 ? '+' : ''}
                  {e.balance} kcal · {e.balancePercent > 0 ? '+' : ''}
                  {e.balancePercent}%
                </b>
              </div>
              <div className="rounded-xl bg-black/50 border border-white/10 px-3 py-2">
                <span className="block text-gray-300 font-bold">التغيّر المتوقع أسبوعياً</span>
                <b dir="ltr" className="block font-mono text-[#9CFF00] text-[14px]">
                  {e.weeklyChangeKg > 0 ? '+' : ''}
                  {e.weeklyChangeKg} kg / week
                </b>
              </div>
            </div>
          </div>

          {/* Body composition */}
          <div className="col-span-2 rounded-2xl bg-[#121212] border border-white/10 p-4 flex flex-col">
            <h3 className="text-[15px] font-black text-white flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-[#9CFF00]" /> تكوين الجسم
            </h3>
            <span className="text-[11px] text-gray-400 font-semibold">{BF_SOURCE_LABEL[body.source]}</span>
            <div className="mt-2.5 space-y-2 flex-1">
              {[
                { l: 'نسبة الدهون', v: `${body.bodyFatPercent}%`, c: '#FBBF24' },
                { l: 'كتلة الدهون', v: `${body.fatMassKg} kg`, c: '#FBBF24' },
                { l: 'الكتلة الصافية', v: `${body.leanMassKg} kg`, c: '#9CFF00' },
                { l: 'مؤشر العضل FFMI', v: `${body.ffmi}`, c: '#60A5FA' }
              ].map(r => (
                <div key={r.l} className="flex items-center justify-between rounded-xl bg-black/50 px-3 py-2">
                  <span className="text-[12px] text-gray-200 font-bold">{r.l}</span>
                  <span dir="ltr" className="text-[19px] leading-none" style={{ fontFamily: FONT_DISPLAY, color: r.c }}>
                    {r.v}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Macros */}
        <div className="mt-4 rounded-2xl bg-[#121212] border border-[#9CFF00]/25 p-4 flex items-center gap-7">
          <MacroDonut protein={m.proteinGrams} carbs={m.carbsGrams} fats={m.fatsGrams} calories={m.calories} size={170} />
          <div className="flex-1 space-y-2.5">
            <h3 className="text-[15px] font-black text-white">توزيع الماكروز اليومي</h3>
            {macroRows.map(r => (
              <div key={r.en} className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: r.c }} />
                <span className="text-[13px] font-bold text-white w-24">{r.l}</span>
                <div className="flex-1 h-2 rounded-full bg-black/60 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${((r.g * r.k) / macroKcal) * 100}%`, background: r.c }} />
                </div>
                <span dir="ltr" className="w-40 text-left font-mono text-[12px] text-gray-200">
                  <b className="text-white text-[15px]">{round(r.g)}g</b> · {round((r.g * r.k * 100) / macroKcal)}%
                  {trainee.weight > 0 && <span className="text-gray-400"> · {Math.round((r.g / trainee.weight) * 10) / 10}g/kg</span>}
                </span>
              </div>
            ))}
            <div className="grid grid-cols-3 gap-2 pt-1">
              {[
                { icon: Droplets, c: 'text-sky-400', l: 'مياه', v: `${water} L`, d: '35 ml/kg' },
                { icon: BedDouble, c: 'text-violet-400', l: 'نوم', v: `${sleep} h`, d: `${sleepMin}–${sleepMax}h` },
                { icon: Salad, c: 'text-emerald-400', l: 'ألياف', v: `${fiberGrams(m.calories)} g`, d: '14g/1000kcal' }
              ].map(x => (
                <div key={x.l} className="rounded-xl bg-black/50 px-3 py-1.5 flex items-center gap-2 text-[12px]">
                  <x.icon className={`w-4 h-4 ${x.c} shrink-0`} />
                  <span className="text-gray-200 font-bold">{x.l}</span>
                  <span dir="ltr" className="mr-auto text-right leading-tight">
                    <b className="block text-white font-mono">{x.v}</b>
                    <span className="block text-[10px] text-gray-400 font-mono">{x.d}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <PageFooter brand={coach.brandName} page={page} total={total} instagram={coach.instagram} />
    </Sheet>
  );
};

/* ============================== 4. WEEK AT A GLANCE ============================== */

export const WeekOverviewPage: React.FC<PageProps> = ({ trainee, plan, coach, days, page, total }) => {
  const target = plan.targetMacros.calories || 1;
  const supplements = plan.supplements?.length ? plan.supplements : [];
  const water = hydrationOf(trainee, plan);
  const sleep = sleepOf(trainee, plan);
  const mealsPerDay = days[0]?.meals.length ?? 0;
  const rows = days.map(d => ({ d, n: dayNumbers(d, plan), s: sessionNumbers(d, trainee.weight) }));
  const anyEstimated = rows.some(r => !r.n.entered);
  const weekKcal = rows.reduce((a, r) => a + r.n.calories, 0);
  const weekBurn = rows.reduce((a, r) => a + r.s.kcal, 0);

  return (
    <Sheet fixed>
      <GrungeBg />
      <div className="relative px-12 pt-11">
        <PageHeader kicker="7-day overview" ar="نظرة على الأسبوع" en="Week at a glance" />

        <div className="grid grid-cols-7 gap-2 mt-5">
          {rows.map(({ d, s }) => {
            const rest = !s.minutes && !d.workoutFocus;
            return (
              <div
                key={d.dayIndex}
                className={`rounded-2xl p-2.5 text-center border ${rest ? 'bg-[#121212] border-white/10' : 'bg-[#9CFF00] border-[#9CFF00] text-black'}`}
              >
                <span dir="ltr" className={`block text-[11px] font-mono tracking-widest ${rest ? 'text-gray-400' : 'text-black/80'}`}>
                  DAY {d.dayIndex + 1}
                </span>
                <span className="block text-[15px] font-black mt-0.5">{d.dayNameAr}</span>
                <span className={`block text-[11px] font-bold mt-1 leading-tight min-h-[28px] ${rest ? 'text-gray-300' : 'text-black'}`}>
                  {d.workoutFocus || (s.minutes ? 'تمرين' : 'راحة')}
                </span>
                {s.minutes > 0 && (
                  <span dir="ltr" className="block text-[10px] font-mono font-black text-black/80 mt-0.5">
                    {s.minutes}min · {s.kcal}kcal
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-2xl bg-[#121212] border border-white/10 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[15px] font-black text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#9CFF00]" /> سعرات وماكروز كل يوم
            </h3>
            <span dir="ltr" className="font-mono text-[12px] text-gray-300">
              TARGET <b className="text-[#9CFF00]">{plan.targetMacros.calories}</b> kcal/day
            </span>
          </div>
          <div className="space-y-2">
            {rows.map(({ d, n }) => {
              const pct = Math.min(110, (n.calories / target) * 100);
              return (
                <div key={d.dayIndex} className="flex items-center gap-3 text-[12px]">
                  <span className="w-16 font-black text-white">{d.dayNameAr}</span>
                  <div className="relative flex-1 h-5 rounded-lg bg-black/60 overflow-hidden">
                    <div
                      className={`h-full rounded-lg ${n.entered ? 'bg-gradient-to-l from-[#9CFF00] to-[#4d7f00]' : 'bg-[#9CFF00]/35'}`}
                      style={{ width: `${(pct / 110) * 100}%` }}
                    />
                    <div className="absolute top-0 bottom-0 w-0.5 bg-white/70" style={{ insetInlineStart: `${(100 / 110) * 100}%` }} />
                  </div>
                  <span dir="ltr" className="w-48 text-left font-mono text-[12px] text-gray-300">
                    <b className="text-white">{n.calories}</b> kcal · P{round(n.protein)} C{round(n.carbs)} F{round(n.fats)}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-3 pt-3 border-t border-white/10 grid grid-cols-3 gap-2 text-[12px]">
            <div className="rounded-xl bg-black/50 px-3 py-2">
              <span className="block text-gray-300 font-bold">سعرات الأسبوع</span>
              <b dir="ltr" className="block font-mono text-white text-[14px]">{weekKcal.toLocaleString('en-US')} kcal</b>
            </div>
            <div className="rounded-xl bg-black/50 px-3 py-2">
              <span className="block text-gray-300 font-bold">حرق التمرين (تقديري)</span>
              <b dir="ltr" className="block font-mono text-[#9CFF00] text-[14px]">{weekBurn.toLocaleString('en-US')} kcal</b>
            </div>
            <div className="rounded-xl bg-black/50 px-3 py-2">
              <span className="block text-gray-300 font-bold">متوسط اليوم</span>
              <b dir="ltr" className="block font-mono text-white text-[14px]">{Math.round(weekKcal / (rows.length || 1))} kcal</b>
            </div>
          </div>
          {anyEstimated && (
            <p className="mt-2 text-[11px] text-gray-400 font-semibold">
              الأيام الفاتحة: الأرقام محسوبة من هدفك اليومي لأن الوجبات مكتوبة بالكميات من غير سعرات.
            </p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#121212] border border-white/10 p-4">
            <h3 className="text-[15px] font-black text-white flex items-center gap-2 mb-3">
              <Pill className="w-4 h-4 text-[#9CFF00]" /> المكملات الغذائية
            </h3>
            {supplements.length ? (
              <ul className="space-y-2">
                {supplements.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-[13px] text-gray-100 font-bold">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#9CFF00] shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[12px] text-gray-400">لا توجد مكملات مطلوبة في هذا النظام.</p>
            )}
          </div>

          <div className="rounded-2xl bg-[#121212] border border-white/10 p-4">
            <h3 className="text-[15px] font-black text-white flex items-center gap-2 mb-3">
              <ClipboardCheck className="w-4 h-4 text-[#9CFF00]" /> أرقامك اليومية
            </h3>
            <ul className="space-y-2 text-[13px]">
              {[
                { icon: Droplets, t: `${water} لتر مياه يومياً (+${recommendedWaterLiters(trainee.weight, true) - recommendedWaterLiters(trainee.weight)} لتر يوم التمرين)` },
                { icon: BedDouble, t: `نوم ${sleep} ساعات بالليل` },
                { icon: Clock, t: `${mealsPerDay} وجبات بفاصل ${mealGapHours(mealsPerDay)} ساعة تقريباً` },
                { icon: Salad, t: `${fiberGrams(plan.targetMacros.calories)} جرام ألياف من الخضار والفاكهة` }
              ].map(r => (
                <li key={r.t} className="flex items-center gap-2 text-gray-100 font-bold">
                  <r.icon className="w-4 h-4 text-[#9CFF00] shrink-0" />
                  {r.t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <PageFooter brand={coach.brandName} page={page} total={total} instagram={coach.instagram} />
    </Sheet>
  );
};

/* ============================== 5. DAY PAGES ============================== */

const MacroChip: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <span className="flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-bold bg-black/60 border border-white/10 text-gray-100">
    <span dir="ltr" className="font-mono font-black">{value}</span>
    <span className="text-gray-300">{label}</span>
  </span>
);

const MealCard: React.FC<{ meal: Meal; index: number; numbers: MealNumbers; time: string }> = ({ meal, index, numbers, time }) => {
  const Icon = MEAL_ICONS[meal.type] ?? UtensilsCrossed;
  const items = meal.items.filter(i => i.foodNameAr?.trim());
  return (
    <div className="pdf-avoid-break relative rounded-2xl bg-[#121212] border border-white/10 overflow-hidden">
      <div className="absolute inset-y-0 right-0 w-1.5 bg-[#9CFF00]" />
      <div className="relative px-4 py-3 pr-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IconTile icon={Icon} size={36} solid />
            <div>
              <span className="block text-[16px] text-white leading-tight" style={{ fontFamily: FONT_AR_DISPLAY }}>
                {cleanMealTitle(meal.titleAr)}
              </span>
              <span dir="ltr" className="block text-right text-[11px] font-mono tracking-wider text-gray-400 uppercase">
                Meal {String(index + 1).padStart(2, '0')} · {meal.timing || time}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <MacroChip label="بروتين" value={`${round(numbers.protein)}g`} />
            <MacroChip label="كارب" value={`${round(numbers.carbs)}g`} />
            <MacroChip label="دهون" value={`${round(numbers.fats)}g`} />
            <span dir="ltr" className="text-[22px] leading-none text-[#9CFF00] mr-1 whitespace-nowrap" style={{ fontFamily: FONT_DISPLAY }}>
              {!numbers.entered && <span className="text-[14px] text-[#9CFF00]/70">≈</span>}
              {numbers.calories}
              <span className="text-[12px] font-black text-gray-200 ml-1">kcal</span>
            </span>
          </div>
        </div>

        <ul className="mt-2.5 space-y-1">
          {items.length ? (
            items.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-[13px]">
                <span className="mt-[7px] w-1.5 h-1.5 rounded-full bg-[#9CFF00] shrink-0" />
                <span className="flex-1 text-gray-100 font-semibold whitespace-pre-line leading-relaxed">{item.foodNameAr}</span>
                {!isFreeTextItem(item) && (
                  <span dir="ltr" className="font-mono font-black text-[#9CFF00] text-[12px] shrink-0">
                    {item.grams}g
                  </span>
                )}
              </li>
            ))
          ) : (
            <li className="text-[12px] text-gray-400 italic">لا توجد أصناف في هذه الوجبة</li>
          )}
        </ul>

        {meal.notes?.trim() && (
          <p className="mt-2 text-[12px] text-amber-300 font-semibold border-t border-white/5 pt-2">💡 {meal.notes}</p>
        )}
      </div>
    </div>
  );
};

const DAY_QUOTES = [
  { en: 'Discipline builds freedom.', ar: 'الالتزام النهارده هو نتيجتك بكرة.' },
  { en: 'Small steps. Big results.', ar: 'كل وجبة صح خطوة لقدام.' },
  { en: 'Fuel your progress.', ar: 'الأكل الصح هو وقود التمرين.' },
  { en: 'Consistency wins.', ar: 'الاستمرارية أهم من الكمال.' },
  { en: 'Trust the process.', ar: 'النتايج بتيجي لمين بيكمل.' },
  { en: 'Stronger every week.', ar: 'كل أسبوع أقوى من اللي قبله.' },
  { en: 'Recover. Reset. Repeat.', ar: 'الراحة جزء من التمرين.' }
];

export const DayPage: React.FC<PageProps & { day: DaySchedule }> = ({ day, trainee, plan, coach, page, total }) => {
  const n = dayNumbers(day, plan);
  const perMeal = mealNumbers(day.meals, plan);
  const times = mealTimes(day.meals.length);
  const s = sessionNumbers(day, trainee.weight);
  const trainingDay = s.minutes > 0 || !!day.workoutFocus;
  const water = round1(hydrationOf(trainee, plan) + (trainingDay ? 0.5 : 0));
  const quote = DAY_QUOTES[day.dayIndex % DAY_QUOTES.length];
  const training = day.workoutFocus || (day.exercises?.length ? `${day.exercises.length} تمارين` : s.minutes ? `${s.minutes} دقيقة` : '');
  const proteinPerMeal = day.meals.length ? Math.round(n.protein / day.meals.length) : 0;

  const summary = [
    { icon: Droplets, l: 'مياه اليوم', v: `${water} L` },
    ...(s.minutes
      ? [
          { icon: Timer, l: 'مدة التمرين', v: `${s.minutes} min` },
          { icon: Flame, l: 'حرق التمرين', v: `${s.kcal} kcal` }
        ]
      : [{ icon: BedDouble, l: 'يوم استشفاء', v: `${sleepOf(trainee, plan)} h نوم` }]),
    { icon: Target, l: 'بروتين / وجبة', v: `${proteinPerMeal} g` }
  ];

  return (
    <Sheet>
      <GrungeBg />
      <div className="relative px-12 pt-11 pb-20">
        <header className="flex items-end justify-between gap-6 pb-4 border-b-2 border-[#9CFF00]">
          <div className="flex items-end gap-4">
            <span
              dir="ltr"
              className="text-[96px] leading-[0.8] italic text-transparent"
              style={{ fontFamily: FONT_DISPLAY, WebkitTextStroke: '2px #9CFF00' }}
            >
              {String(day.dayIndex + 1).padStart(2, '0')}
            </span>
            <div className="text-right">
              <span dir="ltr" className="block text-right text-[12px] font-mono tracking-[0.3em] text-[#9CFF00] uppercase">
                {day.dayNameEn} · Meal plan
              </span>
              <h2 className="text-[44px] leading-none text-white mt-1" style={{ fontFamily: FONT_AR_DISPLAY }}>
                جدول يوم {day.dayNameAr}
              </h2>
            </div>
          </div>
          <div className={`rounded-2xl px-4 py-2.5 text-right border ${training ? 'bg-[#9CFF00]/10 border-[#9CFF00]/40' : 'bg-[#121212] border-white/10'}`}>
            <span className="flex items-center gap-1.5 text-[11px] font-mono tracking-widest text-gray-300 uppercase">
              <Dumbbell className="w-3.5 h-3.5 text-[#9CFF00]" /> Training
            </span>
            <span className="block text-[15px] font-black text-white mt-0.5">{training || 'راحة واستشفاء'}</span>
          </div>
        </header>

        <div className="grid grid-cols-4 gap-3 mt-4">
          {[
            { l: 'السعرات', v: `${n.calories}`, u: 'kcal', hi: true },
            { l: 'بروتين', v: `${round(n.protein)}`, u: 'g' },
            { l: 'كارب', v: `${round(n.carbs)}`, u: 'g' },
            { l: 'دهون', v: `${round(n.fats)}`, u: 'g' }
          ].map(x => (
            <div key={x.l} className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 ${x.hi ? 'bg-[#9CFF00] text-black' : 'bg-[#121212] border border-white/10'}`}>
              <span className={`text-[12px] font-black whitespace-nowrap ${x.hi ? "text-black" : "text-gray-200"}`}>{x.l}</span>
              <span dir="ltr" className="text-[22px] leading-none" style={{ fontFamily: FONT_DISPLAY }}>
                {x.v}
                <span className={`text-[13px] font-black ml-1 ${x.hi ? '' : 'text-[#9CFF00]'}`}>{x.u}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2.5">
          {day.meals.map((meal, i) => (
            <MealCard key={meal.id} meal={meal} index={i} numbers={perMeal[i]} time={times[i]} />
          ))}
        </div>

        {/* Day summary + coach banner */}
        <div className="pdf-avoid-break mt-4 grid grid-cols-4 gap-3">
          {summary.map(x => (
            <div key={x.l} className="rounded-xl bg-[#121212] border border-white/10 px-3 py-2 flex items-center gap-2.5">
              <IconTile icon={x.icon} size={32} />
              <div>
                <span className="block text-[11px] text-gray-300 font-bold">{x.l}</span>
                <b dir="ltr" className="block text-right text-[14px] font-mono text-white">{x.v}</b>
              </div>
            </div>
          ))}
        </div>

        <div className="pdf-avoid-break mt-4 relative rounded-2xl overflow-hidden border border-[#9CFF00]/40 border-r-[6px] border-r-[#9CFF00] h-[168px] bg-[#111111]">
          {/* Coach photo, cut with a slanted edge */}
          <div className="absolute left-0 top-0 h-full w-[38%] overflow-hidden">
            <img
              src={day.dayIndex % 2 ? COACH_PHOTOS.cover : COACH_PHOTOS.welcome}
              alt=""
              className={`w-full h-full object-cover ${day.dayIndex % 2 ? 'object-[45%_42%]' : 'object-[50%_24%]'}`}
            />
          </div>
          {/* Slanted edge: a skewed block in the banner colour hides the photo's right corner, then a neon slash */}
          <svg viewBox="0 0 60 168" preserveAspectRatio="none" className="absolute top-0 h-full w-[60px]" style={{ left: 'calc(38% - 40px)' }} aria-hidden>
            <polygon points="40,0 60,0 60,168 2,168" fill="#111111" />
            <polygon points="38,0 46,0 8,168 0,168" fill="#9CFF00" />
          </svg>

          <div className="relative h-full mr-7 ml-[41%] flex flex-col justify-center text-right">
            <span dir="ltr" className="text-[11px] font-mono font-black tracking-[0.3em] text-[#9CFF00] uppercase">
              Coach&apos;s word · Day {String(day.dayIndex + 1).padStart(2, '0')}
            </span>
            <span dir="ltr" className="mt-1.5 text-[32px] italic uppercase leading-[1.05] text-white" style={{ fontFamily: FONT_DISPLAY }}>
              {quote.en.split(' ').slice(0, -1).join(' ')}{' '}
              <span className="text-[#9CFF00]">{quote.en.split(' ').slice(-1)}</span>
            </span>
            <span className="text-[15px] text-gray-100 font-black mt-1.5">{quote.ar}</span>
            <div className="mt-2 flex items-center justify-start gap-2">
              <Quote className="w-4 h-4 text-[#9CFF00]" />
              <span dir="ltr" className="text-[16px] text-[#9CFF00]" style={{ fontFamily: FONT_HAND }}>
                {coach.name}
              </span>
              <span className="h-[2px] w-10 bg-[#9CFF00]" />
            </div>
          </div>
        </div>
      </div>
      <PageFooter brand={coach.brandName} page={page} total={total} instagram={coach.instagram} />
    </Sheet>
  );
};

/* ============================== 6. WORKOUT ============================== */

export const WorkoutPage: React.FC<PageProps> = ({ trainee, coach, days, page, total }) => {
  const sessions = days.map(d => sessionNumbers(d, trainee.weight));
  const trainingDays = sessions.filter(s => s.minutes).length;
  const weekSets = sessions.reduce((a, s) => a + s.sets, 0);
  const weekMinutes = sessions.reduce((a, s) => a + s.minutes, 0);
  const weekBurn = sessions.reduce((a, s) => a + s.kcal, 0);
  const restDays = days.filter((d, i) => !d.exercises?.length && !sessions[i].minutes);
  return (
    <Sheet>
      <GrungeBg glow="bottom" />
      <div className="relative px-12 pt-11 pb-20">
        <PageHeader
          kicker={`${trainingDays} sessions / week`}
          ar={`جدول تمارين ${trainee.name}`}
          en="Workout plan"
          aside={<LimbyLogo size="md" showSubtitle={false} />}
        />

        <div className="grid grid-cols-4 gap-3 mt-5">
          {[
            { icon: CalendarCheck, l: 'أيام التمرين', v: `${trainingDays} / 7` },
            { icon: Dumbbell, l: 'مجموع الجولات', v: `${weekSets} sets` },
            { icon: Timer, l: 'وقت التمرين', v: `${Math.round((weekMinutes / 60) * 10) / 10} h` },
            { icon: Flame, l: 'حرق أسبوعي ≈', v: `${weekBurn.toLocaleString('en-US')} kcal` }
          ].map(x => (
            <div key={x.l} className="rounded-xl bg-[#121212] border border-white/10 px-3 py-2 flex items-center gap-2.5">
              <IconTile icon={x.icon} size={32} />
              <div>
                <span className="block text-[11px] text-gray-300 font-bold">{x.l}</span>
                <b dir="ltr" className="block text-right text-[14px] font-mono text-white">{x.v}</b>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          {days.map((d, di) => {
            const ex = d.exercises ?? [];
            const s = sessions[di];
            if (!ex.length) {
              if (!s.minutes) return null;
              return (
                <div key={d.dayIndex} className="pdf-avoid-break rounded-2xl bg-[#121212] border border-[#9CFF00]/40 px-4 py-3 flex items-center gap-3">
                  <IconTile icon={Timer} size={40} solid />
                  <div>
                    <span className="block text-[15px] font-black text-white">{d.dayNameAr} — {d.workoutFocus || 'تمرين'}</span>
                    <span dir="ltr" className="block text-right text-[12px] font-mono font-black text-[#9CFF00]">
                      {s.minutes} min · {s.kcal} kcal · {INTENSITY_MET[d.intensity ?? 'moderate']} MET
                    </span>
                  </div>
                </div>
              );
            }
            return (
              <div key={d.dayIndex} className="pdf-avoid-break rounded-2xl bg-[#121212] border border-white/10 overflow-hidden">
                <div className="bg-[#9CFF00] text-black px-4 py-1.5">
                  <span className="block text-[15px] font-black leading-tight">{d.dayNameAr} — {d.workoutFocus || 'تمرين'}</span>
                  <span dir="ltr" className="block text-right text-[11px] font-mono font-black text-black/80">
                    {s.sets} sets · {s.minutes} min · {s.kcal} kcal · {INTENSITY_MET[d.intensity ?? 'moderate']} MET
                  </span>
                </div>
                <ul className="divide-y divide-white/5">
                  {ex.map((e, i) => (
                    <li key={e.id || i} className="flex items-center gap-3 px-4 py-[5px] text-[12px]">
                      <span dir="ltr" className="w-6 text-[11px] font-mono text-gray-400">{String(i + 1).padStart(2, '0')}</span>
                      <span className="flex-1 font-bold text-white">
                        {e.nameAr}
                        {e.notes && <span className="block text-[11px] text-gray-400 font-semibold">{e.notes}</span>}
                      </span>
                      <span dir="ltr" className="font-mono font-black text-[#9CFF00] shrink-0">
                        {e.sets} × {e.reps}
                      </span>
                      {e.restSeconds ? (
                        <span dir="ltr" className="flex items-center gap-0.5 text-[11px] font-mono text-gray-300 shrink-0">
                          <Timer className="w-3 h-3" />
                          {e.restSeconds}s
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {restDays.length > 0 && (
          <div className="pdf-avoid-break mt-3 rounded-2xl bg-[#121212] border border-dashed border-white/20 px-4 py-2.5 flex items-center gap-3">
            <IconTile icon={BedDouble} size={34} />
            <span className="text-[14px] font-black text-white">أيام الراحة والاستشفاء:</span>
            <span className="text-[14px] font-bold text-gray-200">
              {restDays.map(d => d.dayNameAr + (d.workoutFocus ? ` (${d.workoutFocus})` : '')).join(' · ')}
            </span>
          </div>
        )}

        <div className="pdf-avoid-break mt-4 rounded-2xl border border-[#9CFF00]/30 bg-gradient-to-l from-[#9CFF00]/10 to-transparent px-4 py-3 flex items-center gap-4">
          <IconTile icon={TrendingUp} size={44} solid />
          <div>
            <span dir="ltr" className="block text-right text-[18px] italic uppercase text-white" style={{ fontFamily: FONT_DISPLAY }}>
              Progressive overload
            </span>
            <span className="text-[13px] text-gray-200 font-semibold">
              زوّد الوزن 2.5–5% أو عدة واحدة كل أسبوع مع الحفاظ على التكنيك — ده سر التطور المستمر.
            </span>
          </div>
        </div>
      </div>
      <PageFooter brand={coach.brandName} page={page} total={total} instagram={coach.instagram} />
    </Sheet>
  );
};

/* ============================== 7. GUIDELINES ============================== */

const EXTRA_RULES = [
  'الالتزام بكميات الأكل المكتوبة في النظام من غير زيادة أو نقصان.',
  'وزن الأكل بنفس الحالة المكتوبة في النظام (نيّ أو مطبوخ).',
  'أي وجبة أو مشروب برا النظام يتسجل ويتبعت للكابتن.',
  'تنفيذ جدول التمرين بتكنيك سليم قبل ما تزود الأوزان.',
  'قياس الوزن مرة أسبوعياً في نفس اليوم ونفس الظروف.',
  'ممنوع تعديل السعرات أو التمارين من نفسك.',
  'تواصل مع الكابتن فوراً لو في أي صعوبة في الالتزام.'
];
const RULE_ICONS = [Scale, UtensilsCrossed, NotebookPen, Droplets, Dumbbell, Moon, CalendarCheck, Ban, MessageCircle, Trophy];

export const GuidelinesPage: React.FC<PageProps> = ({ coach, page, total }) => {
  const rules = [...new Set([...(coach.generalInstructions ?? []), ...EXTRA_RULES].map(r => r.trim()).filter(Boolean))].slice(0, 9);
  return (
    <Sheet fixed>
      <GrungeBg />
      <div className="relative px-12 pt-12">
        <PageHeader kicker="Read before you start" ar="قواعد الالتزام" en="Client guidelines" />

        <ol className="mt-6 space-y-2.5">
          {rules.map((r, i) => {
            const Icon = RULE_ICONS[i % RULE_ICONS.length];
            return (
              <li key={i} className="flex items-stretch gap-3">
                <span
                  dir="ltr"
                  className="w-12 shrink-0 rounded-xl bg-[#9CFF00] text-black flex items-center justify-center text-[26px] italic"
                  style={{ fontFamily: FONT_DISPLAY }}
                >
                  {i + 1}
                </span>
                <div className="flex-1 rounded-xl bg-[#121212] border border-white/10 px-4 py-2.5 flex items-center gap-3">
                  <Icon className="w-5 h-5 text-[#9CFF00] shrink-0" />
                  <span className="text-[13px] font-bold text-gray-100 leading-relaxed">{r}</span>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-6">
          <div className="rounded-2xl bg-[#121212] border border-[#9CFF00]/30 p-5">
            <h3 className="text-[15px] font-black text-white flex items-center gap-2 mb-3">
              <Camera className="w-4 h-4 text-[#9CFF00]" /> المتابعة الأسبوعية — ابعت للكابتن
            </h3>
            <ul className="grid grid-cols-3 gap-2.5 text-[13px] font-bold text-gray-100">
              {['الوزن الصباحي على الريق', 'صور أمام · جنب · ضهر', 'مقاس الوسط والصدر والدراع', 'تقييم التزامك من 10', 'مستوى الطاقة والنوم', 'أي ملاحظة أو صعوبة'].map(x => (
                <li key={x} className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded border border-[#9CFF00]/60 shrink-0" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <PageFooter brand={coach.brandName} page={page} total={total} instagram={coach.instagram} />
    </Sheet>
  );
};

/* ============================== 8. BACK COVER ============================== */

export const BackCoverPage: React.FC<PageProps> = ({ coach }) => {
  const contacts = [
    { icon: MessageCircle, value: coach.whatsapp },
    { icon: Instagram, value: coach.instagram },
    { icon: Phone, value: coach.phone }
  ].filter(c => c.value);
  return (
    <Sheet fixed>
      <img src={COACH_PHOTOS.cover} alt="" className="absolute inset-0 w-full h-full object-cover object-[42%_center]" />
      <div className="absolute inset-0 bg-[#1f3300]/45" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/70 to-[#0A0A0A]/30" />

      <div className="absolute top-12 inset-x-0 flex justify-center">
        <LimbyLogo size="lg" showSubtitle />
      </div>

      <div className="absolute inset-x-12 bottom-14 text-center">
        <div dir="ltr" className="text-[64px] leading-[0.95] italic uppercase text-white" style={{ fontFamily: FONT_DISPLAY }}>
          Your goal.
          <br />
          Your plan.
          <br />
          <span className="text-[#9CFF00]" style={{ textShadow: '0 0 30px rgba(156,255,0,0.5)' }}>
            Your progress.
          </span>
        </div>
        <div className="mt-8 inline-flex flex-col items-center">
          <span dir="ltr" className="text-[26px] text-[#9CFF00]" style={{ fontFamily: FONT_HAND }}>
            {coach.name}
          </span>
          {coach.title && <span dir="ltr" className="text-[11px] font-mono tracking-[0.3em] uppercase text-gray-300 mt-1">{coach.title}</span>}
        </div>
        {contacts.length > 0 && (
          <div className="mt-6 flex items-center justify-center gap-6">
            {contacts.map((c, i) => (
              <span key={i} dir="ltr" className="flex items-center gap-1.5 text-[13px] font-bold text-white">
                <c.icon className="w-4 h-4 text-[#9CFF00]" />
                {c.value}
              </span>
            ))}
          </div>
        )}
        <div dir="ltr" className="mt-8 text-[11px] font-mono tracking-widest uppercase text-gray-400">
          {coach.brandName} © 2026 · Designed &amp; Developed by <span className="text-[#9CFF00] font-bold">Ahmed Seyam</span> · All rights reserved
        </div>
      </div>
    </Sheet>
  );
};

export { hasWorkoutPlan };
