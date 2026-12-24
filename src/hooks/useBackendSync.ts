import { useMemo, useState } from 'react';
import {
  DEFAULT_BACKEND_CONFIG,
  STORAGE_KEY_BACKEND,
} from '../constants/appConstants';
import {
  createBackendClient,
  type IVLabsBackendClient,
} from '../io/backendClient';
import type { IVLabsProjectBundle } from '../schema/ivlabsSchema';
import type { SavedBackendConfig } from '../types/appTypes';
import type { PreviewDecisionRecord } from '../types/previewTypes';

export function normalizeBackendBaseUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim();
  return trimmed.replace(/\/+$/, '') === 'http://localhost:8000' ? '' : trimmed;
}

function loadSavedBackendConfig(): SavedBackendConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_BACKEND);
    if (!saved) return DEFAULT_BACKEND_CONFIG;
    const parsed = JSON.parse(saved) as Partial<SavedBackendConfig>;
    return {
      baseUrl:
        typeof parsed.baseUrl === 'string'
          ? normalizeBackendBaseUrl(parsed.baseUrl)
          : DEFAULT_BACKEND_CONFIG.baseUrl,
      authToken: parsed.authToken ?? DEFAULT_BACKEND_CONFIG.authToken,
      projectId: parsed.projectId || DEFAULT_BACKEND_CONFIG.projectId,
      sessionId: parsed.sessionId || DEFAULT_BACKEND_CONFIG.sessionId,
    };
  } catch {
    return DEFAULT_BACKEND_CONFIG;
  }
}

interface UseBackendSyncParams {
  bundle: IVLabsProjectBundle;
  onApplyBundle: (bundle: IVLabsProjectBundle) => void;
  onNotify: (msg: string) => void;
  onCloseModal: () => void;
}

export function useBackendSync({
  bundle,
  onApplyBundle,
  onNotify,
  onCloseModal,
}: UseBackendSyncParams) {
  const [initialConfig] = useState<SavedBackendConfig>(() =>
    loadSavedBackendConfig()
  );

  const [baseUrl, setBaseUrl] = useState(initialConfig.baseUrl);
  const [projectId, setProjectId] = useState(initialConfig.projectId);
  const [sessionId, setSessionId] = useState(initialConfig.sessionId);
  const [authToken, setAuthToken] = useState(initialConfig.authToken);
  const [isBusy, setIsBusy] = useState(false);

  const client: IVLabsBackendClient = useMemo(
    () =>
      createBackendClient({
        baseUrl: normalizeBackendBaseUrl(baseUrl),
        authToken: authToken.trim() || undefined,
      }),
    [baseUrl, authToken]
  );

  const saveConfigToStorage = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY_BACKEND,
        JSON.stringify({
          baseUrl,
          authToken,
          projectId,
          sessionId,
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const loadProject = async () => {
    if (!projectId.trim()) return;
    saveConfigToStorage();
    setIsBusy(true);
    try {
      const payload = await client.fetchProjectBundle(projectId.trim());
      onApplyBundle(payload);
      onCloseModal();
      onNotify(`Loaded project "${projectId}" from backend.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Backend load failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const saveProject = async () => {
    if (!projectId.trim()) return;
    saveConfigToStorage();
    setIsBusy(true);
    try {
      await client.saveProjectBundle(projectId.trim(), bundle);
      onCloseModal();
      onNotify(`Saved project "${projectId}" to backend.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Backend save failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const recordPreviewDecision = async (record: PreviewDecisionRecord) => {
    if (record.event !== 'INTERACTION_COMPLETED' || !record.cueId) {
      return;
    }
    try {
      await client.recordDecision({
        sessionId: sessionId.trim() || 'preview-session',
        projectId: projectId.trim() || undefined,
        segmentId: record.segmentId,
        cueId: record.cueId,
        interactionType: record.interactionType ?? 'choice',
        response: record.detail,
        targetSegmentId: record.targetSegmentId,
      });
    } catch {
      // keep preview responsive even if backend is offline
    }
  };

  return {
    baseUrl,
    setBaseUrl,
    projectId,
    setProjectId,
    sessionId,
    setSessionId,
    authToken,
    setAuthToken,
    isBusy,
    loadProject,
    saveProject,
    recordPreviewDecision,
  };
}