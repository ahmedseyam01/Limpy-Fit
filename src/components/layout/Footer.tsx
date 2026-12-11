import React from 'react';
import { DeveloperCredit } from './DeveloperCredit';

interface FooterProps {
  className?: string;
  isLight?: boolean;
}

const Brand: React.FC<{ isLight: boolean; className?: string }> = ({ isLight, className = '' }) => (
  <span className={`font-black italic tracking-tight ${className}`}>
    <span className={isLight ? 'text-gray-900' : 'text-white'}>LIMBY</span>{' '}
    <span className="text-[#9CFF00]">FIT</span>
  </span>
);

/**
 * Desktop: one line, brand on the left and developer credit on the right.
 * Phones: a centered brand over one short line, so nothing wraps or looks unbalanced.
 */
export const Footer: React.FC<FooterProps> = ({ className = '', isLight = false }) => {
  const creditColor = isLight ? 'text-gray-900' : 'text-[#9CFF00]';
  return (
    <footer
      dir="ltr"
      className={`no-print border-t select-none text-gray-500 ${
        isLight ? 'bg-gray-100 border-gray-300' : 'bg-[#0A0A0A] border-white/[0.06]'
      } ${className}`}
    >
      {/* Phones */}
      <div className="sm:hidden px-4 py-4 flex flex-col items-center gap-1.5 text-center">
        <Brand isLight={isLight} className="text-sm" />
        <p className="text-[11px]">
          © 2026 <span className="mx-1 text-white/20">·</span> Developed by{' '}
          <DeveloperCredit className={`font-semibold ${creditColor}`} />
        </p>
      </div>

      {/* Tablets and up */}
      <div className="hidden sm:flex max-w-6xl mx-auto px-8 py-5 items-center justify-between gap-4 text-sm">
        <div className="flex items-center gap-2">
          <Brand isLight={isLight} className="text-base" />
          <span className={isLight ? 'text-gray-300' : 'text-white/15'}>|</span>
          <span>© 2026 · All rights reserved</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span>Designed & developed by</span>
          <DeveloperCredit className={`font-bold ${creditColor}`} />
        </div>
      </div>
    </footer>
  );
};
