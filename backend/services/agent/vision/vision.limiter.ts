const WINDOW_MS = 60_000;
const hits = new Map<string, number[]>();
let active = 0;

export const allowRequest = (userId: string, limit: number): boolean => {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((time) => now - time < WINDOW_MS);

  if (recent.length >= limit) {
    hits.set(userId, recent);
    return false;
  }

  recent.push(now);
  hits.set(userId, recent);

  if (hits.size > 1000) {
    for (const [key, times] of hits) {
      if (times.every((time) => now - time >= WINDOW_MS)) hits.delete(key);
    }
  }

  return true;
};

export const acquireSlot = (max: number): (() => void) | null => {
  if (active >= max) return null;
  active += 1;

  let released = false;
  return () => {
    if (!released) {
      released = true;
      active -= 1;
    }
  };
};