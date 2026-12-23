import { afterEach, describe, expect, it, vi } from 'vitest';
import { createBackendClient } from '../../src/io/backendClient';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('IVLabsBackendClient.fetchProjectBundle', () => {
  it('rejects responses that are not project bundles', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ project: {} }), {
        headers: { 'Content-Type': 'application/json' },
      })
    ));

    await expect(
      createBackendClient({ baseUrl: '' }).fetchProjectBundle('demo-project')
    ).rejects.toThrow(
      'Invalid backend response for project "demo-project": expected a project object with "segments" and "cues" arrays whose items have string IDs.'
    );
  });

  it('accepts project bundles with segment and cue IDs', async () => {
    const bundle = {
      version: '1.0.0',
      entrySegmentId: 'intro',
      segments: [{ id: 'intro', title: 'Intro', videoUrl: 'https://example.com/intro.mp4' }],
      cues: [],
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify(bundle), {
        headers: { 'Content-Type': 'application/json' },
      })
    ));

    await expect(
      createBackendClient({ baseUrl: '' }).fetchProjectBundle('demo-project')
    ).resolves.toEqual(bundle);
  });
});
