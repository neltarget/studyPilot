import { db } from "../config/firebase";
import {
  collection,
  writeBatch,
  doc,
  serverTimestamp,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { Exam, Session } from "../types";

/**
 * Save a new plan, deleting any existing plan for the user first.
 */
export const savePlan = async (
  userId: string,
  examData: Omit<Exam, "id" | "userId" | "createdAt" | "planGenerated">,
  sessions: Omit<Session, "id" | "userId" | "examId" | "createdAt">[],
): Promise<void> => {
  const batch = writeBatch(db);

  // 1. Delete any existing exams and their sessions for this user
  const existingExamsQuery = query(
    collection(db, "exams"),
    where("userId", "==", userId),
  );
  const existingExamsSnapshot = await getDocs(existingExamsQuery);

  for (const examDoc of existingExamsSnapshot.docs) {
    // Delete all sessions for this exam
    const sessionsQuery = query(
      collection(db, "sessions"),
      where("examId", "==", examDoc.id),
    );
    const sessionsSnapshot = await getDocs(sessionsQuery);
    sessionsSnapshot.forEach((sessionDoc) => {
      batch.delete(sessionDoc.ref);
    });
    // Delete the exam itself
    batch.delete(examDoc.ref);
  }

  // 2. Create new exam document
  const examRef = doc(collection(db, "exams"));
  const exam: Exam = {
    ...examData,
    userId,
    createdAt: serverTimestamp(),
    planGenerated: true,
  };
  batch.set(examRef, exam);

  // 3. Create new session documents
  sessions.forEach((session) => {
    const sessionRef = doc(collection(db, "sessions"));
    const sessionDoc: Session = {
      ...session,
      userId,
      examId: examRef.id,
      createdAt: serverTimestamp(),
    };
    batch.set(sessionRef, sessionDoc);
  });

  // 4. Commit batch
  await batch.commit();
};
