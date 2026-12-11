import React, { useState } from 'react';
import type { Trainee, DietPlan, CoachProfile, ProgressLog } from '../../types/nutrition';
import { goalLabel } from '../../constants';
import { createDefaultPlan, getWeekSchedule, todayWeekIndex, hasMacros, isFreeTextItem, mealMacros, sumMacros } from '../../utils/plan';
import { todayIso } from '../../utils/date';
import { sortLogsByDate } from '../../utils/progress';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Dumbbell, Droplet, Moon, CheckCircle2, Scale, Plus, Clock, ArrowRightLeft, Apple, Info, Trash2 } from 'lucide-react';

type PortalTab = 'plan' | 'progress' | 'notes';

const PORTAL_TABS: { id: PortalTab; label: string; Icon: typeof Apple }[] = [
  { id: 'plan', label: 'الجدول التغذوي', Icon: Apple },
  { id: 'progress', label: 'متابعة الوزن', Icon: Scale },
  { id: 'notes', label: 'التعليمات', Icon: Info }
];

interface TraineePortalViewProps {
  trainee: Trainee;
  dietPlan?: DietPlan;
  coachProfile: CoachProfile;
  onLogout: () => void;
  onUpdateTraineeProgress: (updatedTrainee: Trainee) => void;
  onViewPdf: () => void;
}

export const TraineePortalView: React.FC<TraineePortalViewProps> = ({
  trainee,
  dietPlan,
  coachProfile,
  onLogout,
  onUpdateTraineeProgress,
  onViewPdf
}) => {
  const today = todayWeekIndex();
  const [activeDayIndex, setActiveDayIndex] = useState<number>(today);
  const [activeTab, setActiveTab] = useState<PortalTab>('plan');
  
  // New Progress Log Input
  const [newWeight, setNewWeight] = useState<number | ''>(trainee.weight);
  const [showLogModal, setShowLogModal] = useState(false);
  const [newDate, setNewDate] = useState(todayIso);
  const [logToDelete, setLogToDelete] = useState<ProgressLog | null>(null);

  const daysSchedule = getWeekSchedule(dietPlan ?? createDefaultPlan(trainee.id, trainee.name));
  const currentDay = daysSchedule[activeDayIndex] || daysSchedule[0];
  const currentMeals = currentDay.meals;

  // Total macros for the selected day
  const { calories: dayCalories, protein: dayProtein, carbs: dayCarbs, fats: dayFats } = sumMacros(currentMeals);

  const targetCal = dietPlan?.targetMacros.calories || 2000;
  const targetProt = dietPlan?.targetMacros.proteinGrams || 150;

  /** Newest first, whatever order the server returned them in. */
  const progressLogs = sortLogsByDate(trainee.progressLogs).reverse();

  /** Saves logs newest first; the trainee's current weight is the most recent entry. */
  const saveLogs = (logs: ProgressLog[]) => {
    const sorted = sortLogsByDate(logs).reverse();
    onUpdateTraineeProgress({ ...trainee, weight: sorted[0]?.weight ?? trainee.weight, progressLogs: sorted });
  };

  const openLogModal = () => {
    setNewWeight(trainee.weight);
    setNewDate(todayIso());
    setShowLogModal(true);
  };

  const handleAddProgressLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWeight || newWeight <= 0) return;
    saveLogs([{ id: `p-${Date.now()}`, date: newDate || todayIso(), weight: newWeight }, ...progressLogs]);
    setShowLogModal(false);
  };

  const handleDeleteLog = () => {
    if (logToDelete) saveLogs(progressLogs.filter(l => l.id !== logToDelete.id));
    setLogToDelete(null);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#0A0A0A] text-white font-sans">
      <div className="flex-1">
      {/* Official LIMBY FIT Navbar */}
      <Navbar
        coachProfile={coachProfile}
        isTraineeView={true}
        traineeName={trainee.name}
        onViewPdf={onViewPdf}
        onLogout={onLogout}
      />

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
        
        {/* Plan header */}
        <section className="bg-[#141414] border border-white/[0.07] rounded-2xl p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <span dir="ltr" className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold tracking-[0.2em] uppercase text-gray-500">
                <span className="w-1.5 h-1.5 rounded-full bg-[#9CFF00]" />
                by <span className="text-[#9CFF00]">Coach Ahmed</span>
              </span>
              <h2 className="mt-2 text-xl sm:text-2xl font-black text-white tracking-tight truncate">
                {dietPlan?.planName || `نظام ${trainee.name} الأسبوعي`}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="bg-[#0D0D0D] border border-white/10 rounded-lg px-2.5 py-1 text-gray-400">
                  الوزن <b dir="ltr" className="text-white">{trainee.weight} كجم</b>
                </span>
                <span className="bg-[#0D0D0D] border border-white/10 rounded-lg px-2.5 py-1 text-gray-400">
                  الهدف <b className="text-white">{goalLabel(trainee.goal)}</b>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 shrink-0 sm:w-56">
              <div className="bg-[#0D0D0D] border border-white/10 rounded-xl px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-[11px] text-gray-500">
                  <Droplet className="w-3.5 h-3.5 text-sky-400" /> مياه يومياً
                </span>
                <span dir="ltr" className="block mt-1 text-lg font-black text-white text-right">{dietPlan?.hydrationLiters || 4} L</span>
              </div>
              <div className="bg-[#0D0D0D] border border-white/10 rounded-xl px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-[11px] text-gray-500">
                  <Moon className="w-3.5 h-3.5 text-amber-400" /> ساعات نوم
                </span>
                <span dir="ltr" className="block mt-1 text-lg font-black text-white text-right">{dietPlan?.sleepHours || 8} h</span>
              </div>
            </div>
          </div>
        </section>

        {/* Tabs */}
        <div role="tablist" className="grid grid-cols-3 gap-1 bg-[#141414] border border-white/[0.07] p-1 rounded-xl">
          {PORTAL_TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`h-10 px-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  active ? 'bg-[#262626] text-white shadow-sm' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#9CFF00]' : ''}`} />
                <span className="truncate">{label}</span>
                {id === 'progress' && progressLogs.length > 0 && (
                  <span className="text-[10px] font-bold bg-white/10 text-gray-300 rounded-md px-1.5">{progressLogs.length}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: 7-DAY DIET PLAN VIEW */}
        {activeTab === 'plan' && (
          <div className="space-y-5">
            
            {/* Day selector */}
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 sm:gap-2">
              {daysSchedule.map((d, idx) => {
                const active = activeDayIndex === idx;
                return (
                  <button
                    key={d.dayIndex}
                    onClick={() => setActiveDayIndex(idx)}
                    className={`relative h-14 rounded-xl text-center transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#9CFF00] text-black border-[#9CFF00]'
                        : 'bg-[#141414] text-gray-300 border-white/[0.07] hover:border-white/20'
                    }`}
                  >
                    <span className={`block text-[10px] font-bold leading-tight ${active ? 'text-black/60' : idx === today ? 'text-[#9CFF00]' : 'text-gray-500'}`}>
                      {idx === today ? 'النهارده' : `اليوم ${idx + 1}`}
                    </span>
                    <span className="block text-xs sm:text-sm font-black mt-0.5 leading-tight">{d.dayNameAr}</span>
                  </button>
                );
              })}
            </div>

            {/* Workout of the day */}
            <div className="bg-[#141414] border border-white/[0.07] rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#9CFF00]/10 text-[#9CFF00] flex items-center justify-center shrink-0">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] text-gray-500 block">تمرين {daysSchedule[activeDayIndex]?.dayNameAr}</span>
                <h3 className="text-sm sm:text-base font-bold text-white truncate">
                  {daysSchedule[activeDayIndex]?.workoutFocus || 'راحة واستشفاء'}
                </h3>
              </div>
            </div>

            {/* Day totals */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { label: 'السعرات', value: Math.round(dayCalories), unit: 'kcal', target: targetCal, color: 'bg-[#9CFF00]', text: 'text-[#9CFF00]' },
                { label: 'بروتين', value: Math.round(dayProtein), unit: 'g', target: targetProt, color: 'bg-sky-400', text: 'text-sky-400' },
                { label: 'كارب', value: Math.round(dayCarbs), unit: 'g', target: 0, color: 'bg-amber-400', text: 'text-amber-400' },
                { label: 'دهون', value: Math.round(dayFats), unit: 'g', target: 0, color: 'bg-rose-400', text: 'text-rose-400' }
              ].map(m => (
                <div key={m.label} className="bg-[#141414] border border-white/[0.07] rounded-xl p-3">
                  <span className={`text-[11px] font-bold ${m.text}`}>{m.label}</span>
                  <div dir="ltr" className="mt-1 flex items-baseline gap-1 justify-end">
                    <span className="text-xl font-black text-white">{m.value}</span>
                    <span className="text-[11px] text-gray-500">{m.target ? `/ ${m.target} ${m.unit}` : m.unit}</span>
                  </div>
                  {m.target > 0 && (
                    <div className="mt-2 h-1 rounded-full bg-white/[0.06] overflow-hidden" dir="ltr">
                      <div className={`h-full rounded-full ${m.color}`} style={{ width: `${Math.min(100, (m.value / m.target) * 100)}%` }} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Meals List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-white">وجبات {currentDay.dayNameAr}</h3>
                <span className="text-xs text-gray-500">{currentMeals.length} وجبات</span>
              </div>

              {currentMeals.map((meal, mIdx) => (
                <div 
                  key={meal.id || mIdx}
                  className="bg-[#141414] border border-white/[0.07] rounded-2xl p-4 sm:p-5 space-y-4"
                >
                  {/* Meal Header */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#9CFF00]/10 border border-[#9CFF00]/25 text-[#9CFF00] font-black text-xs flex items-center justify-center shrink-0">
                        {mIdx + 1}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm sm:text-base font-bold text-white truncate">{meal.titleAr.replace(/^\s*\d+\s*[.\-)]\s*/, '')}</h4>
                        {meal.timing && (
                          <span className="text-[11px] text-gray-400 flex items-center gap-1 font-mono mt-0.5">
                            <Clock className="w-3 h-3 text-[#9CFF00]" />
                            {meal.timing}
                          </span>
                        )}
                      </div>
                    </div>

                    {meal.totalCalories > 0 && (
                      <div dir="ltr" className="bg-[#0A0A0A] border border-[#222] px-3 py-1 rounded-xl text-xs font-mono font-bold text-[#9CFF00]">
                        {meal.totalCalories} kcal
                      </div>
                    )}
                  </div>

                  {/* Food Items */}
                  <div className="space-y-3">
                    {!meal.items.some(item => item.foodNameAr) && (
                      <p className="text-xs text-gray-500">الكابتن لسه مكتبش الوجبة دي.</p>
                    )}
                    {meal.items.filter(item => item.foodNameAr).map((item, itemIdx) =>
                      isFreeTextItem(item) ? (
                        <p key={itemIdx} className="bg-[#0D0D0D] border border-[#222222] rounded-2xl p-3 text-xs sm:text-sm font-bold text-white whitespace-pre-line leading-relaxed">
                          {item.foodNameAr}
                        </p>
                      ) : (
                        <div key={itemIdx} className="bg-[#0D0D0D] border border-[#222222] rounded-2xl p-3 space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#9CFF00] shrink-0"></span>
                              <span>{item.foodNameAr}</span>
                            </span>
                            <span className="self-start sm:self-auto text-xs font-black text-[#9CFF00] bg-[#161616] px-2.5 py-1 rounded-lg border border-[#262626] flex items-center gap-1 shrink-0">
                              <Scale className="w-3.5 h-3.5 text-[#9CFF00]" />
                              <span>الكمية: {item.grams} جرام</span>
                            </span>
                          </div>

                          {item.alternatives && item.alternatives.length > 0 && (
                            <div className="pt-2 border-t border-[#1C1C1C] space-y-1">
                              <span className="text-[11px] text-[#9CFF00] font-bold flex items-center gap-1">
                                <ArrowRightLeft className="w-3 h-3" />
                                البدائل المتاحة بنفس القيمة:
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {item.alternatives.map((alt, altIdx) => (
                                  <div key={altIdx} className="bg-[#141414] border border-[#222] p-2 rounded-xl text-[11px] flex items-center justify-between text-gray-300">
                                    <span>🔄 {alt.foodNameAr}</span>
                                    <span className="font-bold text-[#9CFF00]">{alt.grams}ج</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    )}
                  </div>

                  {/* Meal macros (only the values the coach actually entered) */}
                  {hasMacros(mealMacros(meal)) && (
                    <div className="grid grid-cols-3 gap-1.5 text-[11px] sm:text-xs">
                      <span className="bg-[#141414] border border-[#222] px-2 py-1 rounded-lg text-gray-300 text-center">🥩 بروتين: <b className="text-white">{meal.totalProtein || 0}ج</b></span>
                      <span className="bg-[#141414] border border-[#222] px-2 py-1 rounded-lg text-gray-300 text-center">🍚 كارب: <b className="text-white">{meal.totalCarbs || 0}ج</b></span>
                      <span className="bg-[#141414] border border-[#222] px-2 py-1 rounded-lg text-gray-300 text-center">🥑 دهون: <b className="text-white">{meal.totalFats || 0}ج</b></span>
                    </div>
                  )}

                  {/* Meal Notes */}
                  {meal.notes && (
                    <div className="p-2.5 bg-[#0D0D0D] border border-[#222] rounded-xl text-xs text-gray-300">
                      💡 <span className="font-bold text-white">طريقة التحضير/ملاحظة:</span> {meal.notes}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Daily Workout Exercises Card for Trainee */}
            {currentDay.exercises && currentDay.exercises.length > 0 && (
              <div className="bg-[#141414] border border-[#262626] rounded-3xl p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-[#222222] pb-3">
                  <h3 className="text-base font-black text-white flex items-center gap-2">
                    <Dumbbell className="w-5 h-5 text-[#9CFF00]" />
                    <span>جدول تمارين يوم ({currentDay.dayNameAr}) 🏋️‍♂️</span>
                  </h3>
                  <span className="text-xs font-mono font-bold text-[#9CFF00] bg-[#0A0A0A] border border-[#222] px-3 py-1 rounded-xl">
                    {currentDay.exercises.length} تمارين
                  </span>
                </div>

                <div className="space-y-3">
                  {currentDay.exercises.map((ex, exIdx) => (
                    <div 
                      key={ex.id || exIdx}
                      className="bg-[#0D0D0D] border border-[#222222] hover:border-[#9CFF00]/30 rounded-2xl p-4 space-y-2 transition-all"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-[#1C1C1C] pb-2">
                        <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-[#9CFF00]/10 border border-[#9CFF00]/30 text-[#9CFF00] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                            #{exIdx + 1}
                          </span>
                          <span>{ex.nameAr}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-mono pt-1 text-gray-300">
                        <span className="bg-[#141414] border border-[#222] px-2.5 py-1 rounded-lg">
                          🔥 <span className="text-[#9CFF00] font-bold">{ex.sets}</span> جولات
                        </span>
                        <span className="bg-[#141414] border border-[#222] px-2.5 py-1 rounded-lg">
                          🎯 <bdi dir="ltr" className="text-white font-bold">{ex.reps}</bdi> تكرارات
                        </span>
                        {!!ex.restSeconds && (
                          <span className="bg-[#141414] border border-[#222] px-2.5 py-1 rounded-lg">
                            ⏱️ <span className="text-gray-400 font-bold">{ex.restSeconds}ث</span> راحة
                          </span>
                        )}
                      </div>

                      {ex.notes && (
                        <div className="text-[11px] text-gray-400 bg-[#141414] p-2 rounded-xl border border-[#1C1C1C] mt-2">
                          💡 <span className="text-gray-200 font-semibold">ملاحظة التكنيك:</span> {ex.notes}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: WEIGHT & PROGRESS LOGS */}
        {activeTab === 'progress' && (
          <div className="space-y-6">
            <div className="bg-[#141414] border border-[#262626] rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <Scale className="w-5 h-5 text-[#9CFF00]" />
                    <span>متابعة الوزن والقياسات الأسبوعية</span>
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    سجل وزنك أسبوعياً صباحاً على معدة فارغة لمتابعة نسبة النزول مع الكابتن.
                  </p>
                </div>

                <button
                  onClick={openLogModal}
                  className="bg-[#9CFF00] hover:bg-[#8BE600] text-black font-black px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-[0_0_15px_rgba(156,255,0,0.3)] transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>تسجيل وزن جديد</span>
                </button>
              </div>

              {/* Progress Logs List */}
              <div className="space-y-2.5 pt-2">
                {progressLogs.length === 0 ? (
                  <div className="text-center py-8 text-xs text-gray-500">
                    لا يوجد قياسات مسجلة بعد. اضغط "تسجيل وزن جديد" للبدء.
                  </div>
                ) : (
                  progressLogs.map((log, lIdx) => (
                    <div 
                      key={log.id || lIdx}
                      className="bg-[#0A0A0A] border border-[#222222] p-3.5 rounded-2xl flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-[#222] border border-[#333] font-mono text-[#9CFF00] font-bold text-xs flex items-center justify-center">
                          #{progressLogs.length - lIdx}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-white block">قياس يوم {log.date}</span>
                          <span className="text-[11px] text-gray-500 font-mono">تسجيل المشترك</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-base font-black text-[#9CFF00] font-mono">{log.weight} كجم</span>
                        <button
                          type="button"
                          onClick={() => setLogToDelete(log)}
                          aria-label="حذف القياس"
                          title="حذف القياس"
                          className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: COACH INSTRUCTIONS & SUPPLEMENTS */}
        {activeTab === 'notes' && (
          <div className="space-y-6">
            {/* General Instructions */}
            <div className="bg-[#141414] border border-[#262626] rounded-3xl p-6 space-y-4">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#9CFF00]" />
                <span>التعليمات الذهبية من الكابتن ({coachProfile.name})</span>
              </h3>

              <div className="space-y-2.5">
                {coachProfile.generalInstructions.map((inst, idx) => (
                  <div 
                    key={idx}
                    className="p-3 bg-[#0D0D0D] border border-[#222222] rounded-2xl text-xs text-gray-300 flex items-start gap-2.5"
                  >
                    <span className="w-5 h-5 rounded-lg bg-[#9CFF00]/10 text-[#9CFF00] font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{inst}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Supplements List */}
            {dietPlan?.supplements && dietPlan.supplements.length > 0 && (
              <div className="bg-[#141414] border border-[#262626] rounded-3xl p-6 space-y-4">
                <h3 className="text-base font-black text-white flex items-center gap-2">
                  <span>المكملات الغذائية الموصى بها</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dietPlan.supplements.map((supp, sIdx) => (
                    <div 
                      key={sIdx}
                      className="p-3.5 bg-[#0D0D0D] border border-[#222] rounded-2xl text-xs font-medium text-gray-200 flex items-center gap-2.5"
                    >
                      <span className="text-[#9CFF00]">💊</span>
                      <span>{supp}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Coach Specific Notes */}
            {dietPlan?.coachNotes && (
              <div className="bg-[#141414] border border-[#9CFF00]/30 rounded-3xl p-6 space-y-2">
                <span className="text-xs font-bold text-[#9CFF00] block">📝 ملاحظات خاصة بـ {trainee.name}:</span>
                <p className="text-xs text-gray-300 leading-relaxed bg-[#0D0D0D] p-3 rounded-2xl border border-[#222] whitespace-pre-line">
                  {dietPlan.coachNotes}
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      {logToDelete && (
        <ConfirmDialog
          title="حذف القياس؟"
          message={`قياس يوم ${logToDelete.date} (${logToDelete.weight} كجم) هيتمسح.`}
          confirmLabel="حذف"
          onCancel={() => setLogToDelete(null)}
          onConfirm={handleDeleteLog}
        />
      )}

      {/* MODAL FOR LOGGING NEW WEIGHT */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#161616] border border-[#2A2A2A] rounded-3xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-black text-white">تسجيل الوزن الأسبوعي الجديد</h3>
            <p className="text-xs text-gray-400">أدخل وزنك الصبح على معدة فاضية بالكيلوجرام.</p>

            <form onSubmit={handleAddProgressLog} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1.5">الوزن الحالي (كجم)</label>
                <input
                  type="number"
                  step="0.1"
                  min="20"
                  max="300"
                  required
                  value={newWeight || ''}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setNewWeight(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-[#0A0A0A] border border-[#262626] focus:border-[#9CFF00] text-[#9CFF00] rounded-xl py-3 text-center text-lg font-black outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-300 mb-1.5">تاريخ القياس</label>
                <input
                  type="date"
                  dir="ltr"
                  required
                  max={todayIso()}
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full bg-[#0A0A0A] border border-[#262626] focus:border-[#9CFF00] text-white rounded-xl py-2.5 px-3 text-center text-sm outline-none [color-scheme:dark]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="w-1/2 py-2.5 rounded-xl bg-[#262626] text-gray-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-xl bg-[#9CFF00] text-black text-xs font-black shadow-[0_0_15px_rgba(156,255,0,0.3)] transition-all cursor-pointer"
                >
                  حفظ الوزن 💾
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      </div>

      {/* FOOTER */}
      <Footer className="mt-6" />
    </div>
  );
};
