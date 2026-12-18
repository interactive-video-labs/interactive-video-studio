import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { IVLabsSegment } from '../schema/ivlabsSchema';

export interface SampleVideoPreset {
    label: string;
    url: string;
}

export interface SubtitleEntry {
    id: string;
    start: number;
    end: number;
    text: string;
}

export interface VideoScrubberProps {
    segment: IVLabsSegment | null;
    playheadTime: number;
    sampleVideos?: SampleVideoPreset[];
    onSeek: (seconds: number) => void;
    onPlayheadChange: (seconds: number) => void;
    onAddCueAtPlayhead: () => void;
    onUpdateSegmentVideoUrl?: (segmentId: string, url: string) => void;
    onDetectedDuration?: (segmentId: string, duration: number) => void;
}

const DEFAULT_SAMPLES: SampleVideoPreset[] = [
    {
        label: 'Sample 1 (Flower)',
        url: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    },
    {
        label: 'Sample 2 (Big Buck Bunny)',
        url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    },
];

function formatTime(sec: number): string {
    const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
    const mins = Math.floor(safe / 60);
    const rem = (safe % 60).toFixed(1).padStart(4, '0');
    return `${mins}:${rem}`;
}

function parseTimestamp(raw: string): number {
    const parts = raw.trim().replace(',', '.').split(':').map(Number);
    if (parts.some((n) => Number.isNaN(n))) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] ?? 0;
}

/** Lightweight WebVTT parser for authoring subtitle-linked cues locally */
export function parseWebVtt(vttText: string): SubtitleEntry[] {
    const blocks = vttText.replace(/\r\n/g, '\n').split(/\n\n+/);
    const entries: SubtitleEntry[] = [];

    for (const block of blocks) {
        const lines = block
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean);
        if (lines.length === 0 || lines[0].startsWith('WEBVTT')) continue;

        const timingIndex = lines.findIndex((l) => l.includes('-->'));
        if (timingIndex === -1) continue;

        const [startRaw, endRaw] = lines[timingIndex].split('-->');
        const start = parseTimestamp(startRaw ?? '0');
        const end = parseTimestamp((endRaw ?? '0').split(/\s+/)[0] ?? '0');
        const text = lines.slice(timingIndex + 1).join(' ').trim();
        if (!text) continue;

        entries.push({
            id: timingIndex > 0 ? lines[0] : `vtt-${entries.length + 1}`,
            start,
            end,
            text,
        });
    }

    return entries;
}

export const VideoScrubber: React.FC<VideoScrubberProps> = ({
    segment,
    playheadTime,
    sampleVideos = DEFAULT_SAMPLES,
    onSeek,
    onPlayheadChange,
    onAddCueAtPlayhead,
    onUpdateSegmentVideoUrl,
    onDetectedDuration,
}) => {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const vttInputRef = useRef<HTMLInputElement | null>(null);

    const [isPlaying, setIsPlaying] = useState(false);
    const [playbackRate, setPlaybackRate] = useState(1);
    const [mediaDuration, setMediaDuration] = useState<number | null>(null);
    const [subtitles, setSubtitles] = useState<SubtitleEntry[]>([]);
    const [customUrlDraft, setCustomUrlDraft] = useState(segment?.videoUrl ?? '');

    useEffect(() => {
        const vid = videoRef.current;
        if (!vid || !segment) return;
        if (vid.getAttribute('src') !== segment.videoUrl) {
            vid.src = segment.videoUrl;
            vid.load();
        }
    }, [segment?.id, segment?.videoUrl]);

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.playbackRate = playbackRate;
        }
    }, [playbackRate]);

    const effectiveDuration = useMemo(() => {
        if (typeof segment?.duration === 'number' && segment.duration > 0) {
            return segment.duration;
        }
        if (typeof mediaDuration === 'number' && mediaDuration > 0) {
            return mediaDuration;
        }
        return 20;
    }, [segment?.duration, mediaDuration]);

    const activeSubtitle = useMemo(
        () => subtitles.find((s) => playheadTime >= s.start && playheadTime <= s.end) ?? null,
        [subtitles, playheadTime]
    );

    const togglePlay = async () => {
        const vid = videoRef.current;
        if (!vid) return;
        if (vid.paused) {
            await vid.play().catch(() => undefined);
        } else {
            vid.pause();
        }
    };

    const stepBy = (delta: number) => {
        const next = Math.max(0, Math.min(effectiveDuration, playheadTime + delta));
        onSeek(next);
        if (videoRef.current) {
            videoRef.current.currentTime = next;
        }
    };

    const handleVttUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const content = await file.text();
        setSubtitles(parseWebVtt(content));
        e.target.value = '';
    };

    if (!segment) {
        return (
            <section className="bg-slate-900 border border-slate-800 rounded-lg p-4 text-xs text-slate-400">
                Select or create a segment to scrub video and place cues.
            </section>
        );
    }

    return (
        <section className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2.5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="text-sm font-medium text-slate-100">{segment.title}</h3>
                    <p className="text-[11px] text-slate-400 font-mono">{segment.id}</p>
                </div>

                <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono text-slate-300">
                        {formatTime(playheadTime)} / {formatTime(effectiveDuration)}
                    </span>
                    <button
                        type="button"
                        onClick={onAddCueAtPlayhead}
                        className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
                    >
                        + Cue @ Playhead
                    </button>
                </div>
            </div>

            {/* Video Surface */}
            <div className="relative bg-black rounded overflow-hidden">
                <video
                    ref={videoRef}
                    controls
                    className="w-full max-h-64 object-contain"
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onTimeUpdate={(e) => onPlayheadChange(e.currentTarget.currentTime)}
                    onLoadedMetadata={(e) => {
                        const dur = e.currentTarget.duration;
                        if (Number.isFinite(dur) && dur > 0) {
                            const rounded = Number(dur.toFixed(1));
                            setMediaDuration(rounded);
                            if (!segment.duration) {
                                onDetectedDuration?.(segment.id, rounded);
                            }
                        }
                    }}
                />
                {activeSubtitle && (
                    <div className="pointer-events-none absolute bottom-10 inset-x-4 flex justify-center">
                        <span className="px-2.5 py-1 rounded bg-black/80 text-slate-100 text-xs text-center">
                            {activeSubtitle.text}
                        </span>
                    </div>
                )}
            </div>

            {/* Transport & Source Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => stepBy(-1)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
                        title="Step back 1s"
                    >
                        -1s
                    </button>
                    <button
                        type="button"
                        onClick={togglePlay}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 font-medium"
                    >
                        {isPlaying ? 'Pause' : 'Play'}
                    </button>
                    <button
                        type="button"
                        onClick={() => stepBy(1)}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
                        title="Step forward 1s"
                    >
                        +1s
                    </button>

                    <select
                        aria-label="Playback speed"
                        value={playbackRate}
                        onChange={(e) => setPlaybackRate(Number(e.target.value))}
                        className="bg-slate-800 border border-slate-700 rounded px-1.5 py-1 text-slate-200"
                    >
                        <option value={0.5}>0.5x</option>
                        <option value={1}>1x</option>
                        <option value={1.25}>1.25x</option>
                        <option value={1.5}>1.5x</option>
                        <option value={2}>2x</option>
                    </select>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                    <input
                        ref={vttInputRef}
                        type="file"
                        accept=".vtt,text/vtt"
                        className="hidden"
                        onChange={handleVttUpload}
                    />
                    <button
                        type="button"
                        onClick={() => vttInputRef.current?.click()}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
                    >
                        Load .VTT ({subtitles.length})
                    </button>
                    {sampleVideos.map((preset) => (
                        <button
                            key={preset.label}
                            type="button"
                            onClick={() => {
                                setCustomUrlDraft(preset.url);
                                onUpdateSegmentVideoUrl?.(segment.id, preset.url);
                            }}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700"
                        >
                            {preset.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
                <input
                    type="range"
                    min={0}
                    max={effectiveDuration}
                    step={0.1}
                    value={Math.min(playheadTime, effectiveDuration)}
                    onChange={(e) => {
                        const next = Number(e.target.value);
                        onSeek(next);
                        if (videoRef.current) {
                            videoRef.current.currentTime = next;
                        }
                    }}
                    aria-label="Scrub video timeline"
                    className="w-full accent-indigo-500 cursor-pointer"
                />
                <span className="font-mono text-slate-400 whitespace-nowrap">
                    {formatTime(playheadTime)}
                </span>
            </div>

            {/* Custom Video URL */}
            {onUpdateSegmentVideoUrl && (
                <form
                    className="flex gap-1.5 text-xs"
                    onSubmit={(e) => {
                        e.preventDefault();
                        const url = customUrlDraft.trim();
                        if (url) onUpdateSegmentVideoUrl(segment.id, url);
                    }}
                >
                    <input
                        type="text"
                        aria-label="Video URL"
                        placeholder="Enter video URL..."
                        value={customUrlDraft}
                        onChange={(e) => setCustomUrlDraft(e.target.value)}
                        className="min-w-0 flex-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-100"
                    />
                    <button
                        type="submit"
                        disabled={!customUrlDraft.trim()}
                        className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-50"
                    >
                        Load URL
                    </button>
                </form>
            )}
        </section>
    )
}