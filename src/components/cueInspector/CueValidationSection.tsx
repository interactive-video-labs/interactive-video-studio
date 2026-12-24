import React from 'react';
import type { ValidationIssue } from '../../schema/validators';

interface CueValidationSectionProps {
  cueIssues: ValidationIssue[];
  allIssues: ValidationIssue[];
}

export const CueValidationSection: React.FC<CueValidationSectionProps> = ({
  cueIssues,
  allIssues,
}) => (
  <>
    {cueIssues.length > 0 && (
      <div className="space-y-1 pt-1">
        {cueIssues.map((issue, idx) => (
          <div
            key={`${issue.code}-${idx}`}
            className={`p-2 rounded border text-[11px] ${
              issue.severity === 'error'
                ? 'bg-red-950/60 border-red-800 text-red-200'
                : 'bg-amber-950/60 border-amber-800 text-amber-200'
            }`}
          >
            <span className="font-mono mr-1.5">[{issue.code}]</span>
            {issue.message}
          </div>
        ))}
      </div>
    )}

    <div className="border-t border-slate-800 pt-3 space-y-1.5">
      <div className="font-semibold uppercase tracking-wider text-slate-400">
        Project Validation ({allIssues.length})
      </div>
      {allIssues.length === 0 ? (
        <div className="text-emerald-300">
          All cues and branch targets look valid.
        </div>
      ) : (
        allIssues.map((issue, i) => (
          <div
            key={`${issue.code}-${i}`}
            className={`p-2 rounded border ${
              issue.severity === 'error'
                ? 'bg-red-950/50 border-red-800 text-red-200'
                : 'bg-amber-950/50 border-amber-800 text-amber-200'
            }`}
          >
            <div className="font-mono text-[10px] opacity-80">{issue.code}</div>
            <div>{issue.message}</div>
          </div>
        ))
      )}
    </div>
  </>
);