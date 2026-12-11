import React from 'react';
import { DeveloperCredit } from './DeveloperCredit';

interface FooterProps {
  className?: string;
  isLight?: boolean;
}

/** Brand and year on one side, a signed developer badge on the other (stacked on phones). */
export const Footer: React.FC<FooterProps> = ({ className = '', isLight = false }) => (
  <footer
    dir="ltr"
    className={`no-print relative select-none ${isLight ? 'bg-gray-100' : 'bg-[#080808]'} ${className}`}
  >
    {/* Hairline with a soft green center */}
    <div className={`h-px w-full ${isLight ? 'bg-gray-300' : 'bg-gradient-to-r from-white/[0.04] via-[#9CFF00]/40 to-white/[0.04]'}`} />

    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="flex flex-col items-center sm:items-start gap-1">
        <span className="font-black italic tracking-tight text-base leading-none">
          <span className={isLight ? 'text-gray-900' : 'text-white'}>LIMBY</span>{' '}
          <span className="text-[#9CFF00]">FIT</span>
        </span>
        <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-gray-500">
          © 2026 · All rights reserved
        </span>
      </div>

      <DeveloperCredit
        className={`no-underline hover:no-underline rounded-full border pl-1.5 pr-4 py-1.5 transition-colors ${
          isLight
            ? 'bg-white border-gray-300 hover:border-gray-400'
            : 'bg-gradient-to-b from-[#161616] to-[#0E0E0E] border-white/10 hover:border-[#9CFF00]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_24px_rgba(0,0,0,0.4)]'
        }`}
      >
        <span className="flex items-center gap-2.5">
          <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#C6FF4D] to-[#7BD400] text-[11px] font-black tracking-tight text-black shadow-[0_0_14px_rgba(156,255,0,0.35)]">
            AS
          </span>
          <span className="flex flex-col items-start leading-none">
            <span className="text-[9px] font-mono font-bold uppercase tracking-[0.3em] text-gray-500">Crafted by</span>
            <span className={`mt-1 text-sm font-black tracking-wide ${isLight ? 'text-gray-900' : 'text-white'}`}>
              Ahmed <span className="text-[#9CFF00]">Seyam</span>
            </span>
          </span>
        </span>
      </DeveloperCredit>
    </div>
  </footer>
);
