import React from 'react';

export type ButtonVariant =
  | 'primary'
  | 'success'
  | 'secondary'
  | 'accent'
  | 'ghost'
  | 'dangerGhost';

export type ButtonSize = 'xs' | 'sm' | 'md';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-indigo-600 hover:bg-indigo-500 text-white font-medium',
  success: 'bg-emerald-600 hover:bg-emerald-500 text-white font-medium',
  secondary:
    'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100',
  accent:
    'bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold border border-teal-300/40',
  ghost: 'text-slate-400 hover:text-white',
  dangerGhost: 'text-slate-400 hover:text-red-400',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'px-2 py-0.5 text-[11px]',
  sm: 'px-2 py-1 text-xs',
  md: 'px-2.5 py-1.5 text-xs',
};

export const Button: React.FC<ButtonProps> = ({
  type = 'button',
  variant = 'secondary',
  size = 'md',
  className = '',
  ...props
}) => {
  const sizeClasses =
    variant === 'ghost' || variant === 'dangerGhost' ? '' : SIZE_CLASSES[size];

  return (
    <button
      type={type}
      className={`rounded transition-colors disabled:opacity-50 disabled:pointer-events-none ${sizeClasses} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
};