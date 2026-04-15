import { describe, expect, it } from 'vitest';
import { synthesize } from '../src/voice/tts.js';

describe('voice synthesizer', () => {
  it('returns a VoiceClip with an estimated duration', async () => {
    const clip = await synthesize('Hello there GR0 account manager', 'alloy');
    expect(clip.provider).toBe('stub');
    expect(clip.voiceId).toBe('alloy');
    expect(clip.estimatedDurationSec).toBeGreaterThan(0);
    expect(clip.audioUrl).toMatch(/^stub:\/\//);
    expect(clip.format).toBe('mp3');
  });

  it('throws on empty text', async () => {
    await expect(synthesize('   ')).rejects.toThrow();
  });

  it('produces a different audioUrl for different text', async () => {
    const a = await synthesize('first briefing');
    const b = await synthesize('second briefing');
    expect(a.audioUrl).not.toBe(b.audioUrl);
  });
});
