import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import type { Trainee, DietPlan, CoachProfile } from '../../types/nutrition';
import { getWeekSchedule } from '../../utils/plan';
import { Printer, ArrowRight } from 'lucide-react';
import {
  AnalysisPage, BackCoverPage, CoverPage, DayPage, GuidelinesPage, WeekOverviewPage, WelcomePage, WorkoutPage,
  hasWorkoutPlan, type PdfContext
} from './PdfPages';

interface PdfExportViewProps {
  trainee: Trainee;
  plan: DietPlan;
  coachProfile: CoachProfile;
  onBack: () => void;
}

/** Width of one A4 sheet in CSS px (see .pdf-sheet in index.css). */
const SHEET_WIDTH = 793;

/** Scales the fixed-size A4 sheets down to fit narrow screens; printing always uses full size. */
function useFitScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / SHEET_WIDTH));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, scale };
}

export const PdfExportView: React.FC<PdfExportViewProps> = ({ trainee, plan, coachProfile, onBack }) => {
  const { ref, scale } = useFitScale();

  // Browsers name the saved PDF after the page title, so use the trainee's name while this view is open.
  useEffect(() => {
    const previous = document.title;
    const name = trainee.name.trim();
    document.title = name ? `${name} - Nutrition Plan` : previous;
    return () => {
      document.title = previous;
    };
  }, [trainee.name]);
  const days = getWeekSchedule(plan);
  const withWorkout = hasWorkoutPlan(days);

  // cover, welcome, analysis, week, 7 days, [workout], guidelines, back cover
  const total = 4 + days.length + (withWorkout ? 1 : 0) + 2;
  const ctx: PdfContext = { trainee, plan, coach: coachProfile, days, total };
  let page = 0;
  const next = () => ++page;

  return (
    <div className="space-y-6 pb-24 select-none">
      <div className="no-print bg-[#161616] border border-[#2A2A2A] rounded-3xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 relative shadow-xl">
        <button
          onClick={onBack}
          className="flex items-center justify-center gap-2 text-xs font-bold text-gray-300 hover:text-white bg-[#222222] hover:bg-[#2A2A2A] px-4 py-2.5 rounded-2xl transition-colors cursor-pointer w-full sm:w-auto"
        >
          <ArrowRight className="w-4 h-4 text-[#9CFF00]" />
          <span>الرجوع للتعديل</span>
        </button>

        <div className="flex flex-col items-stretch sm:items-end gap-1 w-full sm:w-auto">
          <button
            onClick={() => window.print()}
            className="bg-[#9CFF00] hover:bg-[#8BE600] text-black font-black px-5 py-3 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(156,255,0,0.35)] transition-all cursor-pointer w-full sm:w-auto"
          >
            <Printer className="w-4 h-4 stroke-[2.5]" />
            <span>حفظ PDF أو طباعة</span>
          </button>
          <span className="text-[11px] text-gray-500 text-center sm:text-left">
            لحفظه كملف: اختار «Save as PDF» وفعّل «Background graphics» من نافذة الطباعة
          </span>
        </div>
      </div>

      <div ref={ref} className="w-full">
        <div className="pdf-doc mx-auto flex flex-col items-center gap-6" style={{ zoom: scale }}>
          <CoverPage {...ctx} page={next()} />
          <WelcomePage {...ctx} page={next()} />
          <AnalysisPage {...ctx} page={next()} />
          <WeekOverviewPage {...ctx} page={next()} />
          {days.map(day => (
            <DayPage key={day.dayIndex} {...ctx} day={day} page={next()} />
          ))}
          {withWorkout && <WorkoutPage {...ctx} page={next()} />}
          <GuidelinesPage {...ctx} page={next()} />
          <BackCoverPage {...ctx} page={next()} />
        </div>
      </div>
    </div>
  );
};
