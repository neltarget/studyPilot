import { useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import {
  collection,
  doc,
  DocumentSnapshot,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../../src/config/firebase";
import { useAuthStore } from "../../src/stores/authStore";
import { Exam, Session } from "../../src/types";
import { getTodayISO } from "../../src/utils/dateHelpers";
import { deletePlan, regeneratePlan } from "../../src/utils/planManagement";
import { calculateStreak } from "../../src/utils/streakCalculator";

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState("");
  const [userInitial, setUserInitial] = useState("");
  const [currentStreak, setCurrentStreak] = useState(0);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [totalSessions, setTotalSessions] = useState(0);
  const [examName, setExamName] = useState("");
  const [examId, setExamId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.replace("/landing");
      return;
    }

    let completedListeners = 0;
    const totalListeners = 3;
    const checkAllLoaded = () => {
      completedListeners++;
      if (completedListeners === totalListeners) {
        setLoading(false);
      }
    };

    // 1. Listen to user profile
    const userDocRef = doc(db, "users", user.uid);
    const unsubscribeUser = onSnapshot(
      userDocRef,
      (docSnapshot: DocumentSnapshot) => {
        if (docSnapshot.exists()) {
          const data = docSnapshot.data();
          setUserName(data.name || "");
          setUserInitial(data.name ? data.name.charAt(0).toUpperCase() : "?");
          setCurrentStreak(data.currentStreak || 0);
        }
        checkAllLoaded();
      },
      (error) => {
        console.error("User profile error:", error);
        checkAllLoaded();
      },
    );

    // 2. Listen to all sessions to calculate stats
    const sessionsQuery = query(
      collection(db, "sessions"),
      where("userId", "==", user.uid),
    );
    const unsubscribeSessions = onSnapshot(
      sessionsQuery,
      (snapshot) => {
        const sessions = snapshot.docs.map((doc) => doc.data() as Session);
        const total = sessions.length;
        const completedSessions = sessions.filter((s) => s.status === "done");
        const completed = completedSessions.length;

        // Calculate streak based on completed sessions up through today
        const todayISO = getTodayISO();
        const streak = calculateStreak(
          completedSessions.filter((s) => s.date <= todayISO),
        );

        setTotalSessions(total);
        setCompletedSessions(completed);
        setCurrentStreak(streak);
        checkAllLoaded();
      },
      (error) => {
        console.error("Sessions listener error:", error);
        checkAllLoaded();
      },
    );

    // 3. Fetch the most recent exam
    const examsQuery = query(
      collection(db, "exams"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
      limit(1),
    );
    const unsubscribeExams = onSnapshot(
      examsQuery,
      (snapshot) => {
        if (!snapshot.empty) {
          const examDoc = snapshot.docs[0];
          const exam = examDoc.data() as Exam;
          setExamName(exam.name || "");
          setExamId(examDoc.id);
        } else {
          setExamName("No exam set");
          setExamId(null);
        }
        checkAllLoaded();
      },
      (error) => {
        console.error("Exams listener error:", error);
        checkAllLoaded();
      },
    );

    return () => {
      unsubscribeUser();
      unsubscribeSessions();
      unsubscribeExams();
    };
  }, [user]);

  const handleRegenerate = async () => {
    if (!examId) {
      Alert.alert("No Plan", "You don't have a study plan yet.");
      return;
    }
    Alert.alert(
      "Regenerate Plan",
      "This will replace all your future study sessions. Your past sessions will be kept. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Regenerate",
          style: "destructive",
          onPress: async () => {
            try {
              await regeneratePlan(examId, user!.uid);
              Alert.alert("Success", "Your plan has been regenerated.");
            } catch (error) {
              Alert.alert("Error", "Failed to regenerate plan.");
            }
          },
        },
      ],
    );
  };

  const handleDelete = async () => {
    if (!examId) {
      Alert.alert("No Plan", "You don't have a study plan yet.");
      return;
    }
    Alert.alert(
      "Delete Plan",
      "Are you sure? This will permanently delete your entire study plan and all sessions. This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deletePlan(examId, user!.uid);
              router.replace("/setup/exam");
            } catch (error) {
              Alert.alert("Error", "Failed to delete plan.");
            }
          },
        },
      ],
    );
  };

  const handleCreatePlan = () => {
    router.push("/setup/exam");
  };

  const handleLogout = async () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            try {
              await signOut(auth);
              router.replace("/landing");
            } catch (error) {
              Alert.alert("Error", "Failed to log out. Please try again.");
            }
          },
        },
      ],
      { cancelable: true },
    );
  };

  const progressPercentage =
    totalSessions > 0
      ? Math.round((completedSessions / totalSessions) * 100)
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
      {/* Purple header */}
      <View className="bg-[#6C5CE7] rounded-b-3xl items-center pt-4 pb-8 px-4">
        <View className="w-16 h-16 rounded-full bg-[#F0EDFF] items-center justify-center">
          <Text className="text-[#6C5CE7] text-2xl font-bold">
            {userInitial}
          </Text>
        </View>
        <Text className="text-white text-xl font-semibold mt-2">
          {userName}
        </Text>
        <Text className="text-white text-sm opacity-90 mt-1">{examName}</Text>
      </View>

      {/* Stats row */}
      <View className="flex-row justify-between px-4 -mt-6">
        <View className="bg-white rounded-xl p-3 flex-1 mx-1 items-center">
          <Text className="text-[#FDCB6E] text-2xl mb-1">🔥</Text>
          <Text className="text-[#2D3436] text-lg font-bold">
            {currentStreak}
          </Text>
          <Text className="text-[#636E72] text-xs">Streak</Text>
        </View>
        <View className="bg-white rounded-xl p-3 flex-1 mx-1 items-center">
          <Text className="text-[#00B894] text-2xl mb-1">📚</Text>
          <Text className="text-[#2D3436] text-lg font-bold">
            {completedSessions}
          </Text>
          <Text className="text-[#636E72] text-xs">Sessions</Text>
        </View>
        <View className="bg-white rounded-xl p-3 flex-1 mx-1 items-center">
          <Text className="text-[#6C5CE7] text-2xl mb-1">📈</Text>
          <Text className="text-[#2D3436] text-lg font-bold">
            {progressPercentage}%
          </Text>
          <Text className="text-[#636E72] text-xs">Progress</Text>
        </View>
      </View>

      {/* Overall progress */}
      <View className="mt-6 px-4">
        <Text className="text-[#636E72] text-sm mb-2">
          {completedSessions} of {totalSessions} sessions completed
        </Text>
        <View className="h-2 bg-[#E9ECEF] rounded-full overflow-hidden">
          <View
            className="h-full bg-[#6C5CE7] rounded-full"
            style={{ width: `${progressPercentage}%` }}
          />
        </View>
      </View>

      {/* Plan Management Section */}
      <View className="mt-6 px-4">
        <Text className="text-[#2D3436] font-bold text-lg mb-3">Your Plan</Text>
        <View className="bg-white rounded-xl p-4 border border-[#E9ECEF]">
          {examId ? (
            <>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/setup/edit-exam",
                    params: { examId },
                  })
                }
                className="py-3 border-b border-[#E9ECEF] flex-row items-center"
              >
                <Text className="text-[#6C5CE7] text-base ml-2">
                  ✏️ Edit Plan
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleRegenerate}
                className="py-3 border-b border-[#E9ECEF] flex-row items-center"
              >
                <Text className="text-[#6C5CE7] text-base ml-2">
                  🔄 Regenerate Plan
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDelete}
                className="py-3 flex-row items-center"
              >
                <Text className="text-[#FF6B6B] text-base ml-2">
                  🗑️ Delete Plan
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              onPress={handleCreatePlan}
              className="py-3 flex-row items-center"
            >
              <Text className="text-[#6C5CE7] text-base ml-2">
                ✨ Create New Plan
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Log Out button */}
      <View className="mt-8 px-4">
        <TouchableOpacity
          onPress={handleLogout}
          className="border border-[#FF6B6B] rounded-xl py-4 items-center"
        >
          <Text className="text-[#FF6B6B] font-semibold text-base">
            Log Out
          </Text>
        </TouchableOpacity>
      </View>

      <View className="flex-1" />
    </SafeAreaView>
  );
}
