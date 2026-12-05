import type { ActivityLevel, Gender, Goal, MacroTargets, Trainee } from '../types/nutrition';

/** Mifflin-St Jeor activity factors. */
export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  heavy: 1.725,
  athlete: 1.9
};

/** Daily calories relative to TDEE for each goal (0.8 = 20% deficit). */
export const GOAL_CALORIE_FACTORS: Record<Goal, number> = {
  fat_loss: 0.8,
  extreme_cut: 0.7,
  muscle_gain: 1.15,
  recomp: 0.95,
  maintenance: 1
};

/** Commonly used safe minimum intake without medical supervision. */
const MIN_CALORIES: Record<Gender, number> = { male: 1500, female: 1200 };

const DEFAULT_PROTEIN_G_PER_KG = 2.2;
/**
 * Protein is based on body weight capped at this BMI: with obesity, g/kg of total weight
 * gives unrealistic amounts (e.g. 550 g for 250 kg) and leaves no room for carbs.
 */
const PROTEIN_REFERENCE_MAX_BMI = 27;
const DEFAULT_FAT_PERCENT = 25;
const KCAL_PER_GRAM = { protein: 4, carbs: 4, fats: 9 } as const;

const positive = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

/** Basal metabolic rate (kcal/day), Mifflin-St Jeor equation. */
export function calculateBMR(weightKg: number, heightCm: number, ageYears: number, gender: Gender): number {
  const base = 10 * positive(weightKg) + 6.25 * positive(heightCm) - 5 * positive(ageYears);
  return Math.max(0, Math.round(base + (gender === 'male' ? 5 : -161)));
}

export function calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
  return Math.round(bmr * (ACTIVITY_MULTIPLIERS[activityLevel] ?? ACTIVITY_MULTIPLIERS.moderate));
}

/** Goal calories, never below the safe minimum for the gender (unless TDEE itself is lower). */
export function calculateTargetCalories(tdee: number, goal: Goal, gender: Gender = 'male'): number {
  const target = Math.round(tdee * (GOAL_CALORIE_FACTORS[goal] ?? GOAL_CALORIE_FACTORS.fat_loss));
  return Math.max(target, Math.min(tdee, MIN_CALORIES[gender]));
}

/** Weight used for protein: actual weight, capped at PROTEIN_REFERENCE_MAX_BMI when the height is known. */
export function proteinReferenceWeight(weightKg: number, heightCm?: number): number {
  const weight = positive(weightKg);
  const heightM = positive(heightCm ?? 0) / 100;
  return heightM ? Math.min(weight, PROTEIN_REFERENCE_MAX_BMI * heightM * heightM) : weight;
}

interface MacroOptions {
  /** Enables the obesity cap on protein (see proteinReferenceWeight). */
  heightCm?: number;
  proteinGramsPerKg?: number;
  fatPercentageOfTotal?: number;
}

/**
 * Protein from body weight, fats as a share of calories, carbs fill the rest.
 * If protein + fats alone exceed the target, fats are reduced so the macros always add up to the calories.
 * `proteinRatio` is the resulting grams per kg of actual body weight.
 */
export function calculateMacros(
  targetCalories: number,
  weightKg: number,
  { heightCm, proteinGramsPerKg = DEFAULT_PROTEIN_G_PER_KG, fatPercentageOfTotal = DEFAULT_FAT_PERCENT }: MacroOptions = {}
): MacroTargets {
  const proteinGrams = Math.round(proteinReferenceWeight(weightKg, heightCm) * proteinGramsPerKg);
  const proteinCalories = proteinGrams * KCAL_PER_GRAM.protein;

  const fatCalories = Math.min(
    targetCalories * (fatPercentageOfTotal / 100),
    Math.max(0, targetCalories - proteinCalories)
  );
  const fatsGrams = Math.round(fatCalories / KCAL_PER_GRAM.fats);

  const carbCalories = Math.max(0, targetCalories - proteinCalories - fatsGrams * KCAL_PER_GRAM.fats);
  const carbsGrams = Math.round(carbCalories / KCAL_PER_GRAM.carbs);

  const proteinRatio = weightKg > 0 ? Math.round((proteinGrams / weightKg) * 10) / 10 : proteinGramsPerKg;
  return { calories: targetCalories, proteinGrams, carbsGrams, fatsGrams, proteinRatio };
}

export interface NutritionStats {
  bmr: number;
  tdee: number;
  targetCalories: number;
  macros: MacroTargets;
}

export function computeTraineeNutritionStats(
  trainee: Pick<Trainee, 'weight' | 'height' | 'age' | 'gender' | 'activityLevel' | 'goal'>
): NutritionStats {
  const bmr = calculateBMR(trainee.weight, trainee.height, trainee.age, trainee.gender);
  const tdee = calculateTDEE(bmr, trainee.activityLevel);
  const targetCalories = calculateTargetCalories(tdee, trainee.goal, trainee.gender);
  const macros = calculateMacros(targetCalories, trainee.weight, { heightCm: trainee.height });
  return { bmr, tdee, targetCalories, macros };
}
