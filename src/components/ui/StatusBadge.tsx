import React from 'react';

export type StatusBadgeTone =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

export interface StatusBadgeProps {
  tone?: StatusBadgeTone;
  mono?: boolean;
  uppercase?: boolean;
  className?: string;
  children: React.ReactNode;
}

const TONE_CLASSES: Record<StatusBadgeTone, string> = {
  neutral: 'bg-slate-800 text-slate-300 border-slate-700',
  info: 'bg-indigo-950/80 text-indigo-300 border-indigo-700/70',
  success: 'bg-emerald-950/60 text-emerald-200 border-emerald-700',
  warning: 'bg-amber-950/60 text-amber-200 border-amber-700',
  error: 'bg-red-950/60 text-red-200 border-red-700',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = 'neutral',
  mono = true,
  uppercase = false,
  className = '',
  children,
}) => (
  <span
    className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] leading-tight ${
      mono ? 'font-mono' : ''
    } ${uppercase ? 'uppercase' : ''} ${TONE_CLASSES[tone]} ${className}`}
  >
    {children}
  </span>
);