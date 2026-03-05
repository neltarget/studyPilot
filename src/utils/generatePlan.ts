import { Subject, Difficulty } from "../stores/examStore";

export interface GeneratedSession {
  topicName: string;
  subjectName: string;
  subjectColor: string;
  date: string; // ISO
  durationMinutes: number;
  type: "new" | "review";
  orderIndex: number;
  status: "pending";
}

/**
 * Generate a study plan with spaced repetition and a final review week.
 * @param subjects Array of subjects with topics and difficulties.
 * @param examDate ISO date string of exam.
 * @param dailyHours Number of study hours per day.
 * @returns Array of session objects.
 */
export const generatePlan = (
  subjects: Subject[],
  examDate: string,
  dailyHours = 2,
): GeneratedSession[] => {
  const sessions: GeneratedSession[] = [];
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);
  const endDate = new Date(examDate);
  endDate.setHours(0, 0, 0, 0);

  // Get all available days (excluding Sundays)
  const allDays = getDaysBetween(startDate, endDate, true);
  if (allDays.length === 0) return sessions;

  // Max sessions per day (assuming 25 min each)
  const maxSessionsPerDay = Math.max(1, Math.floor((dailyHours * 60) / 25));

  // Split into learning days and review‑only days (last 7 days)
  const reviewOnlyStart = new Date(endDate);
  reviewOnlyStart.setDate(reviewOnlyStart.getDate() - 7);
  const learningDays = allDays.filter((d) => d < reviewOnlyStart);
  const reviewOnlyDays = allDays.filter((d) => d >= reviewOnlyStart);

  // Flatten topics with metadata and sort by difficulty (hardest first)
  const topicsList: Array<{
    topicName: string;
    subjectName: string;
    subjectColor: string;
    difficulty: Difficulty;
  }> = [];
  subjects.forEach((subject) => {
    subject.topics.forEach((topic) => {
      topicsList.push({
        topicName: topic.name,
        subjectName: subject.name,
        subjectColor: subject.color,
        difficulty: topic.difficulty,
      });
    });
  });
  topicsList.sort((a, b) => b.difficulty - a.difficulty);

  // Daily capacity tracker
  const dailyCount: Map<string, number> = new Map();
  allDays.forEach((d) => dailyCount.set(d.toISOString(), 0));

  // Helper to add a session if capacity allows
  const addSession = (
    date: Date,
    topic: (typeof topicsList)[0],
    type: "new" | "review",
  ): boolean => {
    const key = date.toISOString();
    const count = dailyCount.get(key) || 0;
    if (count >= maxSessionsPerDay) return false;
    sessions.push({
      topicName: topic.topicName,
      subjectName: topic.subjectName,
      subjectColor: topic.subjectColor,
      date: formatDateToISO(date),
      durationMinutes: 25,
      type,
      orderIndex: sessions.length,
      status: "pending",
    });
    dailyCount.set(key, count + 1);
    return true;
  };

  // Step 1: Schedule learning sessions on learning days
  let topicIndex = 0;
  for (const day of learningDays) {
    while (topicIndex < topicsList.length) {
      const added = addSession(day, topicsList[topicIndex], "new");
      if (!added) break;
      topicIndex++;
    }
    if (topicIndex >= topicsList.length) break;
  }

  // If some topics never got a learning session, schedule them on the earliest review days
  if (topicIndex < topicsList.length) {
    for (const day of reviewOnlyDays) {
      while (topicIndex < topicsList.length) {
        const added = addSession(day, topicsList[topicIndex], "new");
        if (!added) break;
        topicIndex++;
      }
      if (topicIndex >= topicsList.length) break;
    }
  }

  // Step 2: Schedule review sessions with spaced repetition
  // Intervals (days after learning) based on difficulty
  const reviewIntervals: Record<Difficulty, number[]> = {
    1: [7], // easy: one review after 7 days
    2: [3, 10], // medium: reviews after 3 and 10 days
    3: [2, 5, 14], // hard: reviews after 2, 5, and 14 days
  };

  const learningSessions = sessions.filter((s) => s.type === "new");
  learningSessions.forEach((learnSession) => {
    const learnDate = new Date(learnSession.date);
    const topic = topicsList.find(
      (t) =>
        t.topicName === learnSession.topicName &&
        t.subjectName === learnSession.subjectName,
    );
    if (!topic) return;
    const intervals = reviewIntervals[topic.difficulty] || [];

    intervals.forEach((daysLater) => {
      const reviewDate = new Date(learnDate);
      reviewDate.setDate(reviewDate.getDate() + daysLater);
      if (reviewDate <= endDate) {
        // Try to add on exact date; if full, push to next available day (up to 5 days later)
        let targetDate = reviewDate;
        let attempts = 0;
        while (attempts < 5) {
          const added = addSession(targetDate, topic, "review");
          if (added) break;
          targetDate.setDate(targetDate.getDate() + 1);
          if (targetDate > endDate) break;
          attempts++;
        }
      }
    });
  });

  // Step 3: Add final review‑only week sessions (already included in reviews above, but we might want to add additional reviews)
  // For now, the last 7 days are already part of the review sessions scheduled above.
  // If a topic had no review scheduled in the last week, we could add one, but that's optional.

  // Sort all sessions by date, then orderIndex
  sessions.sort((a, b) => {
    if (a.date === b.date) return a.orderIndex - b.orderIndex;
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });

  return sessions;
};

// Helper functions
const formatDateToISO = (date: Date): string => {
  return date.toISOString().split("T")[0];
};

const getDaysBetween = (
  start: Date,
  end: Date,
  excludeSundays: boolean,
): Date[] => {
  const days: Date[] = [];
  const current = new Date(start);
  while (current <= end) {
    if (!excludeSundays || current.getDay() !== 0) {
      days.push(new Date(current));
    }
    current.setDate(current.getDate() + 1);
  }
  return days;
};
