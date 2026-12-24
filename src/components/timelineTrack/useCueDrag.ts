import { useCallback, useEffect, useState } from 'react';

interface UseCueDragParams {
  laneRef: React.RefObject<HTMLDivElement | null>;
  duration: number;
  onUpdateCueTime: (cueId: string, time: number) => void;
}

export function useCueDrag({
  laneRef,
  duration,
  onUpdateCueTime,
}: UseCueDragParams) {
  const [draggingCueId, setDraggingCueId] = useState<string | null>(null);

  const clientXToTime = useCallback(
    (clientX: number): number => {
      const el = laneRef.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return 0;
      const ratio = Math.min(
        1,
        Math.max(0, (clientX - rect.left) / rect.width)
      );
      return Number((ratio * duration).toFixed(1));
    },
    [laneRef, duration]
  );

  useEffect(() => {
    if (!draggingCueId) return;

    const handleMove = (e: MouseEvent) => {
      onUpdateCueTime(draggingCueId, clientXToTime(e.clientX));
    };

    const handleUp = () => {
      setDraggingCueId(null);
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [draggingCueId, clientXToTime, onUpdateCueTime]);

  return { draggingCueId, setDraggingCueId, clientXToTime };
}