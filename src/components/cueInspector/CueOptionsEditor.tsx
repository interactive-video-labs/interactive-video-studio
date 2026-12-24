import React from 'react';
import type {
  IVLabsChoiceOption,
  IVLabsCuePoint,
  IVLabsSegment,
} from '../../schema/ivlabsSchema';
import {
  Button,
  InsetCard,
  SegmentSelect,
  TextInput,
} from '../ui';

interface CueOptionsEditorProps {
  cue: IVLabsCuePoint;
  segments: IVLabsSegment[];
  onUpdateCue: (cueId: string, patch: Partial<IVLabsCuePoint>) => void;
}

export const CueOptionsEditor: React.FC<CueOptionsEditorProps> = ({
  cue,
  segments,
  onUpdateCue,
}) => {
  const options = cue.options ?? [];

  const handleAddOption = () => {
    const nextOpt: IVLabsChoiceOption = {
      id: `opt-${Date.now().toString(36)}`,
      label: `Option ${options.length + 1}`,
    };
    onUpdateCue(cue.id, { options: [...options, nextOpt] });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-slate-400">Options</span>
        <Button size="xs" onClick={handleAddOption}>
          + Option
        </Button>
      </div>

      {options.map((opt, idx) => (
        <InsetCard key={opt.id} className="space-y-1.5">
          <div className="flex gap-1.5">
            <TextInput
              type="text"
              className="flex-1 bg-slate-900 py-1"
              value={opt.label}
              onChange={(e) => {
                const next = options.map((item, i) =>
                  i === idx ? { ...item, label: e.target.value } : item
                );
                onUpdateCue(cue.id, { options: next });
              }}
            />
            <Button
              variant="dangerGhost"
              onClick={() => {
                const next = options.filter((_, i) => i !== idx);
                onUpdateCue(cue.id, { options: next });
              }}
              className="px-1.5"
              title="Remove option"
            >
              ×
            </Button>
          </div>

          {cue.interactionType === 'choice-video-segment-change' && (
            <SegmentSelect
              segments={segments}
              emptyOptionLabel="Target segment..."
              optionPrefix="→ "
              className="bg-slate-900 py-1"
              value={opt.targetSegmentId ?? ''}
              onChange={(e) => {
                const next = options.map((item, i) =>
                  i === idx
                    ? { ...item, targetSegmentId: e.target.value || undefined }
                    : item
                );
                onUpdateCue(cue.id, { options: next });
              }}
            />
          )}
        </InsetCard>
      ))}
    </div>
  );
};