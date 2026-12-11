import type React from 'react';
import { UserPlus, Users, FileText, LogOut, Settings } from 'lucide-react';
import type { CoachProfile } from '../../types/nutrition';
import type { AdminView } from '../../constants';

interface NavbarProps {
  coachProfile: CoachProfile;
  currentView?: AdminView;
  setCurrentView?: (view: AdminView) => void;
  onOpenAddModal?: () => void;
  onLogout?: () => void;
  // Trainee View Props
  isTraineeView?: boolean;
  traineeName?: string;
  onViewPdf?: () => void;
}

/** Admin pages reachable from the top bar. Any other view (a trainee's plan, etc.) belongs to the list. */
const NAV_TABS: { view: AdminView; label: string; icon: React.ElementType }[] = [
  { view: 'list', label: 'المشتركين', icon: Users },
  { view: 'settings', label: 'الإعدادات', icon: Settings }
];

const iconButton =
  'h-9 sm:h-10 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold transition-colors cursor-pointer shrink-0';

export const Navbar: React.FC<NavbarProps> = ({
  coachProfile,
  currentView = 'list',
  setCurrentView,
  onOpenAddModal,
  onLogout,
  isTraineeView = false,
  traineeName,
  onViewPdf
}) => {
  const activeTab = currentView === 'settings' ? 'settings' : 'list';

  return (
    <nav className="no-print sticky top-0 z-40 bg-[#0A0A0A]/90 backdrop-blur-xl border-b border-white/[0.06] select-none">
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#9CFF00]/80 to-transparent" />

      <div className="w-full px-3 sm:px-8 lg:px-12 h-14 sm:h-16 flex items-center justify-between gap-3">
        {/* Brand (right in RTL) */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => setCurrentView?.('list')}
            aria-label="الرئيسية"
            className="flex items-center gap-2.5 cursor-pointer group shrink-0"
          >
            <svg viewBox="0 0 200 160" className="h-7 sm:h-8 w-auto" fill="none" aria-hidden>
              <path d="M25 15 L75 15 L45 110 L115 110 L105 145 L10 145 Z" fill="url(#nav-silver)" />
              <path
                d="M85 20 C110 10, 145 20, 155 42 C162 55, 155 70, 140 78 C165 85, 172 110, 155 130 C140 148, 100 145, 80 145 L92 115 C108 115, 130 118, 135 105 C140 92, 122 85, 105 85 L98 85 L106 60 L115 60 C128 60, 135 52, 130 40 C125 30, 105 32, 95 35 Z"
                fill="#9CFF00"
              />
              <defs>
                <linearGradient id="nav-silver" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="100%" stopColor="#9CA3AF" />
                </linearGradient>
              </defs>
            </svg>
            <span dir="ltr" className="flex flex-col items-start leading-none">
              <span className="text-sm sm:text-base font-black italic text-white tracking-tight">
                LIMBY <span className="text-[#9CFF00]">FIT</span>
              </span>
              <span className="hidden sm:block mt-1 text-[9px] font-mono font-bold tracking-[0.3em] text-gray-500 uppercase">
                {isTraineeView ? 'Client portal' : 'Coach admin'}
              </span>
            </span>
          </button>

          <span className="hidden md:block h-7 w-px bg-white/10" />

          <div className="hidden md:flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#9CFF00] shadow-[0_0_8px_#9CFF00] shrink-0" />
            <span className="text-xs font-bold text-gray-300 truncate">
              {isTraineeView ? `أهلاً، ${traineeName || 'المتدرب'}` : coachProfile.name}
            </span>
          </div>
        </div>

        {/* Actions (left in RTL) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isTraineeView ? (
            onViewPdf && (
              <button
                type="button"
                onClick={onViewPdf}
                className={`${iconButton} px-3 sm:px-4 bg-[#161616] hover:bg-[#1f1f1f] border border-white/10 text-white`}
              >
                <FileText className="w-4 h-4 text-[#9CFF00]" />
                <span>نظامي PDF</span>
              </button>
            )
          ) : (
            <>
              {setCurrentView && (
                <div role="tablist" aria-label="صفحات لوحة التحكم" className="flex items-center p-1 rounded-xl bg-[#141414] border border-white/[0.06]">
                  {NAV_TABS.map(({ view, label, icon: Icon }) => {
                    const active = activeTab === view;
                    return (
                      <button
                        key={view}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={label}
                        title={label}
                        onClick={() => setCurrentView(view)}
                        className={`h-7 sm:h-8 px-2.5 sm:px-3 rounded-lg flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          active ? 'bg-[#262626] text-white shadow-sm' : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${active ? 'text-[#9CFF00]' : ''}`} />
                        <span className="hidden sm:inline">{label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {onOpenAddModal && (
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  aria-label="إضافة مشترك جديد"
                  className={`${iconButton} px-3 sm:px-4 bg-[#9CFF00] hover:bg-[#B4FF3D] text-black font-black active:scale-95`}
                >
                  <UserPlus className="w-4 h-4 stroke-[2.5]" />
                  <span className="hidden min-[420px]:inline">مشترك جديد</span>
                </button>
              )}
            </>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              aria-label="تسجيل الخروج"
              title="تسجيل الخروج"
              className={`${iconButton} w-9 sm:w-10 text-gray-400 hover:text-red-400 hover:bg-red-500/10 border border-white/10 hover:border-red-500/30`}
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};
