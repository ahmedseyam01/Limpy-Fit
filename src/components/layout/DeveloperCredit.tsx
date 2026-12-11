import React from 'react';
import { MessageCircle } from 'lucide-react';

export const DEVELOPER_PHONE = '01205298585';
/** WhatsApp chat with the developer (Egypt +20, leading 0 dropped). */
export const DEVELOPER_LINK = `https://wa.me/2${DEVELOPER_PHONE}`;

/**
 * "Ahmed Seyam" as a link to the developer's WhatsApp. Hovering shows a small card with the number;
 * on phones a tap opens the chat.
 */
export const DeveloperCredit: React.FC<{ className?: string; children?: React.ReactNode }> = ({ className = '', children }) => (
  <a
    href={DEVELOPER_LINK}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`Ahmed Seyam on WhatsApp ${DEVELOPER_PHONE}`}
    className={`group relative inline-block whitespace-nowrap cursor-pointer underline decoration-transparent decoration-1 underline-offset-4 transition-colors hover:decoration-current ${className}`}
  >
    {children ?? 'Ahmed Seyam'}
    <span
      role="tooltip"
      dir="ltr"
      className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-3 -translate-x-1/2 translate-y-1 opacity-0 transition duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
    >
      <span className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#161616] py-2 pl-2 pr-3.5 shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#9CFF00]/10 text-[#9CFF00]">
          <MessageCircle className="h-3.5 w-3.5" />
        </span>
        <span className="flex flex-col text-left leading-tight">
          <span className="font-sans text-[10px] font-semibold normal-case tracking-normal text-gray-400">WhatsApp</span>
          <span className="font-mono text-xs font-bold normal-case tracking-wide text-white">{DEVELOPER_PHONE}</span>
        </span>
      </span>
      <span className="absolute left-1/2 top-full -mt-[5px] h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b border-r border-white/10 bg-[#161616]" />
    </span>
  </a>
);
