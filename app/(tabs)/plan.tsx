import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../../src/config/firebase";
import { useAuthStore } from "../../src/stores/authStore";
import { Session } from "../../src/types";

type GroupedSessions = {
  date: string;
  sessions: Session[];
};

export default function PlanScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [groupedSessions, setGroupedSessions] = useState<GroupedSessions[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalDays, setTotalDays] = useState(0);

  useEffect(() => {
    if (!user) {
      router.replace("/landing");
      return;
    }

    // Fetch all sessions for the user, ordered by date
    const sessionsQuery = query(
      collection(db, "sessions"),
      where("userId", "==", user.uid),
    );

    const unsubscribe = onSnapshot(sessionsQuery, (snapshot) => {
      const sessionsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Session[];

      // Group by date
      const groups: { [date: string]: Session[] } = {};
      sessionsData.forEach((session) => {
        if (!groups[session.date]) {
          groups[session.date] = [];
        }
        groups[session.date].push(session);
      });

      // Convert to array and sort by date (ascending)
      const groupedArray = Object.keys(groups)
        .map((date) => ({
          date,
          sessions: groups[date].sort((a, b) => a.orderIndex - b.orderIndex),
        }))
        .sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        );

      setGroupedSessions(groupedArray);
      setTotalDays(groupedArray.length);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  // Helper to determine if a date is today
  const isToday = (dateStr: string) => {
    const today = new Date();
    const date = new Date(dateStr);
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  // Helper to determine if a date is in the past
  const isPast = (dateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const date = new Date(dateStr);
    date.setHours(0, 0, 0, 0);
    return date < today;
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8F9FA] justify-center items-center">
        <ActivityIndicator size="large" color="#6C5CE7" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#F8F9FA]">
      {/* Header */}
      <View className="px-4 pt-4 pb-2">
        <Text className="text-[#2D3436] text-2xl font-bold">📅 Your Plan</Text>
        <Text className="text-[#636E72] text-sm mt-1">
          {totalDays} {totalDays === 1 ? "study day" : "study days"} scheduled
        </Text>
      </View>

      {/* Scrollable list of day cards */}
      <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
        {groupedSessions.map((group) => {
          const today = isToday(group.date);
          const past = isPast(group.date);

          return (
            <View
              key={group.date}
              className={`bg-white rounded-xl p-4 mb-3 ${
                today ? "border-l-4 border-[#6C5CE7]" : ""
              } ${past ? "opacity-60" : ""}`}
            >
              {/* Date row */}
              <View className="flex-row items-center mb-3">
                <Text className="text-[#2D3436] font-bold text-base">
                  {new Date(group.date).toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </Text>
                {today && (
                  <View className="bg-[#6C5CE7] rounded px-2 py-1 ml-3">
                    <Text className="text-white text-xs font-bold">TODAY</Text>
                  </View>
                )}
              </View>

              {/* Sessions */}
              {group.sessions.map((session) => (
                <View key={session.id} className="flex-row items-center py-2">
                  {/* Colored dot */}
                  <View
                    className="w-3 h-3 rounded-full mr-3"
                    style={{ backgroundColor: session.subjectColor }}
                  />
                  {/* Subject and topic */}
                  <Text className="text-[#2D3436] text-base flex-1">
                    <Text className="font-bold">{session.subjectName}</Text>
                    <Text> • {session.topicName}</Text>
                  </Text>
                  {/* Duration */}
                  <Text className="text-[#636E72] text-sm">
                    {session.durationMinutes} min
                  </Text>
                </View>
              ))}
            </View>
          );
        })}

        {/* Empty state */}
        {groupedSessions.length === 0 && (
          <View className="items-center justify-center py-8">
            <Text className="text-5xl mb-4">📅</Text>
            <Text className="text-[#2D3436] text-lg font-bold">
              No study plan yet
            </Text>
            <Text className="text-[#636E72] text-base text-center mt-2 max-w-[250px]">
              Complete the setup to generate your personalized study plan.
            </Text>
          </View>
        )}

        {/* Extra bottom padding for scroll */}
        <View className="h-4" />
      </ScrollView>
    </SafeAreaView>
  );
}
