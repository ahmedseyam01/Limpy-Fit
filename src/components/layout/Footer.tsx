import React from 'react';
import { DeveloperCredit } from './DeveloperCredit';

interface FooterProps {
  className?: string;
  isLight?: boolean;
}

/** One quiet line: brand and year on one side, developer credit on the other (stacked on phones). */
export const Footer: React.FC<FooterProps> = ({ className = '', isLight = false }) => {
  const muted = 'text-gray-500';
  return (
    <footer
      dir="ltr"
      className={`no-print border-t select-none ${
        isLight ? 'bg-gray-100 border-gray-300' : 'bg-[#0A0A0A] border-white/[0.06]'
      } ${className}`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-1.5 sm:gap-4 text-xs sm:text-sm">
        <div className={`flex items-center gap-2 ${muted}`}>
          <span className="font-black italic tracking-tight text-sm sm:text-base">
            <span className={isLight ? 'text-gray-900' : 'text-white'}>LIMBY</span>{' '}
            <span className="text-[#9CFF00]">FIT</span>
          </span>
          <span className={isLight ? 'text-gray-300' : 'text-white/15'}>|</span>
          <span>© 2026 · All rights reserved</span>
        </div>

        <div className={`flex items-center gap-1.5 ${muted}`}>
          <span>Designed & developed by</span>
          <DeveloperCredit className={`text-xs sm:text-sm font-bold ${isLight ? 'text-gray-900' : 'text-[#9CFF00]'}`} />
        </div>
      </div>
    </footer>
  );
};
