export interface VoiceClip {
  provider: 'elevenlabs' | 'stub';
  voiceId: string;
  text: string;
  estimatedDurationSec: number;
  audioUrl: string;
  format: 'mp3' | 'wav';
}

const WORDS_PER_SEC = 2.5;

export async function synthesize(
  text: string,
  voiceId: string = 'alloy',
): Promise<VoiceClip> {
  if (!text.trim()) {
    throw new Error('text must not be empty');
  }
  const wordCount = text.trim().split(/\s+/).length;
  const duration = Math.max(1, Math.round(wordCount / WORDS_PER_SEC));
  const hash = hashText(text);
  return {
    provider: 'stub',
    voiceId,
    text,
    estimatedDurationSec: duration,
    audioUrl: `stub://voice/${voiceId}/${hash}.mp3`,
    format: 'mp3',
  };
}

function hashText(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i++) {
    h = ((h << 5) + h + text.charCodeAt(i)) >>> 0;
  }
  return h.toString(16);
}
