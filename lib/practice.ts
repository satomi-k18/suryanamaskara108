export const TOTAL = 108;
export type Mode = 'a' | 'interval' | 'custom';
export type PlanResult = { rounds: number[]; error: string };

export function makePlan(mode: Mode, interval: string, custom: string): PlanResult {
  if (mode === 'a') return { rounds: [], error: '' };
  const text = (mode === 'interval' ? interval : custom).normalize('NFKC').trim();
  if (mode === 'custom' && !text) return { rounds: [], error: '' };
  const tokens = mode === 'interval' ? [text] : text.split(/[\s,、;]+/).filter(Boolean);
  if (!tokens.length || tokens.some(t => !/^\d+$/.test(t) || Number(t) < 1 || Number(t) > TOTAL)) {
    return { rounds: [], error: mode === 'interval' ? '間隔は1〜108の整数で入力してください。' : 'Bにする回を1〜108の整数で入力してください。例：10、20、30' };
  }
  const rounds = mode === 'interval'
    ? Array.from({ length: Math.floor(TOTAL / Number(text)) }, (_, i) => (i + 1) * Number(text))
    : [...new Set(tokens.map(Number))].sort((a, b) => a - b);
  return { rounds, error: '' };
}

export type Session = { count: number; bRounds: number[]; started: boolean };
export function readSession(value: string | null): Session | null {
  if (!value) return null;
  try {
    const saved = JSON.parse(value);
    if (saved?.version !== 1 || !Number.isInteger(saved.count) || saved.count < 0 || saved.count > TOTAL ||
      typeof saved.started !== 'boolean' || !Array.isArray(saved.bRounds) || saved.bRounds.length > TOTAL ||
      saved.bRounds.some((n: unknown) => typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > TOTAL)) return null;
    return { count: saved.count, started: saved.started, bRounds: [...new Set<number>(saved.bRounds)].sort((a, b) => a - b) };
  } catch { return null; }
}
export function nextCount(count: number) { return Math.min(TOTAL, count + 1); }
export function previousCount(count: number) { return Math.max(0, count - 1); }
export function roundType(round: number, bRounds: number[]) {
  return bRounds.includes(round) ? 'B' : 'A';
}
