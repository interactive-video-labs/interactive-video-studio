import React, { useMemo, useRef, useState } from 'react';
import {
  createEditorStateFromBundle,
  extractBundle,
  type EditorProjectState,
  type GraphNodePosition,
  type IVLabsCuePoint,
  type IVLabsProjectBundle,
  type IVLabsSegment,
} from './schema/ivlabsSchema';
import { validateProject, type ValidationIssue } from './schema/validators';
import {
  DEFAULT_REMOTE_CONFIG_URL,
  downloadBundleJson,
  fetchRemoteBundle,
  importEditorStateFromJson,
  parseBundleJson,
  serializeBundle,
} from './io/jsonPort';
import {
  createBackendClient,
  type IVLabsBackendClient,
} from './io/backendClient';
import { VideoScrubber, type SampleVideoPreset } from './components/VideoScrubber';
import { TimelineTrack } from './components/TimelineTrack';
import { BranchGraph } from './components/BranchGraph';
import { CueInspector } from './components/CueInspector';
import {
  LivePreviewModal,
  type PreviewDecisionRecord,
} from './components/LivePreviewModal';



const SAMPLE_VIDEOS: SampleVideoPreset[] = [
  {
    label: 'Sample 1 (Flower)',
    url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  },
  {
    label: 'Sample 2 (Big Buck Bunny)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  },
];

const INITIAL_BUNDLE: IVLabsProjectBundle = {
  version: '0.1.0',
  entrySegmentId: 'seg-intro',
  segments: [
    {
      id: 'seg-intro',
      title: 'Intro Briefing',
      videoUrl: SAMPLE_VIDEOS[0].url,
      duration: 15,
      isEntry: true,
    },
    {
      id: 'seg-path-a',
      title: 'Guided Walkthrough',
      videoUrl: SAMPLE_VIDEOS[1].url,
      duration: 20,
    },
    {
      id: 'seg-path-b',
      title: 'Deep Dive Lab',
      videoUrl: SAMPLE_VIDEOS[0].url,
      duration: 15,
    },
  ],
  cues: [
    {
      id: 'cue-1',
      time: 4,
      subtitleMatch: 'choose your track',
      segmentId: 'seg-intro',
      interactionType: 'choice-video-segment-change',
      prompt: 'Which path would you like to take?',
      options: [
        { id: 'opt-a', label: 'Guided Walkthrough', targetSegmentId: 'seg-path-a' },
        { id: 'opt-b', label: 'Deep Dive Lab', targetSegmentId: 'seg-path-b' },
      ],
    },
    {
      id: 'cue-2',
      time: 6,
      segmentId: 'seg-path-a',
      interactionType: 'text',
      prompt: 'Summarize one takeaway from this segment:',
      placeholder: 'Type your note...',
    },
  ],
};

const INITIAL_POSITIONS: Record<string, GraphNodePosition> = {
  'seg-intro': { x: 48, y: 112 },
  'seg-path-a': { x: 280, y: 44 },
  'seg-path-b': { x: 280, y: 184 },
};

const STORAGE_KEY_BACKEND = 'ivlabs-studio.backend-config';

interface SavedBackendConfig {
  baseUrl: string;
  authToken: string;
  projectId: string;
  sessionId: string;
}

const DEFAULT_BACKEND_CONFIG: SavedBackendConfig = {
  baseUrl: 'http://localhost:8000',
  authToken: '',
  projectId: 'demo-project',
  sessionId: 'preview-session',
};

function loadSavedBackendConfig(): SavedBackendConfig {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_BACKEND);
    if (!saved) return DEFAULT_BACKEND_CONFIG;
    const parsed = JSON.parse(saved) as Partial<SavedBackendConfig>;
    return {
      baseUrl: parsed.baseUrl || DEFAULT_BACKEND_CONFIG.baseUrl,
      authToken: parsed.authToken ?? DEFAULT_BACKEND_CONFIG.authToken,
      projectId: parsed.projectId || DEFAULT_BACKEND_CONFIG.projectId,
      sessionId: parsed.sessionId || DEFAULT_BACKEND_CONFIG.sessionId,
    };
  } catch {
    return DEFAULT_BACKEND_CONFIG;
  }
}

export function App() {
  const [state, setState] = useState<EditorProjectState>(() =>
    createEditorStateFromBundle(INITIAL_BUNDLE, INITIAL_POSITIONS)
  );

  // JSON modal state
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Live preview modal state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewStartSegmentId, setPreviewStartSegmentId] = useState<string>(
    INITIAL_BUNDLE.entrySegmentId
  );

  // Backend sync modal & status
  const [backendModalOpen, setBackendModalOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [initialBackendConfig] = useState<SavedBackendConfig>(() =>
    loadSavedBackendConfig()
  );

  const [backendBaseUrl, setBackendBaseUrl] = useState(initialBackendConfig.baseUrl);
  const [backendProjectId, setBackendProjectId] = useState(initialBackendConfig.projectId);
  const [backendSessionId, setBackendSessionId] = useState(initialBackendConfig.sessionId);
  const [backendAuthToken, setBackendAuthToken] = useState(initialBackendConfig.authToken);

  const backendClient: IVLabsBackendClient | null = useMemo(() => {
    const trimmed = backendBaseUrl.trim();
    if (!trimmed) return null;
    return createBackendClient({
      baseUrl: trimmed,
      authToken: backendAuthToken.trim() || undefined,
    });
  }, [backendBaseUrl, backendAuthToken]);

  const bundle = useMemo(() => extractBundle(state), [state]);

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

  const issues: ValidationIssue[] = useMemo(() => validateProject(bundle), [bundle]);
  const errorCount = issues.filter((i) => i.severity === 'error').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;

  const notify = (msg: string) => {
    setStatusMessage(msg);
  };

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
        prev.selectedSegmentId === id ? remaining[0]?.id ?? null : prev.selectedSegmentId;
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
      setState((prev) =>
        createEditorStateFromBundle(parsed, prev.nodePositions)
      );
      setJsonModalOpen(false);
      notify(`Imported bundle v${parsed.version} (${parsed.segments.length} segments).`);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'Invalid JSON bundle.');
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const nextState = importEditorStateFromJson(raw, state.nodePositions);
      setState(nextState);
      notify(`Loaded ${file.name}.`);
    } catch (err) {
      setJsonDraft(await file.text());
      setJsonError(err instanceof Error ? err.message : 'Failed to parse JSON file.');
      setJsonModalOpen(true);
    } finally {
      e.target.value = '';
    }
  };

  const handleLoadRemoteConfig = async () => {
    setIsBusy(true);
    try {
      const remote = await fetchRemoteBundle(DEFAULT_REMOTE_CONFIG_URL);
      setState((prev) => createEditorStateFromBundle(remote, prev.nodePositions));
      notify(`Loaded remote config from ${DEFAULT_REMOTE_CONFIG_URL}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Remote config load failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(serializeBundle(state, true));
    setCopied(true);
    notify('Copied clean bundle JSON to clipboard.');
    setTimeout(() => setCopied(false), 1500);
  };

  const saveBackendConfigToStorage = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY_BACKEND,
        JSON.stringify({
          baseUrl: backendBaseUrl,
          authToken: backendAuthToken,
          projectId: backendProjectId,
          sessionId: backendSessionId,
        })
      );
    } catch {
      // ignore storage errors
    }
  };

  const handleBackendLoad = async () => {
    if (!backendClient || !backendProjectId.trim()) return;
    saveBackendConfigToStorage();
    setIsBusy(true);
    try {
      const payload = await backendClient.fetchProjectBundle(backendProjectId.trim());
      setState((prev) => createEditorStateFromBundle(payload, prev.nodePositions));
      setBackendModalOpen(false);
      notify(`Loaded project "${backendProjectId}" from backend.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backend load failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleBackendSave = async () => {
    if (!backendClient || !backendProjectId.trim()) return;
    saveBackendConfigToStorage();
    setIsBusy(true);
    try {
      await backendClient.saveProjectBundle(backendProjectId.trim(), bundle);
      setBackendModalOpen(false);
      notify(`Saved project "${backendProjectId}" to backend.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backend save failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleRecordPreviewDecision = async (record: PreviewDecisionRecord) => {
    if (!backendClient || record.event !== 'INTERACTION_COMPLETED' || !record.cueId) {
      return;
    }
    try {
      await backendClient.recordDecision({
        sessionId: backendSessionId.trim() || 'preview-session',
        projectId: backendProjectId.trim() || undefined,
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Toolbar */}
      <header className="border-b border-slate-800 bg-slate-900 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold tracking-tight text-sm sm:text-base">
            Interactive Video Studio
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-mono">
            v{state.version}
          </span>

          <label className="text-xs text-slate-400 flex items-center gap-1.5">
            Entry:
            <select
              className="bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-100 text-xs"
              value={state.entrySegmentId}
              onChange={(e) =>
                setState((prev) => ({ ...prev, entrySegmentId: e.target.value }))
              }
            >
              {state.segments.map((seg) => (
                <option key={seg.id} value={seg.id}>
                  {seg.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`px-2 py-1 rounded border font-mono ${errorCount > 0
              ? 'bg-red-950/60 border-red-700 text-red-200'
              : warningCount > 0
                ? 'bg-amber-950/60 border-amber-700 text-amber-200'
                : 'bg-emerald-950/60 border-emerald-700 text-emerald-200'
              }`}
          >
            {errorCount} err · {warningCount} warn
          </span>

          <button
            type="button"
            onClick={() => {
              setPreviewStartSegmentId(
                activeSegment?.id || state.entrySegmentId || state.segments[0]?.id || ''
              );
              setPreviewOpen(true);
            }}
            className="px-2.5 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
          >
            Live Preview
          </button>

          <button
            type="button"
            onClick={() => setBackendModalOpen(true)}
            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
          >
            Backend Sync
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileImport}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
          >
            Import
          </button>
          <button
            type="button"
            onClick={openJsonEditor}
            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
          >
            JSON
          </button>
          <button
            type="button"
            onClick={handleCopyJson}
            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => downloadBundleJson(state)}
            className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
          >
            Export
          </button>
        </div>
      </header>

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

      {/* 3-Column Authoring Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left: Segments & Segment Settings */}
        <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-800 p-3 flex flex-col gap-3 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Segments ({state.segments.length})
            </h2>
            <button
              type="button"
              onClick={addSegment}
              className="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
            >
              + Add
            </button>
          </div>

          <div className="space-y-1.5">
            {state.segments.map((seg) => {
              const isSelected = seg.id === activeSegment?.id;
              const isEntry = seg.id === state.entrySegmentId;
              return (
                <div
                  key={seg.id}
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      selectedSegmentId: seg.id,
                      playheadTime: 0,
                    }))
                  }
                  className={`p-2.5 rounded border cursor-pointer flex items-center justify-between gap-2 ${isSelected
                    ? 'bg-slate-800 border-indigo-500'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                    }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{seg.title}</div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5 font-mono">
                      <span>{seg.id}</span>
                      {isEntry && (
                        <span className="text-indigo-300 bg-indigo-950/80 px-1.5 rounded">
                          entry
                        </span>
                      )}
                    </div>
                  </div>
                  {state.segments.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSegment(seg.id);
                      }}
                      className="text-xs text-slate-400 hover:text-red-400 px-1.5 py-0.5"
                      title="Delete segment"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {activeSegment && (
            <div className="border-t border-slate-800 pt-3 space-y-2.5 text-xs">
              <div className="font-semibold text-slate-300">Segment Properties</div>
              <label className="block space-y-1">
                <span className="text-slate-400">Title</span>
                <input
                  type="text"
                  className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5"
                  value={activeSegment.title}
                  onChange={(e) => updateSegment(activeSegment.id, { title: e.target.value })}
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-slate-400">Duration (s)</span>
                  <input
                    type="number"
                    min={1}
                    step={0.5}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5"
                    value={activeSegment.duration ?? ''}
                    onChange={(e) =>
                      updateSegment(activeSegment.id, {
                        duration: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-slate-400">Next Segment</span>
                  <select
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1.5"
                    value={activeSegment.nextSegmentId ?? ''}
                    onChange={(e) =>
                      updateSegment(activeSegment.id, {
                        nextSegmentId: e.target.value || undefined,
                      })
                    }
                  >
                    <option value="">None (end)</option>
                    {state.segments
                      .filter((s) => s.id !== activeSegment.id)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
            </div>
          )}
        </aside>

        {/* Center: Scrubber, Multi-Track Timeline & Branch Graph */}
        <main className="lg:col-span-6 p-3 flex flex-col gap-3 overflow-y-auto">
          <VideoScrubber
            key={`${activeSegment?.id ?? ''}:${activeSegment?.videoUrl ?? ''}`}
            segment={activeSegment}
            playheadTime={state.playheadTime}
            sampleVideos={SAMPLE_VIDEOS}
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
            onSelectCue={(cueId) => setState((prev) => ({ ...prev, selectedCueId: cueId }))}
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

        {/* Right: Cue Inspector & Validation */}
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

      {/* JSON Bundle Modal */}
      {jsonModalOpen && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Project JSON Bundle</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleLoadRemoteConfig}
                  className="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50"
                >
                  Load Remote Config
                </button>
                <button
                  type="button"
                  onClick={() => setJsonModalOpen(false)}
                  className="text-slate-400 hover:text-white"
                >
                  ✕
                </button>
              </div>
            </div>
            <textarea
              rows={18}
              className="w-full font-mono text-xs bg-slate-950 border border-slate-800 rounded p-3 text-slate-100"
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
            />
            {jsonError && <div className="text-xs text-red-400">{jsonError}</div>}
            <div className="flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setJsonModalOpen(false)}
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyJsonDraft}
                className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
              >
                Apply Bundle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Backend Sync Modal */}
      {backendModalOpen && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-md p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Backend Sync (FastAPI / Flask)</h3>
              <button
                type="button"
                onClick={() => setBackendModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-slate-400">Base URL</span>
              <input
                type="url"
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5"
                value={backendBaseUrl}
                onChange={(e) => setBackendBaseUrl(e.target.value)}
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-slate-400">Project ID</span>
                <input
                  type="text"
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 font-mono"
                  value={backendProjectId}
                  onChange={(e) => setBackendProjectId(e.target.value)}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-slate-400">Preview Session ID</span>
                <input
                  type="text"
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 font-mono"
                  value={backendSessionId}
                  onChange={(e) => setBackendSessionId(e.target.value)}
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-slate-400">Bearer Token (optional)</span>
              <input
                type="password"
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5"
                value={backendAuthToken}
                onChange={(e) => setBackendAuthToken(e.target.value)}
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isBusy || !backendClient}
                onClick={handleBackendLoad}
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50"
              >
                Load Project
              </button>
              <button
                type="button"
                disabled={isBusy || !backendClient}
                onClick={handleBackendSave}
                className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-medium disabled:opacity-50"
              >
                Save Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Preview Modal */}
      <LivePreviewModal
        open={previewOpen}
        bundle={bundle}
        initialSegmentId={previewStartSegmentId}
        onClose={() => setPreviewOpen(false)}
        onRecordDecision={handleRecordPreviewDecision}
      />
    </div>
  );
}

export default App;