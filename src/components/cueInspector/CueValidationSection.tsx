import React from 'react';
import type { ValidationIssue } from '../../schema/validators';
import { IssueBanner } from '../ui';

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
          <IssueBanner
            key={`${issue.code}-${idx}`}
            severity={issue.severity}
            code={issue.code}
            message={issue.message}
            codeLayout="inline"
          />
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
          <IssueBanner
            key={`${issue.code}-${i}`}
            severity={issue.severity}
            code={issue.code}
            message={issue.message}
            codeLayout="stacked"
            className="text-xs"
          />
        ))
      )}
    </div>
  </>
);