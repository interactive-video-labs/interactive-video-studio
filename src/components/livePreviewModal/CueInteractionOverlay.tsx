import React from 'react';
import type { IVLabsCuePoint } from '../../schema/ivlabsSchema';
import { Button, StudioCard, TextInput } from '../ui';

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
}) => {
  const headerMeta = (
    <div className="flex items-center justify-between w-full text-[11px] text-slate-400 font-mono">
      <span>CUE @{cue.time}s</span>
      <span>{cue.interactionType}</span>
    </div>
  );

  return (
    <div className="absolute inset-0 bg-slate-950/85 flex items-center justify-center p-4">
      <StudioCard
        subtitle={headerMeta}
        className="border-indigo-500/70 p-4 max-w-md w-full space-y-3 shadow-xl"
      >
        <div className="text-sm font-medium text-slate-100">{cue.prompt}</div>

        {cue.interactionType === 'text' ? (
          <form onSubmit={onSubmitText} className="flex gap-2">
            <TextInput
              type="text"
              required
              value={textAnswer}
              onChange={(e) => onTextAnswerChange(e.target.value)}
              placeholder={cue.placeholder || 'Enter your response...'}
              className="flex-1 px-2.5"
            />
            <Button type="submit" variant="primary" className="px-3">
              Submit
            </Button>
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            {(cue.options ?? []).map((opt) => (
              <Button
                key={opt.id}
                variant="secondary"
                onClick={() =>
                  onSelectChoice(opt.id, opt.label, opt.targetSegmentId)
                }
                className="px-3 hover:bg-indigo-600"
              >
                {opt.label}
                {opt.targetSegmentId ? ` → ${opt.targetSegmentId}` : ''}
              </Button>
            ))}
          </div>
        )}
      </StudioCard>
    </div>
  );
};