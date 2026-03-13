import { useRouter } from "expo-router";
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
  getDocs, // added for streak recalculation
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
import { Session } from "../../src/types";
import { getTodayISO } from "../../src/utils/dateHelpers";
import { calculateStreak } from "../../src/utils/streakCalculator"; // added

export default function TodayScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [streak, setStreak] = useState(0);
  const [userName, setUserName] = useState("");

  // Helper to recalculate streak from all done sessions and update user doc
  const updateStreak = async () => {
    if (!user) return;
    try {
      // Get all sessions marked "done"
      const q = query(
        collection(db, "sessions"),
        where("userId", "==", user.uid),
        where("status", "==", "done")
      );
      const snapshot = await getDocs(q);
      const doneSessions = snapshot.docs.map((doc) => doc.data() as Session);
      const newStreak = calculateStreak(doneSessions);

      // Update user's streak in Firestore
      await updateDoc(doc(db, "users", user.uid), {
        currentStreak: newStreak,
      });
      // The listener on the user doc will automatically update the UI
    } catch (error) {
      console.error("Error updating streak:", error);
    }
  };

  // Fetch today's sessions and user profile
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
      // Sort by orderIndex
      sessionsData.sort((a, b) => a.orderIndex - b.orderIndex);
      setSessions(sessionsData);
      setLoading(false);
    });

    // 2. Fetch user profile for streak and name
    const userDocRef = doc(db, "users", user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (docSnapshot) => {
      if (docSnapshot.exists()) {
        const data = docSnapshot.data();
        setStreak(data.currentStreak || 0);
        setUserName(data.name?.split(" ")[0] || "there");
      }
    });

    return () => {
      unsubscribeSessions();
      unsubscribeUser();
    };
  }, [user]);

  const handleDone = async (sessionId: string) => {
    try {
      await updateDoc(doc(db, "sessions", sessionId), { status: "done" });
      await updateStreak(); // Recalculate streak after marking done
    } catch (error) {
      console.error("Error marking done:", error);
    }
  };

  const handleSkip = async (sessionId: string) => {
    try {
      await updateDoc(doc(db, "sessions", sessionId), { status: "skipped" });
      // Streak is not affected by skipping, so no update needed
    } catch (error) {
      console.error("Error skipping:", error);
    }
  };

  // Derive greeting based on time
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning,";
    if (hour < 18) return "Good afternoon,";
    return "Good evening,";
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
      </View>

      {/* Scrollable content */}
      <ScrollView
        className="flex-1 px-4 pt-4"
        showsVerticalScrollIndicator={false}
      >
        {/* Section label */}
        <Text className="text-[#636E72] text-xs font-bold tracking-widest mb-3">
          TODAY'S PLAN
        </Text>

        {/* Session cards */}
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
              {/* Subject (uppercase) */}
              <Text
                style={{ color: session.subjectColor }}
                className="text-xs font-bold tracking-wider mb-1"
              >
                {session.subjectName.toUpperCase()}
              </Text>

              {/* Topic */}
              <Text
                className={`text-[#2D3436] text-lg font-bold ${
                  isDone ? "line-through" : ""
                }`}
              >
                {session.topicName}
              </Text>

              {/* Duration and type */}
              <View className="flex-row items-center mt-1">
                <Text className="text-[#636E72] text-sm mr-3">
                  {session.durationMinutes} min
                </Text>
                <Text className="text-[#636E72] text-sm">
                  {session.type === "new" ? "📖 New Learning" : "🔄 Review"}
                </Text>
              </View>

              {/* Action row */}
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

        {/* Empty state */}
        {sessions.length === 0 && (
          <View className="items-center justify-center py-8">
            <Text className="text-5xl mb-4">😴</Text>
            <Text className="text-[#2D3436] text-lg font-bold">Rest Day</Text>
            <Text className="text-[#636E72] text-base text-center mt-2 max-w-[250px]">
              You've earned it. Come back tomorrow!
            </Text>
          </View>
        )}

        {/* Extra bottom padding for scroll */}
        <View className="h-20" />
      </ScrollView>

      {/* Bottom progress bar (fixed above tab bar) */}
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