import React from 'react';
import type {
  IVLabsChoiceOption,
  IVLabsCuePoint,
  IVLabsSegment,
} from '../../schema/ivlabsSchema';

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
        <button
          type="button"
          onClick={handleAddOption}
          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
        >
          + Option
        </button>
      </div>

      {options.map((opt, idx) => (
        <div
          key={opt.id}
          className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1.5"
        >
          <div className="flex gap-1.5">
            <input
              type="text"
              className="flex-1 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100"
              value={opt.label}
              onChange={(e) => {
                const next = options.map((item, i) =>
                  i === idx ? { ...item, label: e.target.value } : item
                );
                onUpdateCue(cue.id, { options: next });
              }}
            />
            <button
              type="button"
              onClick={() => {
                const next = options.filter((_, i) => i !== idx);
                onUpdateCue(cue.id, { options: next });
              }}
              className="px-1.5 text-slate-400 hover:text-red-400"
              title="Remove option"
            >
              ×
            </button>
          </div>

          {cue.interactionType === 'choice-video-segment-change' && (
            <select
              className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-slate-100"
              value={opt.targetSegmentId ?? ''}
              onChange={(e) => {
                const next = options.map((item, i) =>
                  i === idx
                    ? { ...item, targetSegmentId: e.target.value || undefined }
                    : item
                );
                onUpdateCue(cue.id, { options: next });
              }}
            >
              <option value="">Target segment...</option>
              {segments.map((seg) => (
                <option key={seg.id} value={seg.id}>
                  → {seg.title}
                </option>
              ))}
            </select>
          )}
        </div>
      ))}
    </div>
  );
};