import { Timestamp, FieldValue } from "firebase/firestore";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  createdAt: Timestamp;
  currentStreak: number;
  longestStreak: number;
  totalStudyMinutes: number;
  lastStudyDate: string | null; // ISO date
}

export interface Exam {
  id?: string;
  userId: string;
  name: string;
  examDate: string | null; // ISO
  createdAt: Timestamp | FieldValue; // Accept both for writes/reads
  planGenerated: boolean;
  subjects: Array<{
    name: string;
    color: string;
    topics: Array<{
      name: string;
      difficulty: 1 | 2 | 3;
    }>;
  }>;
}

export interface Session {
  id?: string;
  userId: string;
  examId: string;
  topicName: string;
  subjectName: string;
  subjectColor: string;
  date: string; // ISO date (YYYY-MM-DD)
  durationMinutes: number;
  type: "new" | "review";
  status: "pending" | "done" | "skipped";
  orderIndex: number;
  createdAt: Timestamp | FieldValue; // Accept both
}

export interface ChatMessage {
  id?: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  context?: string | null;
  date: string; // ISO date for rate limiting
  createdAt: Timestamp | FieldValue;
}
