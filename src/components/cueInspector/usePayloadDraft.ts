import { useState } from 'react';
import type { IVLabsCuePoint } from '../../schema/ivlabsSchema';

function formatPayload(cue: IVLabsCuePoint | null): string {
  if (!cue?.payload) return '';
  return JSON.stringify(cue.payload, null, 2);
}

export function usePayloadDraft(
  cue: IVLabsCuePoint | null,
  onUpdateCue: (cueId: string, patch: Partial<IVLabsCuePoint>) => void
) {
  const [trackedCueId, setTrackedCueId] = useState<string | null>(cue?.id ?? null);
  const [trackedPayload, setTrackedPayload] = useState<IVLabsCuePoint['payload']>(
    cue?.payload
  );
  const [payloadDraft, setPayloadDraft] = useState<string>(() => formatPayload(cue));
  const [payloadError, setPayloadError] = useState<string | null>(null);

  const currentCueId = cue?.id ?? null;
  if (currentCueId !== trackedCueId || cue?.payload !== trackedPayload) {
    setTrackedCueId(currentCueId);
    setTrackedPayload(cue?.payload);
    setPayloadDraft(formatPayload(cue));
    setPayloadError(null);
  }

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

  return { payloadDraft, payloadError, applyPayloadDraft };
}