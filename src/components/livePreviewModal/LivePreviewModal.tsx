import React from 'react';
import { CueInteractionOverlay } from './CueInteractionOverlay';
import { PreviewEventLog } from './PreviewEventLog';
import type { LivePreviewModalProps } from '../../types/previewTypes';
import { SegmentCueBar } from './SegmentCueBar';
import { usePreviewSession } from './usePreviewSession';

export const LivePreviewModal: React.FC<LivePreviewModalProps> = ({
  open,
  bundle,
  initialSegmentId,
  onClose,
  onRecordDecision,
}) => {
  const {
    videoRef,
    currentSegment,
    segmentCues,
    playerState,
    activeCue,
    textAnswer,
    setTextAnswer,
    events,
    autoPauseOnCue,
    setAutoPauseOnCue,
    handleTimeUpdate,
    transitionToSegment,
    completeChoice,
    completeText,
    resetRun,
    handleVideoPlay,
    handleVideoPause,
    handleVideoEnded,
    testCueAtTime,
  } = usePreviewSession({
    open,
    bundle,
    initialSegmentId,
    onRecordDecision,
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-700 rounded-lg w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm font-semibold text-slate-100 truncate">
              Live Player Preview
            </h2>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-indigo-300">
              state: {playerState}
            </span>
            {currentSegment && (
              <span className="text-xs text-slate-400 truncate">
                {currentSegment.title} ({currentSegment.id})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <label className="flex items-center gap-1 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPauseOnCue}
                onChange={(e) => setAutoPauseOnCue(e.target.checked)}
              />
              Pause on cue
            </label>
            <button
              type="button"
              onClick={resetRun}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1 text-slate-400 hover:text-white"
              aria-label="Close live preview"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3 overflow-y-auto text-xs">
          {!currentSegment ? (
            <div className="text-slate-400">
              No segments available in this bundle.
            </div>
          ) : (
            <>
              <div className="relative bg-black rounded overflow-hidden">
                <video
                  ref={videoRef}
                  controls
                  className="w-full max-h-64 object-contain"
                  onPlay={handleVideoPlay}
                  onPause={handleVideoPause}
                  onEnded={handleVideoEnded}
                  onTimeUpdate={(e) =>
                    handleTimeUpdate(e.currentTarget.currentTime)
                  }
                />

                {activeCue && (
                  <CueInteractionOverlay
                    cue={activeCue}
                    textAnswer={textAnswer}
                    onTextAnswerChange={setTextAnswer}
                    onSubmitText={completeText}
                    onSelectChoice={completeChoice}
                  />
                )}
              </div>

              <SegmentCueBar
                segment={currentSegment}
                cues={segmentCues}
                onTestCue={testCueAtTime}
                onTransitionNext={(targetId) =>
                  transitionToSegment(targetId, 'manual next')
                }
              />
            </>
          )}

          <PreviewEventLog events={events} />
        </div>
      </div>
    </div>
  );
};