import { Session } from "../types";

export const calculateStreak = (sessions: Session[]): number => {
  if (sessions.length === 0) return 0;

  // Sort by date ascending
  const sorted = [...sessions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );

  let streak = 0;
  let lastDate: Date | null = null;

  for (const session of sorted) {
    const currentDate = new Date(session.date);
    currentDate.setHours(0, 0, 0, 0);

    if (lastDate) {
      const diffDays = Math.floor(
        (currentDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (diffDays === 1) {
        streak++;
      } else if (diffDays > 1) {
        break;
      }
    } else {
      streak = 1;
    }
    lastDate = currentDate;
  }

  return streak;
};
