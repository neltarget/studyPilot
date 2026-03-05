import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type Difficulty = 1 | 2 | 3; // 1=easy, 2=medium, 3=hard
export type PreferredTime = "morning" | "afternoon" | "evening" | "";

export interface Topic {
  name: string;
  difficulty: Difficulty;
}

export interface Subject {
  name: string;
  topics: Topic[];
  color: string; // will be assigned later
}

interface ExamState {
  examName: string;
  examDate: string | null; // ISO string
  dailyHours: number; // default 2
  preferredTime: PreferredTime;
  subjects: Subject[];
  setExamName: (name: string) => void;
  setExamDate: (date: string | null) => void;
  setDailyHours: (hours: number) => void;
  setPreferredTime: (time: PreferredTime) => void;
  addSubject: (subject: Subject) => void;
  updateSubject: (index: number, subject: Subject) => void;
  removeSubject: (index: number) => void;
  clearExam: () => void;
}

export const useExamStore = create<ExamState>()(
  persist(
    (set) => ({
      examName: "",
      examDate: null,
      dailyHours: 2,
      preferredTime: "",
      subjects: [],
      setExamName: (name) => set({ examName: name }),
      setExamDate: (date) => set({ examDate: date }),
      setDailyHours: (hours) => set({ dailyHours: hours }),
      setPreferredTime: (time) => set({ preferredTime: time }),
      addSubject: (subject) =>
        set((state) => ({ subjects: [...state.subjects, subject] })),
      updateSubject: (index, subject) =>
        set((state) => {
          const newSubjects = [...state.subjects];
          newSubjects[index] = subject;
          return { subjects: newSubjects };
        }),
      removeSubject: (index) =>
        set((state) => ({
          subjects: state.subjects.filter((_, i) => i !== index),
        })),
      clearExam: () =>
        set({
          examName: "",
          examDate: null,
          subjects: [],
          dailyHours: 2,
          preferredTime: "",
        }),
    }),
    {
      name: "exam-storage",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
