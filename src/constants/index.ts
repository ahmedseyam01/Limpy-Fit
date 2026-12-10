import type { ActivityLevel, Goal } from '../types/nutrition';

export const STORAGE_KEYS = {
  session: 'limby_session',
  /** Which account the cached data below belongs to. */
  cacheOwner: 'limby_cache_owner',
  coachProfile: 'limby_coach_profile',
  trainees: 'limby_trainees',
  traineesBackup: 'limby_trainees_backup',
  plans: 'limby_plans',
  plansBackup: 'limby_plans_backup',
  deletedIds: 'limby_deleted_ids',
  firebaseConfig: 'limby_firebase_config'
} as const;

/** Pre-auth keys that are no longer used (old sessions must log in again through the server). */
export const LEGACY_SESSION_KEYS = ['limby_auth_role', 'limby_active_trainee_id'] as const;

/** Per-account cached data, cleared on logout or when another account logs in on this device. */
export const ACCOUNT_CACHE_KEYS = [
  STORAGE_KEYS.trainees,
  STORAGE_KEYS.traineesBackup,
  STORAGE_KEYS.plans,
  STORAGE_KEYS.plansBackup,
  STORAGE_KEYS.coachProfile,
  STORAGE_KEYS.deletedIds
] as const;

export const WEEK_DAYS = [
  { ar: 'السبت', en: 'Saturday' },
  { ar: 'الأحد', en: 'Sunday' },
  { ar: 'الإثنين', en: 'Monday' },
  { ar: 'الثلاثاء', en: 'Tuesday' },
  { ar: 'الأربعاء', en: 'Wednesday' },
  { ar: 'الخميس', en: 'Thursday' },
  { ar: 'الجمعة', en: 'Friday' }
] as const;

export const GOAL_LABELS_AR: Record<Goal, string> = {
  fat_loss: 'تنشيف وحرق دهون 🔥',
  extreme_cut: 'تنشيف قاسي سريع ⚡',
  muscle_gain: 'تضخيم وبناء عضلات 💪',
  recomp: 'إعادة تشكيل الجسم Recomp ⚖️',
  maintenance: 'تثبيت وزن وصحة عامة 🛡️'
};

/** Fallback for trainee records saved with a missing or unknown goal. */
export const goalLabel = (goal: Goal) => GOAL_LABELS_AR[goal] ?? GOAL_LABELS_AR.fat_loss;

export const GOAL_OPTIONS: { value: Goal; label: string }[] = [
  { value: 'fat_loss', label: 'تنشيف وحرق دهون (-20% سعرات)' },
  { value: 'extreme_cut', label: 'تنشيف قاسي سريع (-30% سعرات)' },
  { value: 'muscle_gain', label: 'تضخيم وبناء عضلات (+15% سعرات)' },
  { value: 'recomp', label: 'إعادة تشكيل الجسم Recomp (-5%)' },
  { value: 'maintenance', label: 'تثبيت وزن وصحة عامة (0%)' }
];

export const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'مكتب لا يتمرن (Sedentary 1.2)' },
  { value: 'light', label: 'نشاط خفيف 1-3 أيام (Light 1.375)' },
  { value: 'moderate', label: 'نشاط متوسط 3-5 أيام (Moderate 1.55)' },
  { value: 'heavy', label: 'تمرين شديد 6-7 أيام (Heavy 1.725)' },
  { value: 'athlete', label: 'رياضي محترف / تمرينين يومياً (Athlete 1.9)' }
];

export { CREDENTIALS_EMAIL_DOMAIN, DEFAULT_TRAINEE_PASSWORD } from '../../shared/sync';

/** Coach photos bundled in /public/coach (PDF export and login screen). Swap the files to change them. */
export const COACH_PHOTOS = {
  cover: '/coach/coach-pose.jpg',
  welcome: '/coach/coach-flex.jpg',
  dumbbells: '/coach/dumbbells.jpg'
} as const;

export type AdminView = 'list' | 'plan' | 'pdf' | 'settings';
