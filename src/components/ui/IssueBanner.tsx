import React from 'react';
import type { ValidationIssue } from '../../schema/validators';

export interface IssueBannerProps {
  severity: ValidationIssue['severity'];
  code?: string;
  message: React.ReactNode;
  codeLayout?: 'inline' | 'stacked';
  className?: string;
}

const SEVERITY_CLASSES: Record<ValidationIssue['severity'], string> = {
  error: 'bg-red-950/60 border-red-800 text-red-200',
  warning: 'bg-amber-950/60 border-amber-800 text-amber-200',
};

export const IssueBanner: React.FC<IssueBannerProps> = ({
  severity,
  code,
  message,
  codeLayout = 'inline',
  className = '',
}) => (
  <div
    className={`p-2 rounded border text-[11px] ${SEVERITY_CLASSES[severity]} ${className}`}
  >
    {code &&
      (codeLayout === 'stacked' ? (
        <div className="font-mono text-[10px] opacity-80">{code}</div>
      ) : (
        <span className="font-mono mr-1.5">[{code}]</span>
      ))}
    {codeLayout === 'stacked' ? <div>{message}</div> : message}
  </div>
);