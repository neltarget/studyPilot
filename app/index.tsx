import { useRouter } from "expo-router";
import { Book } from "lucide-react-native";
import { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useAuthStore } from "../src/stores/authStore";
import "../global.css";

export default function SplashScreen() {
  const router = useRouter();
  const { user, loading } = useAuthStore();

  useEffect(() => {
    // Once auth loading is complete, navigate based on user presence
    if (!loading) {
      if (user) {
        // User is logged in → go to main app (Today tab)
        router.replace("/(tabs)/today");
      } else {
        // No user → go to Landing screen
        router.replace("/landing");
      }
    }
  }, [loading, user]);

  return (
    <View className="flex-1 bg-[#6C5CE7] justify-center items-center">
      <View className="items-center gap-3">
        <Book size={48} color="white" />
        <Text className="text-white font-bold text-[32px]">StudyPilot</Text>
        <Text className="text-white text-base">You study. We think.</Text>
        <ActivityIndicator
          size="large"
          color="white"
          style={{ marginTop: 8 }}
        />
      </View>
    </View>
  );
}
