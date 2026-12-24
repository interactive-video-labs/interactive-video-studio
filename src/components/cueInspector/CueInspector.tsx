import React from 'react';
import type { IVLabsInteractionType } from '../../schema/ivlabsSchema';
import type { CueInspectorProps } from '../../types/cueInspectorTypes';
import {
  Button,
  FormField,
  SegmentSelect,
  SelectInput,
  StudioCard,
  TextAreaInput,
  TextInput,
} from '../ui';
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

  const titleContent = (
    <h2 className="font-semibold uppercase tracking-wider text-slate-400">
      Cue Inspector
    </h2>
  );

  const headerActions = cue && (
    <>
      {onSeekToCue && (
        <Button
          variant="ghost"
          onClick={() => onSeekToCue(cue.time)}
          className="text-indigo-300 hover:text-indigo-200 font-mono"
        >
          Jump {cue.time}s
        </Button>
      )}
      <Button
        variant="dangerGhost"
        onClick={() => onDeleteCue(cue.id)}
        className="text-red-400 hover:text-red-300"
      >
        Delete
      </Button>
    </>
  );

  return (
    <StudioCard
      as="aside"
      title={titleContent}
      actions={headerActions}
      className="gap-3 text-xs overflow-y-auto"
    >
      {!cue ? (
        <p className="text-slate-400">
          Select a cue on the timeline or add one at the current playhead to edit its
          interaction.
        </p>
      ) : (
        <div className="space-y-2.5">
          <div className="text-[11px] font-mono text-slate-400">ID: {cue.id}</div>

          <FormField label="Segment">
            <SegmentSelect
              segments={segments}
              value={cue.segmentId}
              onChange={(e) => onUpdateCue(cue.id, { segmentId: e.target.value })}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-2">
            <FormField label="Time (s)">
              <TextInput
                type="number"
                min={0}
                step={0.5}
                value={cue.time}
                onChange={(e) =>
                  onUpdateCue(cue.id, {
                    time: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </FormField>

            <FormField label="Interaction Type">
              <SelectInput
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
              </SelectInput>
            </FormField>
          </div>

          <FormField label="Subtitle Match (optional)">
            <TextInput
              type="text"
              placeholder="e.g. choose your track"
              value={cue.subtitleMatch ?? ''}
              onChange={(e) =>
                onUpdateCue(cue.id, {
                  subtitleMatch: e.target.value || undefined,
                })
              }
            />
          </FormField>

          <FormField label="Prompt">
            <TextAreaInput
              rows={2}
              value={cue.prompt}
              onChange={(e) => onUpdateCue(cue.id, { prompt: e.target.value })}
            />
          </FormField>

          <FormField label="Localization Key (optional)">
            <TextInput
              type="text"
              placeholder="e.g. cues.intro.track_prompt"
              className="font-mono"
              value={cue.i18nKey ?? ''}
              onChange={(e) =>
                onUpdateCue(cue.id, {
                  i18nKey: e.target.value || undefined,
                })
              }
            />
          </FormField>

          {cue.interactionType === 'text' ? (
            <FormField label="Input Placeholder">
              <TextInput
                type="text"
                value={cue.placeholder ?? ''}
                onChange={(e) =>
                  onUpdateCue(cue.id, { placeholder: e.target.value })
                }
              />
            </FormField>
          ) : (
            <CueOptionsEditor
              cue={cue}
              segments={segments}
              onUpdateCue={onUpdateCue}
            />
          )}

          <FormField label="Payload Metadata (JSON object)" error={payloadError}>
            <TextAreaInput
              rows={3}
              placeholder='{"track":"advanced"}'
              className="font-mono text-[11px]"
              value={payloadDraft}
              onChange={(e) => applyPayloadDraft(e.target.value)}
            />
          </FormField>
        </div>
      )}

      <CueValidationSection cueIssues={cueIssues} allIssues={issues} />
    </StudioCard>
  );
};