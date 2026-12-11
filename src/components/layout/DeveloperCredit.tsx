import React from 'react';
import { Phone } from 'lucide-react';

export const DEVELOPER_PHONE = '01205298585';
/** WhatsApp chat with the developer (Egypt +20, leading 0 dropped). */
export const DEVELOPER_LINK = `https://wa.me/2${DEVELOPER_PHONE}`;

/**
 * "Ahmed Seyam" as a link to the developer's WhatsApp. Hovering shows the number in a small bubble;
 * on phones a tap opens the chat.
 */
export const DeveloperCredit: React.FC<{ className?: string }> = ({ className = '' }) => (
  <a
    href={DEVELOPER_LINK}
    target="_blank"
    rel="noopener noreferrer"
    title={DEVELOPER_PHONE}
    className={`group relative inline-block whitespace-nowrap hover:underline underline-offset-4 cursor-pointer ${className}`}
  >
    Ahmed Seyam
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 flex items-center gap-1.5 rounded-lg bg-[#9CFF00] text-black px-2.5 py-1 text-[11px] font-mono font-black tracking-normal normal-case opacity-0 translate-y-1 transition-all group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 shadow-[0_6px_20px_rgba(156,255,0,0.35)]"
    >
      <Phone className="w-3 h-3" />
      {DEVELOPER_PHONE}
      <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[#9CFF00]" />
    </span>
  </a>
);
