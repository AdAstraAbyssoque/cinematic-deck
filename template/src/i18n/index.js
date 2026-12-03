import DICT, { RULES } from '@lang/dict';

export const LANG = typeof __LANG__ === 'string' ? __LANG__ : 'en';
export const ZH = LANG === 'zh';

const CJK = /[\u2e80-\u2fff\u3000-\u303f\u3040-\u9fff\uf900-\ufaff\uff00-\uffef]/;
export const hasCJK = (s) => CJK.test(s);

export function lookup(s) {
  if (!ZH) return null;
  const v = DICT[s];
  if (v !== undefined) return Array.isArray(v) ? { t: v[0], o: v[1] } : { t: v };
  for (const [re, rep] of RULES) if (re.test(s)) return { t: s.replace(re, rep) };
  return null;
}

export const L = (s) => { const r = lookup(s); return r ? r.t : s; };
