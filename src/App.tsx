import  { useEffect, useMemo, useRef, useState } from 'react';
import {
  createEditorStateFromBundle,
  extractBundle,
  type EditorProjectState,
  type IVLabsCuePoint,
  type IVLabsProjectBundle,
  type IVLabsSegment,
} from './schema/ivlabsSchema';
import {
  INITIAL_BUNDLE,
  INITIAL_POSITIONS,
  SAMPLE_VIDEOS,
} from './constants/appConstants';
import { validateProject, type ValidationIssue } from './schema/validators';
import {
  DEFAULT_REMOTE_CONFIG_URL,
  downloadBundleJson,
  fetchRemoteBundle,
  importEditorStateFromJson,
  parseBundleJson,
  serializeBundle,
} from './io/jsonPort';
import { VideoScrubber } from './components/videoScrubber';
import { TimelineTrack } from './components/timelineTrack';
import { BranchGraph } from './components/branchGraph';
import { CueInspector } from './components/cueInspector';
import { LivePreviewModal } from './components/livePreviewModal';
import { StudioHeader } from './components/StudioHeader';
import { SegmentsSidebar } from './components/SegmentsSidebar';
import { JsonBundleModal } from './components/JsonBundleModal';
import { BackendSyncModal } from './components/BackendSyncModal';
import { useBackendSync } from './hooks/useBackendSync';

export function App() {
  const [state, setState] = useState<EditorProjectState>(() =>
    createEditorStateFromBundle(INITIAL_BUNDLE, INITIAL_POSITIONS)
  );
  const initialStateRef = useRef(state);
  const currentStateRef = useRef(state);
  useEffect(() => {
    currentStateRef.current = state;
  }, [state]);

  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewStartSegmentId, setPreviewStartSegmentId] = useState<string>(
    INITIAL_BUNDLE.entrySegmentId
  );

  const [backendModalOpen, setBackendModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isRemoteBusy, setIsRemoteBusy] = useState(false);

  const bundle = useMemo(() => extractBundle(state), [state]);

  const applyBundle = (nextBundle: IVLabsProjectBundle) => {
    setState((prev) => createEditorStateFromBundle(nextBundle, prev.nodePositions));
    setPreviewStartSegmentId(nextBundle.entrySegmentId);
  };

  const backend = useBackendSync({
    bundle,
    onApplyBundle: applyBundle,
    onNotify: setStatusMessage,
    onCloseModal: () => setBackendModalOpen(false),
  });

  useEffect(() => {
    let active = true;

    void fetchRemoteBundle()
      .then((remote) => {
        if (!active) return;
        if (currentStateRef.current !== initialStateRef.current) {
          setStatusMessage(
            'Remote config loaded, but local edits were kept. Use Load Remote Config to apply it.'
          );
          return;
        }

        applyBundle(remote);
        setStatusMessage(
          `Loaded remote config from ${DEFAULT_REMOTE_CONFIG_URL}.`
        );
      })
      .catch((err: unknown) => {
        if (active) {
          setStatusMessage(
            err instanceof Error
              ? `Remote config load failed; using sample project. ${err.message}`
              : 'Remote config load failed; using sample project.'
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const activeSegment = useMemo(
    () =>
      state.segments.find((s) => s.id === state.selectedSegmentId) ??
      state.segments[0] ??
      null,
    [state.segments, state.selectedSegmentId]
  );

  const segmentCues = useMemo(
    () =>
      state.cues
        .filter((c) => activeSegment && c.segmentId === activeSegment.id)
        .sort((a, b) => a.time - b.time),
    [state.cues, activeSegment]
  );

  const selectedCue = useMemo(
    () => state.cues.find((c) => c.id === state.selectedCueId) ?? null,
    [state.cues, state.selectedCueId]
  );

  const issues: ValidationIssue[] = useMemo(
    () => validateProject(bundle),
    [bundle]
  );
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  const updateSegment = (id: string, patch: Partial<IVLabsSegment>) => {
    setState((prev) => ({
      ...prev,
      segments: prev.segments.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const addSegment = () => {
    const idx = state.segments.length + 1;
    const id = `seg-${Date.now().toString(36)}`;
    const newSegment: IVLabsSegment = {
      id,
      title: `Segment ${idx}`,
      videoUrl: SAMPLE_VIDEOS[0].url,
      duration: 15,
    };
    setState((prev) => ({
      ...prev,
      segments: [...prev.segments, newSegment],
      selectedSegmentId: id,
      playheadTime: 0,
      nodePositions: {
        ...prev.nodePositions,
        [id]: {
          x: 80 + ((idx * 64) % 360),
          y: 80 + ((idx * 52) % 160),
        },
      },
    }));
  };

  const deleteSegment = (id: string) => {
    if (state.segments.length <= 1) return;
    setState((prev) => {
      const remaining = prev.segments.filter((s) => s.id !== id);
      const nextEntry =
        prev.entrySegmentId === id ? remaining[0]?.id ?? '' : prev.entrySegmentId;
      const nextSelected =
        prev.selectedSegmentId === id
          ? remaining[0]?.id ?? null
          : prev.selectedSegmentId;
      const nextPositions = { ...prev.nodePositions };
      delete nextPositions[id];

      return {
        ...prev,
        entrySegmentId: nextEntry,
        selectedSegmentId: nextSelected,
        segments: remaining.map((s) => ({
          ...s,
          nextSegmentId: s.nextSegmentId === id ? undefined : s.nextSegmentId,
        })),
        cues: prev.cues
          .filter((c) => c.segmentId !== id)
          .map((c) => ({
            ...c,
            options: c.options?.map((o) => ({
              ...o,
              targetSegmentId: o.targetSegmentId === id ? undefined : o.targetSegmentId,
            })),
          })),
      };
    });
  };

  const addCueAtTime = (time: number) => {
    if (!activeSegment) return;
    const id = `cue-${Date.now().toString(36)}`;
    const newCue: IVLabsCuePoint = {
      id,
      time: Math.max(0, Number(time.toFixed(1))),
      segmentId: activeSegment.id,
      interactionType: 'choice',
      prompt: 'New interactive prompt',
      options: [{ id: `opt-${Date.now().toString(36)}`, label: 'Continue' }],
    };
    setState((prev) => ({
      ...prev,
      cues: [...prev.cues, newCue],
      selectedCueId: id,
    }));
  };

  const updateCue = (id: string, patch: Partial<IVLabsCuePoint>) => {
    setState((prev) => ({
      ...prev,
      cues: prev.cues.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const deleteCue = (id: string) => {
    setState((prev) => ({
      ...prev,
      cues: prev.cues.filter((c) => c.id !== id),
      selectedCueId: prev.selectedCueId === id ? null : prev.selectedCueId,
    }));
  };

  const seekTo = (seconds: number) => {
    setState((prev) => ({ ...prev, playheadTime: Math.max(0, seconds) }));
  };

  const openJsonEditor = () => {
    setJsonError(null);
    setJsonDraft(serializeBundle(state, true));
    setJsonModalOpen(true);
  };

  const applyJsonDraft = () => {
    try {
      const parsed = parseBundleJson(jsonDraft);
      applyBundle(parsed);
      setJsonModalOpen(false);
      setStatusMessage(
        `Imported bundle v${parsed.version} (${parsed.segments.length} segments).`
      );
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'Invalid JSON bundle.');
    }
  };

  const handleFileImport = async (file: File) => {
    const raw = await file.text();
    try {
      const nextState = importEditorStateFromJson(raw, state.nodePositions);
      setState(nextState);
      setPreviewStartSegmentId(nextState.entrySegmentId);
      setStatusMessage(`Loaded ${file.name}.`);
    } catch (err) {
      setJsonDraft(raw);
      setJsonError(err instanceof Error ? err.message : 'Failed to parse JSON file.');
      setJsonModalOpen(true);
    }
  };

  const handleLoadRemoteConfig = async () => {
    setIsRemoteBusy(true);
    try {
      const remote = await fetchRemoteBundle(DEFAULT_REMOTE_CONFIG_URL);
      applyBundle(remote);
      setStatusMessage(
        `Loaded remote config from ${DEFAULT_REMOTE_CONFIG_URL}.`
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Remote config load failed.'
      );
    } finally {
      setIsRemoteBusy(false);
    }
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(serializeBundle(state, true));
    setCopied(true);
    setStatusMessage('Copied clean bundle JSON to clipboard.');
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <StudioHeader
        version={state.version}
        entrySegmentId={state.entrySegmentId}
        segments={state.segments}
        errorCount={errorCount}
        warningCount={warningCount}
        copied={copied}
        onEntrySegmentChange={(entrySegmentId) =>
          setState((prev) => ({ ...prev, entrySegmentId }))
        }
        onOpenPreview={() => {
          setPreviewStartSegmentId(
            activeSegment?.id || state.entrySegmentId || state.segments[0]?.id || ''
          );
          setPreviewOpen(true);
        }}
        onOpenBackendModal={() => setBackendModalOpen(true)}
        onImportFile={handleFileImport}
        onOpenJsonEditor={openJsonEditor}
        onCopyJson={handleCopyJson}
        onExportJson={() => downloadBundleJson(state)}
      />

      {statusMessage && (
        <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-1.5 text-xs text-slate-300 flex items-center justify-between">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-slate-500 hover:text-slate-200"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        <SegmentsSidebar
          segments={state.segments}
          activeSegment={activeSegment}
          entrySegmentId={state.entrySegmentId}
          onSelectSegment={(segmentId) =>
            setState((prev) => ({
              ...prev,
              selectedSegmentId: segmentId,
              playheadTime: 0,
            }))
          }
          onAddSegment={addSegment}
          onDeleteSegment={deleteSegment}
          onUpdateSegment={updateSegment}
        />

        <main className="lg:col-span-6 p-3 flex flex-col gap-3 overflow-y-auto">
          <VideoScrubber
            key={`${activeSegment?.id ?? ''}:${activeSegment?.videoUrl ?? ''}`}
            segment={activeSegment}
            playheadTime={state.playheadTime}
            onSeek={seekTo}
            onPlayheadChange={seekTo}
            onAddCueAtPlayhead={() => addCueAtTime(state.playheadTime)}
            onUpdateSegmentVideoUrl={(segmentId, url) =>
              updateSegment(segmentId, { videoUrl: url })
            }
            onDetectedDuration={(segmentId, duration) =>
              updateSegment(segmentId, { duration })
            }
          />

          <TimelineTrack
            segment={activeSegment}
            cues={segmentCues}
            selectedCueId={state.selectedCueId}
            playheadTime={state.playheadTime}
            onSeek={seekTo}
            onSelectCue={(cueId) =>
              setState((prev) => ({ ...prev, selectedCueId: cueId }))
            }
            onUpdateCueTime={(cueId, time) => updateCue(cueId, { time })}
            onAddCueAtTime={addCueAtTime}
            onDeleteCue={deleteCue}
          />

          <BranchGraph
            segments={state.segments}
            cues={state.cues}
            entrySegmentId={state.entrySegmentId}
            selectedSegmentId={activeSegment?.id ?? null}
            nodePositions={state.nodePositions}
            issues={issues}
            onSelectSegment={(segmentId) =>
              setState((prev) => ({
                ...prev,
                selectedSegmentId: segmentId,
                playheadTime: 0,
              }))
            }
            onMoveNode={(segmentId, position) =>
              setState((prev) => ({
                ...prev,
                nodePositions: {
                  ...prev.nodePositions,
                  [segmentId]: position,
                },
              }))
            }
            onAutoLayout={(positions) =>
              setState((prev) => ({ ...prev, nodePositions: positions }))
            }
          />
        </main>

        <div className="lg:col-span-3 border-t lg:border-t-0 lg:border-l border-slate-800 p-3 flex flex-col overflow-y-auto">
          <CueInspector
            cue={selectedCue}
            segments={state.segments}
            issues={issues}
            onUpdateCue={updateCue}
            onDeleteCue={deleteCue}
            onSeekToCue={seekTo}
          />
        </div>
      </div>

      <JsonBundleModal
        open={jsonModalOpen}
        draft={jsonDraft}
        error={jsonError}
        isBusy={isRemoteBusy}
        onDraftChange={setJsonDraft}
        onLoadRemoteConfig={handleLoadRemoteConfig}
        onApply={applyJsonDraft}
        onClose={() => setJsonModalOpen(false)}
      />

      <BackendSyncModal
        open={backendModalOpen}
        baseUrl={backend.baseUrl}
        projectId={backend.projectId}
        sessionId={backend.sessionId}
        authToken={backend.authToken}
        isBusy={backend.isBusy || isRemoteBusy}
        onBaseUrlChange={backend.setBaseUrl}
        onProjectIdChange={backend.setProjectId}
        onSessionIdChange={backend.setSessionId}
        onAuthTokenChange={backend.setAuthToken}
        onLoadProject={backend.loadProject}
        onSaveProject={backend.saveProject}
        onClose={() => setBackendModalOpen(false)}
      />

      <LivePreviewModal
        open={previewOpen}
        bundle={bundle}
        initialSegmentId={previewStartSegmentId}
        onClose={() => setPreviewOpen(false)}
        onRecordDecision={backend.recordPreviewDecision}
      />
    </div>
  );
}

export default App;