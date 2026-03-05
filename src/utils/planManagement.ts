import { db } from "../config/firebase";
import {
  collection,
  query,
  where,
  getDocs,
  writeBatch,
  doc,
  updateDoc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";
import { generatePlan, GeneratedSession } from "./generatePlan";
import { Exam, Session } from "../types";
import { getTodayISO } from "./dateHelpers";

/**
 * Delete all future sessions (date >= today) for a given exam.
 */
const deleteFutureSessions = async (examId: string, userId: string) => {
  const todayISO = getTodayISO();
  console.log(
    "Deleting future sessions for exam:",
    examId,
    "from date:",
    todayISO,
  );
  const sessionsQuery = query(
    collection(db, "sessions"),
    where("userId", "==", userId),
    where("examId", "==", examId),
    where("date", ">=", todayISO),
  );
  const snapshot = await getDocs(sessionsQuery);
  console.log(`Found ${snapshot.size} future sessions to delete.`);
  const batch = writeBatch(db);
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  await batch.commit();
  console.log("Future sessions deleted.");
};

/**
 * Regenerate plan using existing exam data.
 */
export const regeneratePlan = async (
  examId: string,
  userId: string,
  hoursPerDay?: number,
) => {
  console.log("regeneratePlan called with examId:", examId, "userId:", userId);
  try {
    const examRef = doc(db, "exams", examId);
    const examSnap = await getDoc(examRef);
    if (!examSnap.exists()) throw new Error("Exam not found");
    const examData = examSnap.data() as Exam;
    console.log("Exam data loaded:", examData);

    let dailyHours = 2;
    if (!hoursPerDay) {
      const userRef = doc(db, "users", userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        dailyHours = userSnap.data().dailyHours || 2;
        console.log("User dailyHours:", dailyHours);
      }
    } else {
      dailyHours = hoursPerDay;
    }

    await deleteFutureSessions(examId, userId);

    const targetDate = examData.examDate || getTodayISO();
    console.log(
      "Generating plan with targetDate:",
      targetDate,
      "dailyHours:",
      dailyHours,
    );
    const sessions = generatePlan(examData.subjects, targetDate, dailyHours);
    console.log(`Generated ${sessions.length} sessions.`);

    const batch = writeBatch(db);
    sessions.forEach((session: GeneratedSession) => {
      const sessionRef = doc(collection(db, "sessions"));
      const sessionDoc: Session = {
        ...session,
        userId,
        examId,
        createdAt: serverTimestamp(),
        status: "pending",
      };
      batch.set(sessionRef, sessionDoc);
    });
    await batch.commit();
    console.log("New sessions saved.");
  } catch (error) {
    console.error("ERROR in regeneratePlan:", error);
    throw error; // rethrow to be caught in profile screen
  }
};

/**
 * Update plan with new exam data (edit).
 */
export const updatePlan = async (
  examId: string,
  userId: string,
  newExamData: Omit<Exam, "id" | "userId" | "createdAt" | "planGenerated">,
) => {
  console.log("updatePlan called with examId:", examId, "userId:", userId);
  try {
    const examRef = doc(db, "exams", examId);
    await updateDoc(examRef, {
      name: newExamData.name,
      examDate: newExamData.examDate,
      subjects: newExamData.subjects,
    });
    console.log("Exam document updated.");

    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);
    const dailyHours = userSnap.exists() ? userSnap.data().dailyHours || 2 : 2;
    console.log("User dailyHours:", dailyHours);

    await deleteFutureSessions(examId, userId);

    const targetDate = newExamData.examDate || getTodayISO();
    console.log(
      "Generating plan with targetDate:",
      targetDate,
      "dailyHours:",
      dailyHours,
    );
    const sessions = generatePlan(newExamData.subjects, targetDate, dailyHours);
    console.log(`Generated ${sessions.length} sessions.`);

    const batch = writeBatch(db);
    sessions.forEach((session: GeneratedSession) => {
      const sessionRef = doc(collection(db, "sessions"));
      const sessionDoc: Session = {
        ...session,
        userId,
        examId,
        createdAt: serverTimestamp(),
        status: "pending",
      };
      batch.set(sessionRef, sessionDoc);
    });
    await batch.commit();
    console.log("New sessions saved.");
  } catch (error) {
    console.error("ERROR in updatePlan:", error);
    throw error;
  }
};

/**
 * Delete entire plan.
 */
export const deletePlan = async (examId: string, userId: string) => {
  console.log("deletePlan called with examId:", examId, "userId:", userId);
  try {
    const batch = writeBatch(db);

    const examRef = doc(db, "exams", examId);
    batch.delete(examRef);

    const sessionsQuery = query(
      collection(db, "sessions"),
      where("examId", "==", examId),
    );
    const snapshot = await getDocs(sessionsQuery);
    snapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();
    console.log("Plan deleted.");
  } catch (error) {
    console.error("ERROR in deletePlan:", error);
    throw error;
  }
};
