import React from 'react';
import { CueInteractionOverlay } from './CueInteractionOverlay';
import { PreviewEventLog } from './PreviewEventLog';
import type { LivePreviewModalProps } from '../../types/previewTypes';
import { Button, ModalDialog, StatusBadge } from '../ui';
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

  const headerMeta = (
    <>
      <StatusBadge tone="info" className="text-[11px] px-2">
        state: {playerState}
      </StatusBadge>
      {currentSegment && (
        <span className="text-xs text-slate-400 truncate">
          {currentSegment.title} ({currentSegment.id})
        </span>
      )}
    </>
  );

  const headerActions = (
    <>
      <label className="flex items-center gap-1 text-slate-300 cursor-pointer">
        <input
          type="checkbox"
          checked={autoPauseOnCue}
          onChange={(e) => setAutoPauseOnCue(e.target.checked)}
        />
        Pause on cue
      </label>
      <Button size="sm" onClick={resetRun} className="px-2.5">
        Reset
      </Button>
    </>
  );

  return (
    <ModalDialog
      open={open}
      title="Live Player Preview"
      maxWidthClassName="max-w-3xl"
      headerMeta={headerMeta}
      headerActions={headerActions}
      closeLabel="Close live preview"
      onClose={onClose}
    >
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
    </ModalDialog>
  );
};