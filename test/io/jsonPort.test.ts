import { describe, expect, it } from 'vitest';
import { parseRemoteConfigJson } from '../../src/io/jsonPort';

describe('parseRemoteConfigJson', () => {
  it('converts player cues and branched videos into an editor bundle', () => {
    const bundle = parseRemoteConfigJson(JSON.stringify({
      videoUrl: 'https://example.com/main.mp4',
      cues: [
        {
          id: 'subtitle-quiz',
          source: 'subtitle',
          subtitleText: 'A subtitle trigger',
          payload: {
            interaction: {
              type: 'choice',
              question: 'Choose an answer',
              options: ['First', 'Second'],
            },
          },
        },
        {
          id: 'branch',
          time: 10,
          payload: {
            interaction: {
              type: 'choice-video-segment-change',
              options: [{ level: 'Segment A', video: 'https://example.com/a.mp4' }],
            },
          },
        },
        {
          id: 'end',
          time: 15,
          payload: { message: 'Thanks for watching!' },
        },
      ],
      translations: { en: { Submit: 'Submit' } },
    }));

    expect(bundle.entrySegmentId).toBe('main');
    expect(bundle.segments).toEqual([
      {
        id: 'main',
        title: 'Main Video',
        videoUrl: 'https://example.com/main.mp4',
        isEntry: true,
        duration: 15,
      },
      {
        id: 'segment-a',
        title: 'Segment A',
        videoUrl: 'https://example.com/a.mp4',
      },
    ]);
    expect(bundle.cues[0]).toMatchObject({
      id: 'subtitle-quiz',
      time: 0,
      subtitleMatch: 'A subtitle trigger',
      interactionType: 'choice',
      prompt: 'Choose an answer',
      options: [
        { id: 'opt-1-1', label: 'First' },
        { id: 'opt-1-2', label: 'Second' },
      ],
    });
    expect(bundle.cues[1].options?.[0]).toMatchObject({
      label: 'Segment A',
      targetSegmentId: 'segment-a',
    });
    expect(bundle.cues[2]).toMatchObject({
      interactionType: 'text',
      prompt: 'Thanks for watching!',
    });
    expect(bundle.translations).toEqual({ en: { Submit: 'Submit' } });
  });

  it('continues to accept editor bundle JSON', () => {
    const bundle = parseRemoteConfigJson(JSON.stringify({
      version: '1.0.0',
      entrySegmentId: 'intro',
      segments: [{ id: 'intro', title: 'Intro', videoUrl: 'https://example.com/intro.mp4' }],
      cues: [],
    }));

    expect(bundle.version).toBe('1.0.0');
    expect(bundle.entrySegmentId).toBe('intro');
  });
});
