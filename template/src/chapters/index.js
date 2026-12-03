import { introChapter, evidenceChapter, closeChapter } from './demo.js';
import { createHUD } from './kit.js';

// Order = talk order. Each chapter: { id, num, part, title, section, speaker, speakerName, criteria, look, cam, beats, create }.
export function buildChapters() {
  const list = [introChapter(), evidenceChapter(), closeChapter()];
  list.config = {
    parts: ['Opening', 'Patterns', 'Close'],
    barFrom: 'intro.grid',
    barUntil: 'close.end',
    tracker: { items: ['CLARITY', 'EVIDENCE', 'HONESTY'], from: 'evidence.pools', until: 'close.end' },
  };
  const hud = { id: 'hud', beats: [], create: (ctx) => createHUD(ctx, list) };
  return Object.assign(list, { hud });
}
