import React from 'react';
import type { IVLabsCuePoint } from '../../schema/ivlabsSchema';

interface CueInteractionOverlayProps {
  cue: IVLabsCuePoint;
  textAnswer: string;
  onTextAnswerChange: (value: string) => void;
  onSubmitText: (e: React.FormEvent) => void;
  onSelectChoice: (
    optionId: string,
    label: string,
    targetSegmentId?: string
  ) => void;
}

export const CueInteractionOverlay: React.FC<CueInteractionOverlayProps> = ({
  cue,
  textAnswer,
  onTextAnswerChange,
  onSubmitText,
  onSelectChoice,
}) => (
  <div className="absolute inset-0 bg-slate-950/85 flex items-center justify-center p-4">
    <div className="bg-slate-900 border border-indigo-500/70 rounded-lg p-4 max-w-md w-full space-y-3 shadow-xl">
      <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
        <span>CUE @{cue.time}s</span>
        <span>{cue.interactionType}</span>
      </div>
      <div className="text-sm font-medium text-slate-100">{cue.prompt}</div>

      {cue.interactionType === 'text' ? (
        <form onSubmit={onSubmitText} className="flex gap-2">
          <input
            type="text"
            required
            value={textAnswer}
            onChange={(e) => onTextAnswerChange(e.target.value)}
            placeholder={cue.placeholder || 'Enter your response...'}
            className="flex-1 bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-100"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
          >
            Submit
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {(cue.options ?? []).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() =>
                onSelectChoice(opt.id, opt.label, opt.targetSegmentId)
              }
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-indigo-600 border border-slate-700 text-slate-100"
            >
              {opt.label}
              {opt.targetSegmentId ? ` → ${opt.targetSegmentId}` : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  </div>
);