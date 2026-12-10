import type { DaySchedule, DietPlan, Exercise, Meal, MealType, Trainee, WorkoutIntensity } from '../types/nutrition';
import { calculateBMR, calculateTDEE } from './calculator';
import { hasMacros, sumMacros, type MacroSums } from './plan';

/*
 * Per-trainee numbers shown in the PDF report. Every value is derived from what the coach entered
 * (trainee profile, plan targets, meals and exercises); nothing here is a fixed placeholder.
 */

const KCAL_PER_KG_FAT = 7700;
const round1 = (n: number) => Math.round(n * 10) / 10;
const positive = (n?: number) => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : 0);

export type BodyFatSource = 'measured' | 'navy' | 'bmi-estimate';

export interface BodyComposition {
  bodyFatPercent: number;
  source: BodyFatSource;
  fatMassKg: number;
  leanMassKg: number;
  /** Fat-free mass index (kg/m²), normalised to 1.8 m. */
  ffmi: number;
}

export function bmiOf(weightKg: number, heightCm: number): number {
  const h = positive(heightCm) / 100;
  return h ? round1(positive(weightKg) / (h * h)) : 0;
}

/** Weight range for a BMI of 18.5–24.9 at this height. */
export function healthyWeightRange(heightCm: number): [number, number] {
  const h = positive(heightCm) / 100;
  return [round1(18.5 * h * h), round1(24.9 * h * h)];
}

/**
 * Body fat %: the measured value if the coach entered one; otherwise the U.S. Navy tape formula
 * (waist + neck, + hip for women); otherwise the Deurenberg estimate from BMI, age and sex.
 */
export function bodyFatOf(t: Trainee): { percent: number; source: BodyFatSource } {
  if (positive(t.bodyFatPercentage)) return { percent: round1(t.bodyFatPercentage!), source: 'measured' };

  const waist = positive(t.waistCm);
  const neck = positive(t.neckCm);
  const hip = positive(t.hipCm);
  const height = positive(t.height);
  if (height && waist && neck) {
    let pct = 0;
    if (t.gender === 'male' && waist > neck) {
      pct = 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height)) - 450;
    } else if (t.gender === 'female' && hip && waist + hip > neck) {
      pct = 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(height)) - 450;
    }
    if (pct > 2 && pct < 70) return { percent: round1(pct), source: 'navy' };
  }

  const bmi = bmiOf(t.weight, t.height);
  const pct = 1.2 * bmi + 0.23 * positive(t.age) - 10.8 * (t.gender === 'male' ? 1 : 0) - 5.4;
  return { percent: round1(Math.min(60, Math.max(3, pct))), source: 'bmi-estimate' };
}

export function bodyCompositionOf(t: Trainee): BodyComposition {
  const { percent, source } = bodyFatOf(t);
  const fat = round1((positive(t.weight) * percent) / 100);
  const lean = round1(positive(t.weight) - fat);
  const h = positive(t.height) / 100;
  const ffmi = h ? round1(lean / (h * h) + 6.1 * (1.8 - h)) : 0;
  return { bodyFatPercent: percent, source, fatMassKg: fat, leanMassKg: lean, ffmi };
}

/** Daily water: 35 ml per kg of body weight, plus 0.5 L on training days. */
export function recommendedWaterLiters(weightKg: number, trainingDay = false): number {
  return round1(positive(weightKg) * 0.035 + (trainingDay ? 0.5 : 0));
}

/** Sleep hours recommended for the age (National Sleep Foundation ranges). */
export function recommendedSleep(age: number): [number, number] {
  if (age < 14) return [9, 11];
  if (age < 18) return [8, 10];
  if (age < 65) return [7, 9];
  return [7, 8];
}

/** Fibre: 14 g per 1000 kcal. */
export const fiberGrams = (calories: number) => Math.round((positive(calories) / 1000) * 14);

/** Share of the daily targets given to each meal type when the coach didn't enter meal macros. */
const MEAL_SHARE: Record<MealType, number> = {
  breakfast: 25,
  snack_1: 10,
  lunch: 30,
  pre_workout: 15,
  post_workout: 15,
  dinner: 20,
  snack_2: 10
};

export interface MealNumbers extends MacroSums {
  /** True when the numbers come from the coach's entries, false when split from the daily targets. */
  entered: boolean;
}

/** Each meal's macros: entered values when present, otherwise the plan targets split by meal type. */
export function mealNumbers(meals: Meal[], plan: DietPlan): MealNumbers[] {
  const shares = meals.map(m => MEAL_SHARE[m.type] ?? 15);
  const totalShare = shares.reduce((a, s) => a + s, 0) || 1;
  const t = plan.targetMacros;
  return meals.map((m, i) => {
    if (m.totalCalories > 0) {
      return { calories: m.totalCalories, protein: m.totalProtein || 0, carbs: m.totalCarbs || 0, fats: m.totalFats || 0, entered: true };
    }
    const f = shares[i] / totalShare;
    return {
      calories: Math.round(t.calories * f),
      protein: Math.round(t.proteinGrams * f),
      carbs: Math.round(t.carbsGrams * f),
      fats: Math.round(t.fatsGrams * f),
      entered: false
    };
  });
}

/** A day's totals: the sum of entered meal macros, or the plan targets when none were entered. */
export function dayNumbers(day: DaySchedule, plan: DietPlan): MealNumbers {
  const entered = sumMacros(day.meals);
  if (hasMacros(entered)) return { ...entered, entered: true };
  const t = plan.targetMacros;
  return { calories: t.calories, protein: t.proteinGrams, carbs: t.carbsGrams, fats: t.fatsGrams, entered: false };
}

/** Clock times for the meals: spread evenly from 8:00 to 22:00. */
export function mealTimes(count: number, startHour = 8, endHour = 22): string[] {
  if (count <= 0) return [];
  const step = count > 1 ? (endHour - startHour) / (count - 1) : 0;
  return Array.from({ length: count }, (_, i) => {
    const mins = Math.round((startHour + step * i) * 60);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
  });
}

/** Hours between meals for an 8:00–22:00 eating window. */
export const mealGapHours = (count: number) => (count > 1 ? round1(14 / (count - 1)) : 0);

/** MET values for resistance training (Compendium of Physical Activities): light, moderate, vigorous effort. */
export const INTENSITY_MET: Record<WorkoutIntensity, number> = { light: 3.5, moderate: 5, vigorous: 6 };

export const INTENSITY_LABELS: Record<WorkoutIntensity, string> = {
  light: 'خفيف',
  moderate: 'متوسط',
  vigorous: 'عالي'
};

export interface SessionNumbers {
  sets: number;
  minutes: number;
  /** Calories burned: MET of the day's intensity × weight × hours. */
  kcal: number;
}

/**
 * Session numbers for a day. The length is the one the coach entered; if none was entered it falls back to
 * ~40 s of work per set plus its rest (90 s if not given), plus a 10-minute warm-up.
 */
export function sessionNumbers(day: Pick<DaySchedule, 'exercises' | 'sessionMinutes' | 'intensity'>, weightKg: number): SessionNumbers {
  const list: Exercise[] = day.exercises ?? [];
  const sets = list.reduce((a, e) => a + positive(e.sets), 0);
  const entered = Math.round(positive(day.sessionMinutes));
  if (!sets && !entered) return { sets: 0, minutes: 0, kcal: 0 };
  const seconds = list.reduce((a, e) => a + positive(e.sets) * (40 + (positive(e.restSeconds) || 90)), 0);
  const minutes = entered || Math.round(seconds / 60 + 10);
  const met = INTENSITY_MET[day.intensity ?? 'moderate'] ?? INTENSITY_MET.moderate;
  const kcal = Math.round(met * positive(weightKg) * (minutes / 60));
  return { sets, minutes, kcal };
}

export interface EnergyReport {
  bmr: number;
  tdee: number;
  target: number;
  /** target − TDEE (kcal/day): negative is a deficit. */
  balance: number;
  balancePercent: number;
  /** Expected weight change per week from the energy balance (kg). */
  weeklyChangeKg: number;
  /** Weeks to the target weight at that pace, or null when the balance points the other way. */
  weeksToTarget: number | null;
}

export function energyReport(t: Trainee, plan: DietPlan): EnergyReport {
  const bmr = calculateBMR(t.weight, t.height, t.age, t.gender);
  const tdee = calculateTDEE(bmr, t.activityLevel);
  const target = plan.targetMacros.calories;
  const balance = target - tdee;
  const weeklyChangeKg = round1((balance * 7) / KCAL_PER_KG_FAT);
  const diff = positive(t.targetWeight) ? t.targetWeight! - t.weight : 0;
  const weeksToTarget =
    diff && weeklyChangeKg && Math.sign(diff) === Math.sign(weeklyChangeKg) ? Math.ceil(Math.abs(diff / weeklyChangeKg)) : null;
  return {
    bmr,
    tdee,
    target,
    balance,
    balancePercent: tdee ? Math.round((balance / tdee) * 100) : 0,
    weeklyChangeKg,
    weeksToTarget
  };
}

/** Water and sleep for the plan: the coach's values when set, otherwise calculated for the trainee. */
export function hydrationOf(t: Trainee, plan: DietPlan): number {
  return positive(plan.hydrationLiters) || recommendedWaterLiters(t.weight);
}

export function sleepOf(t: Trainee, plan: DietPlan): number {
  return positive(plan.sleepHours) || recommendedSleep(t.age)[0] + 1;
}
