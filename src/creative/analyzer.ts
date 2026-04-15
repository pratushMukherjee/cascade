export interface CreativeAnalysis {
  url: string;
  caption: string;
  tags: readonly string[];
  dominantColors: readonly string[];
  brandSafetyScore: number;
  multimodalProvider: 'gpt-4o' | 'gemini-1.5-flash' | 'stub';
}

const TAG_POOL = [
  'lifestyle',
  'product_shot',
  'ugc',
  'minimal',
  'studio',
  'outdoor',
  'closeup',
  'flatlay',
  'athletic',
  'tech',
];

const COLOR_POOL = ['#0a0a0a', '#f7f7f7', '#e63946', '#1d3557', '#457b9d', '#a8dadc', '#fca311'];

export async function analyzeCreative(url: string): Promise<CreativeAnalysis> {
  if (!/^https?:\/\//.test(url) && !url.startsWith('stub://')) {
    throw new Error(`invalid image URL: ${url}`);
  }
  const h = hash(url);
  const tags = pick(TAG_POOL, h, 3);
  const colors = pick(COLOR_POOL, h >>> 3, 2);
  const safety = 70 + (h % 31);

  return {
    url,
    caption: `Creative asset showing ${tags[0]} with ${tags[1]} framing.`,
    tags,
    dominantColors: colors,
    brandSafetyScore: safety,
    multimodalProvider: 'stub',
  };
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function pick<T>(pool: readonly T[], seed: number, n: number): T[] {
  const out: T[] = [];
  const used = new Set<number>();
  for (let i = 0; i < n && i < pool.length; i++) {
    let idx = (seed + i * 2654435761) % pool.length;
    while (used.has(idx)) idx = (idx + 1) % pool.length;
    used.add(idx);
    out.push(pool[idx]);
  }
  return out;
}
