import React, { useEffect, useState } from 'react';
import type {
  IVLabsChoiceOption,
  IVLabsCuePoint,
  IVLabsInteractionType,
  IVLabsSegment,
} from '../schema/ivlabsSchema';
import type { ValidationIssue } from '../schema/validators';

export interface CueInspectorProps {
  cue: IVLabsCuePoint | null;
  segments: IVLabsSegment[];
  issues?: ValidationIssue[];
  onUpdateCue: (cueId: string, patch: Partial<IVLabsCuePoint>) => void;
  onDeleteCue: (cueId: string) => void;
  onSeekToCue?: (seconds: number) => void;
}

export const CueInspector: React.FC<CueInspectorProps> = ({
  cue,
  segments,
  issues = [],
  onUpdateCue,
  onDeleteCue,
  onSeekToCue,
}) => {
  const [payloadDraft, setPayloadDraft] = useState('');
  const [payloadError, setPayloadError] = useState<string | null>(null);

  useEffect(() => {
    if (!cue) {
      setPayloadDraft('');
      setPayloadError(null);
      return;
    }
    setPayloadDraft(cue.payload ? JSON.stringify(cue.payload, null, 2) : '');
    setPayloadError(null);
  }, [cue?.id, cue?.payload]);

  const applyPayloadDraft = (raw: string) => {
    setPayloadDraft(raw);
    if (!cue) return;

    const trimmed = raw.trim();
    if (!trimmed) {
      setPayloadError(null);
      onUpdateCue(cue.id, { payload: undefined });
      return;
    }

    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setPayloadError('Payload must be a JSON object.');
        return;
      }
      setPayloadError(null);
      onUpdateCue(cue.id, { payload: parsed as Record<string, unknown> });
    } catch {
      setPayloadError('Invalid JSON payload.');
    }
  };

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
                onChange={(e) => handleTypeChange(e.target.value as IVLabsInteractionType)}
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
                onChange={(e) => onUpdateCue(cue.id, { placeholder: e.target.value })}
              />
            </label>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Options</span>
                <button
                  type="button"
                  onClick={() => {
                    const nextOpt: IVLabsChoiceOption = {
                      id: `opt-${Date.now().toString(36)}`,
                      label: `Option ${(cue.options?.length ?? 0) + 1}`,
                    };
                    onUpdateCue(cue.id, {
                      options: [...(cue.options ?? []), nextOpt],
                    });
                  }}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
                >
                  + Option
                </button>
              </div>

              {(cue.options ?? []).map((opt, idx) => (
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
                        const next = (cue.options ?? []).map((item, i) =>
                          i === idx ? { ...item, label: e.target.value } : item
                        );
                        onUpdateCue(cue.id, { options: next });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = (cue.options ?? []).filter((_, i) => i !== idx);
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
                        const next = (cue.options ?? []).map((item, i) =>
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
            {payloadError && <div className="text-red-400 text-[11px]">{payloadError}</div>}
          </label>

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
        </div>
      )}

      {/* Project-wide validation summary */}
      <div className="border-t border-slate-800 pt-3 space-y-1.5">
        <div className="font-semibold uppercase tracking-wider text-slate-400">
          Project Validation ({issues.length})
        </div>
        {issues.length === 0 ? (
          <div className="text-emerald-300">All cues and branch targets look valid.</div>
        ) : (
          issues.map((issue, i) => (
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
    </aside>
  );
};