import React from 'react';

export const inputBaseClasses =
  'w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100 focus:border-indigo-400 focus:outline-none';

export interface FormFieldProps {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  labelClassName?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  hint,
  error,
  className = '',
  labelClassName = 'text-slate-400',
  children,
}) => (
  <label className={`block space-y-1 ${className}`}>
    <span className={`block ${labelClassName}`}>{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
    {error && <span className="block text-[11px] text-red-400">{error}</span>}
  </label>
);

export type TextInputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const TextInput: React.FC<TextInputProps> = ({
  className = '',
  ...props
}) => <input className={`${inputBaseClasses} ${className}`} {...props} />;

export type SelectInputProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const SelectInput: React.FC<SelectInputProps> = ({
  className = '',
  ...props
}) => <select className={`${inputBaseClasses} ${className}`} {...props} />;

export type TextAreaInputProps =
  React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const TextAreaInput: React.FC<TextAreaInputProps> = ({
  className = '',
  ...props
}) => <textarea className={`${inputBaseClasses} ${className}`} {...props} />;