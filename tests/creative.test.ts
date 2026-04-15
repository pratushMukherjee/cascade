import { describe, expect, it } from 'vitest';
import { analyzeCreative } from '../src/creative/analyzer.js';

describe('creative analyzer', () => {
  it('returns tags, colors, and a brand safety score', async () => {
    const a = await analyzeCreative('https://cdn.gr0.dev/creatives/winter-hero-01.jpg');
    expect(a.tags.length).toBeGreaterThan(0);
    expect(a.dominantColors.length).toBeGreaterThan(0);
    expect(a.brandSafetyScore).toBeGreaterThanOrEqual(70);
    expect(a.brandSafetyScore).toBeLessThanOrEqual(100);
    expect(a.caption.length).toBeGreaterThan(0);
  });

  it('is deterministic for the same URL', async () => {
    const a = await analyzeCreative('https://cdn.gr0.dev/a.jpg');
    const b = await analyzeCreative('https://cdn.gr0.dev/a.jpg');
    expect(a).toEqual(b);
  });

  it('throws on invalid URL', async () => {
    await expect(analyzeCreative('not a url')).rejects.toThrow();
  });
});
