const daily = new Map<string, { day: string; count: number }>();

const today = (): string => new Date().toISOString().slice(0, 10);

export const takeDailyAllowance = (userId: string, limit: number): boolean => {
  const day = today();
  const entry = daily.get(userId);

  if (!entry || entry.day !== day) {
    daily.set(userId, { day, count: 1 });
  } else if (entry.count >= limit) {
    return false;
  } else {
    entry.count += 1;
  }

  if (daily.size > 2000) {
    for (const [key, value] of daily) {
      if (value.day !== day) daily.delete(key);
    }
  }

  return true;
};

export const refundDailyAllowance = (userId: string): void => {
  const entry = daily.get(userId);
  if (entry && entry.day === today() && entry.count > 0) entry.count -= 1;
};