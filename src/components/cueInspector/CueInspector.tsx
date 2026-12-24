import React from 'react';
import type {
  IVLabsInteractionType,
} from '../../schema/ivlabsSchema';
import type { CueInspectorProps } from '../../types/cueInspectorTypes';
import { CueOptionsEditor } from './CueOptionsEditor';
import { CueValidationSection } from './CueValidationSection';
import { usePayloadDraft } from './usePayloadDraft';

export const CueInspector: React.FC<CueInspectorProps> = ({
  cue,
  segments,
  issues = [],
  onUpdateCue,
  onDeleteCue,
  onSeekToCue,
}) => {
  const { payloadDraft, payloadError, applyPayloadDraft } = usePayloadDraft(
    cue,
    onUpdateCue
  );

  const handleTypeChange = (nextType: IVLabsInteractionType) => {
    if (!cue) return;
    if (nextType === 'text') {
      onUpdateCue(cue.id, {
        interactionType: nextType,
        placeholder: cue.placeholder ?? 'Type your response...',
      });
      return;
    }

    const existingOptions = cue.options ?? [];
    onUpdateCue(cue.id, {
      interactionType: nextType,
      options:
        existingOptions.length > 0
          ? existingOptions
          : [{ id: `opt-${Date.now().toString(36)}`, label: 'Option A' }],
    });
  };

  const cueIssues = cue ? issues.filter((i) => i.cueId === cue.id) : [];

  return (
    <aside className="bg-slate-900 border border-slate-800 rounded-lg p-3 flex flex-col gap-3 text-xs overflow-y-auto">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold uppercase tracking-wider text-slate-400">
          Cue Inspector
        </h2>
        {cue && (
          <div className="flex items-center gap-2">
            {onSeekToCue && (
              <button
                type="button"
                onClick={() => onSeekToCue(cue.time)}
                className="text-indigo-300 hover:text-indigo-200 font-mono"
              >
                Jump {cue.time}s
              </button>
            )}
            <button
              type="button"
              onClick={() => onDeleteCue(cue.id)}
              className="text-red-400 hover:text-red-300"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {!cue ? (
        <p className="text-slate-400">
          Select a cue on the timeline or add one at the current playhead to edit its
          interaction.
        </p>
      ) : (
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono text-slate-400">ID: {cue.id}</div>

          <label className="block space-y-1">
            <span className="text-slate-400">Segment</span>
            <select
              className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100"
              value={cue.segmentId}
              onChange={(e) => onUpdateCue(cue.id, { segmentId: e.target.value })}
            >
              {segments.map((seg) => (
                <option key={seg.id} value={seg.id}>
                  {seg.title}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-slate-400">Time (s)</span>
              <input
                type="number"
                min={0}
                step={0.5}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100"
                value={cue.time}
                onChange={(e) =>
                  onUpdateCue(cue.id, {
                    time: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </label>

            <label className="block space-y-1">
              <span className="text-slate-400">Interaction Type</span>
              <select
                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100"
                value={cue.interactionType}
                onChange={(e) =>
                  handleTypeChange(e.target.value as IVLabsInteractionType)
                }
              >
                <option value="choice-video-segment-change">
                  choice-video-segment-change
                </option>
                <option value="choice">choice</option>
                <option value="text">text</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-slate-400">Subtitle Match (optional)</span>
            <input
              type="text"
              placeholder="e.g. choose your track"
              className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100"
              value={cue.subtitleMatch ?? ''}
              onChange={(e) =>
                onUpdateCue(cue.id, {
                  subtitleMatch: e.target.value || undefined,
                })
              }
            />
          </label>

          <label className="block space-y-1">
            <span className="text-slate-400">Prompt</span>
            <textarea
              rows={2}
              className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100"
              value={cue.prompt}
              onChange={(e) => onUpdateCue(cue.id, { prompt: e.target.value })}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-slate-400">Localization Key (optional)</span>
            <input
              type="text"
              placeholder="e.g. cues.intro.track_prompt"
              className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100 font-mono"
              value={cue.i18nKey ?? ''}
              onChange={(e) =>
                onUpdateCue(cue.id, {
                  i18nKey: e.target.value || undefined,
                })
              }
            />
          </label>

          {cue.interactionType === 'text' ? (
            <label className="block space-y-1">
              <span className="text-slate-400">Input Placeholder</span>
              <input
                type="text"
                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100"
                value={cue.placeholder ?? ''}
                onChange={(e) =>
                  onUpdateCue(cue.id, { placeholder: e.target.value })
                }
              />
            </label>
          ) : (
            <CueOptionsEditor
              cue={cue}
              segments={segments}
              onUpdateCue={onUpdateCue}
            />
          )}

          <label className="block space-y-1">
            <span className="text-slate-400">Payload Metadata (JSON object)</span>
            <textarea
              rows={3}
              placeholder='{"track":"advanced"}'
              className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100 font-mono text-[11px]"
              value={payloadDraft}
              onChange={(e) => applyPayloadDraft(e.target.value)}
            />
            {payloadError && (
              <div className="text-red-400 text-[11px]">{payloadError}</div>
            )}
          </label>
        </div>
      )}

      <CueValidationSection cueIssues={cueIssues} allIssues={issues} />
    </aside>
  );
};