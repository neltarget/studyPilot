import { useRouter } from "expo-router";
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
  getDocs,
  orderBy,
  limit,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "../../src/config/firebase";
import { useAuthStore } from "../../src/stores/authStore";
import { Session, Exam } from "../../src/types";
import { getTodayISO } from "../../src/utils/dateHelpers";
import { calculateStreak } from "../../src/utils/streakCalculator";

export default function TodayScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [streak, setStreak] = useState(0);
  const [userName, setUserName] = useState("");
  const [examName, setExamName] = useState<string | null>(null);
  const [examDate, setExamDate] = useState<string | null>(null);
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

  // Helper to recalculate streak from all done sessions and update user doc
  const updateStreak = async () => {
    if (!user) return;
    try {
      const q = query(
        collection(db, "sessions"),
        where("userId", "==", user.uid),
        where("status", "==", "done"),
      );
      const snapshot = await getDocs(q);
      const doneSessions = snapshot.docs.map((doc) => doc.data() as Session);
      const newStreak = calculateStreak(doneSessions);

      await updateDoc(doc(db, "users", user.uid), {
        currentStreak: newStreak,
      });
    } catch (error) {
      console.error("Error updating streak:", error);
    }
  };

  // Fetch today's sessions, user profile, and exam data
  useEffect(() => {
    if (!user) {
      router.replace("/landing");
      return;
    }

    const todayISO = getTodayISO();

    // 1. Listen to today's sessions
    const sessionsQuery = query(
      collection(db, "sessions"),
      where("userId", "==", user.uid),
      where("date", "==", todayISO),
    );

    const unsubscribeSessions = onSnapshot(sessionsQuery, (snapshot) => {
      const sessionsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Session[];
      sessionsData.sort((a, b) => a.orderIndex - b.orderIndex);
      setSessions(sessionsData);
      setLoading(false);
    });

    // 2. Listen to user profile for streak and name
    const userDocRef = doc(db, "users", user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (docSnapshot) => {
      if (docSnapshot.exists()) {
        const data = docSnapshot.data();
        setStreak(data.currentStreak || 0);
        setUserName(data.name?.split(" ")[0] || "there");
      }
    });

    // 3. Listen to the most recent exam (one per user)
    const examsQuery = query(
      collection(db, "exams"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(1),
    );

    const unsubscribeExams = onSnapshot(examsQuery, (snapshot) => {
      if (!snapshot.empty) {
        const exam = snapshot.docs[0].data() as Exam;
        setExamName(exam.name || null);
        setExamDate(exam.examDate || null);
      } else {
        setExamName(null);
        setExamDate(null);
      }
    });

    return () => {
      unsubscribeSessions();
      unsubscribeUser();
      unsubscribeExams();
    };
  }, [user]);

  // Calculate days left when examDate changes
  useEffect(() => {
    if (examDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const exam = new Date(examDate);
      exam.setHours(0, 0, 0, 0);
      const diffTime = exam.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setDaysLeft(diffDays);
    } else {
      setDaysLeft(null);
    }
  }, [examDate]);

  const handleDone = async (sessionId: string) => {
    try {
      await updateDoc(doc(db, "sessions", sessionId), { status: "done" });
      await updateStreak();
    } catch (error) {
      console.error("Error marking done:", error);
    }
  };

  const handleSkip = async (sessionId: string) => {
    try {
      await updateDoc(doc(db, "sessions", sessionId), { status: "skipped" });
    } catch (error) {
      console.error("Error skipping:", error);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning,";
    if (hour < 18) return "Good afternoon,";
    return "Good evening,";
  };

  const getExamMessage = (): string => {
    if (!examName || daysLeft === null) {
      return "No exam set. Go to profile to create a plan.";
    }
    if (daysLeft < 0) {
      return "Your exam date has passed. Update your plan in profile.";
    }
    if (daysLeft === 0) {
      return "🎓 Your exam is today! Good luck!";
    }
    if (daysLeft <= 7) {
      return `⏰ Only ${daysLeft} day${daysLeft > 1 ? "s" : ""} left! Keep pushing.`;
    }
    if (daysLeft <= 30) {
      return `📅 ${daysLeft} days until your exam. Stay consistent.`;
    }
    return `🗓️ Your exam is in ${daysLeft} days. You're on track.`;
  };

  const completedCount = sessions.filter((s) => s.status === "done").length;
  const totalCount = sessions.length;
  const progressPercentage = totalCount
    ? (completedCount / totalCount) * 100
    : 0;

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8F9FA] justify-center items-center">
        <ActivityIndicator size="large" color="#6C5CE7" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F8F9FA]">
      {/* Purple header with rounded bottom */}
      <View className="bg-[#6C5CE7] rounded-b-3xl pt-4 pb-6 px-4">
        <Text className="text-white text-xl font-semibold">
          {getGreeting()} {userName} 👋
        </Text>
        <View className="flex-row justify-between mt-1">
          <Text className="text-white text-sm opacity-90">
            {totalCount} {totalCount === 1 ? "session" : "sessions"} today
          </Text>
          <Text className="text-white text-sm opacity-90">
            🔥 {streak} day streak
          </Text>
        </View>
        {/* Exam countdown message */}
        <Text className="text-white text-sm opacity-80 mt-2 italic">
          {getExamMessage()}
        </Text>
      </View>

      {/* Scrollable content */}
      <ScrollView
        className="flex-1 px-4 pt-4"
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-[#636E72] text-xs font-bold tracking-widest mb-3">
          TODAY'S PLAN
        </Text>

        {sessions.map((session) => {
          const isDone = session.status === "done";
          const isSkipped = session.status === "skipped";

          return (
            <View
              key={session.id}
              className={`bg-white rounded-xl p-4 mb-3 border-l-4 ${
                isDone ? "opacity-50" : ""
              }`}
              style={{ borderLeftColor: session.subjectColor }}
            >
              <Text
                style={{ color: session.subjectColor }}
                className="text-xs font-bold tracking-wider mb-1"
              >
                {session.subjectName.toUpperCase()}
              </Text>
              <Text
                className={`text-[#2D3436] text-lg font-bold ${
                  isDone ? "line-through" : ""
                }`}
              >
                {session.topicName}
              </Text>
              <View className="flex-row items-center mt-1">
                <Text className="text-[#636E72] text-sm mr-3">
                  {session.durationMinutes} min
                </Text>
                <Text className="text-[#636E72] text-sm">
                  {session.type === "new" ? "📖 New Learning" : "🔄 Review"}
                </Text>
              </View>
              <View className="flex-row items-center justify-between mt-3">
                {isDone ? (
                  <Text className="text-[#00B894] text-sm font-semibold">
                    ✅ Completed
                  </Text>
                ) : isSkipped ? (
                  <Text className="text-[#B2BEC3] text-sm font-semibold">
                    ⏭ Skipped
                  </Text>
                ) : (
                  <View className="flex-row items-center">
                    <TouchableOpacity
                      onPress={() => handleDone(session.id!)}
                      className="bg-[#6C5CE7] rounded-lg px-4 py-2 mr-4"
                    >
                      <Text className="text-white text-sm font-semibold">
                        ✅ Done
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleSkip(session.id!)}>
                      <Text className="text-[#636E72] text-sm">Skip</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          );
        })}

        {sessions.length === 0 && (
          <View className="items-center justify-center py-8">
            <Text className="text-5xl mb-4">😴</Text>
            <Text className="text-[#2D3436] text-lg font-bold">Rest Day</Text>
            <Text className="text-[#636E72] text-base text-center mt-2 max-w-[250px]">
              You've earned it. Come back tomorrow!
            </Text>
          </View>
        )}
        <View className="h-20" />
      </ScrollView>

      {/* Bottom progress bar */}
      <View className="bg-white border-t border-[#E9ECEF] px-4 py-3">
        <Text className="text-[#2D3436] text-sm mb-2">
          {completedCount} of {totalCount} completed
        </Text>
        <View className="h-2 bg-[#E9ECEF] rounded-full overflow-hidden">
          <View
            className="h-full bg-[#6C5CE7] rounded-full"
            style={{ width: `${progressPercentage}%` }}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
