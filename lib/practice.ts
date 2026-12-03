export const TOTAL = 108;
export const COURSES = [108, 36] as const;
export function tensOf(total: number) { return Array.from({ length: Math.floor(total / 10) }, (_, i) => (i + 1) * 10); }
export type Mode = 'a' | 'interval' | 'custom';
export type PlanResult = { rounds: number[]; error: string };

export function makePlan(mode: Mode, interval: string, custom: string, total: number = TOTAL): PlanResult {
  if (mode === 'a') return { rounds: [], error: '' };
  const text = (mode === 'interval' ? interval : custom).normalize('NFKC').trim();
  if (mode === 'custom' && !text) return { rounds: [], error: '' };
  const tokens = mode === 'interval' ? [text] : text.split(/[\s,、;]+/).filter(Boolean);
  if (!tokens.length || tokens.some(t => !/^\d+$/.test(t) || Number(t) < 1 || Number(t) > total)) {
    return { rounds: [], error: mode === 'interval' ? `間隔は1〜${total}の整数で入力してください。` : `Bにする回を1〜${total}の整数で入力してください。例：10、20、30` };
  }
  const rounds = mode === 'interval'
    ? Array.from({ length: Math.floor(total / Number(text)) }, (_, i) => (i + 1) * Number(text))
    : [...new Set(tokens.map(Number))].sort((a, b) => a - b);
  return { rounds, error: '' };
}

export type Session = { total: number; count: number; bRounds: number[]; started: boolean };
export function readSession(value: string | null): Session | null {
  if (!value) return null;
  try {
    const saved = JSON.parse(value);
    // 36回コース追加前の記録には total が無いので108回として読む
    const total = saved?.total ?? TOTAL;
    if (!COURSES.includes(total)) return null;
    if (saved?.version !== 1 || !Number.isInteger(saved.count) || saved.count < 0 || saved.count > total ||
      typeof saved.started !== 'boolean' || !Array.isArray(saved.bRounds) || saved.bRounds.length > total ||
      saved.bRounds.some((n: unknown) => typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > total)) return null;
    return { total, count: saved.count, started: saved.started, bRounds: [...new Set<number>(saved.bRounds)].sort((a, b) => a - b) };
  } catch { return null; }
}
export function nextCount(count: number, total: number = TOTAL) { return Math.min(total, count + 1); }
export function previousCount(count: number) { return Math.max(0, count - 1); }
export function roundType(round: number, bRounds: number[]) {
  return bRounds.includes(round) ? 'B' : 'A';
}
