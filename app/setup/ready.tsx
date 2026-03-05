import { useLocalSearchParams, useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PlanReadyScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    daysPlanned?: string;
    totalSessions?: string;
    topicsCovered?: string;
    reviewSessions?: string;
  }>();

  // Parse params (they come as strings) or use fallback static values
  const daysPlanned = params.daysPlanned ? parseInt(params.daysPlanned) : 52;
  const totalSessions = params.totalSessions
    ? parseInt(params.totalSessions)
    : 156;
  const topicsCovered = params.topicsCovered
    ? parseInt(params.topicsCovered)
    : 24;
  const reviewSessions = params.reviewSessions
    ? parseInt(params.reviewSessions)
    : 12;

  const handleSeeToday = () => {
    // Navigate to the Today tab (main app)
    router.replace("/(tabs)/today");
  };

  return (
    <SafeAreaView className="flex-1 bg-[#6C5CE7]">
      {/* Main content container - centers everything vertically */}
      <View className="flex-1 justify-center items-center px-4">
        {/* Large checkmark icon */}
        <Check size={48} color="white" />

        {/* Title */}
        <Text className="text-white font-bold text-2xl mt-4">
          Your plan is ready!
        </Text>

        {/* Stats card */}
        <View
          className="bg-white rounded-xl p-5 w-full mt-8"
          style={{ marginHorizontal: 24 }}
        >
          <View className="flex-row justify-between py-2">
            <Text className="text-[#2D3436] text-base">Days planned</Text>
            <Text className="text-[#2D3436] text-base font-semibold">
              {daysPlanned}
            </Text>
          </View>
          <View className="flex-row justify-between py-2 border-t border-[#E9ECEF]">
            <Text className="text-[#2D3436] text-base">Study sessions</Text>
            <Text className="text-[#2D3436] text-base font-semibold">
              {totalSessions}
            </Text>
          </View>
          <View className="flex-row justify-between py-2 border-t border-[#E9ECEF]">
            <Text className="text-[#2D3436] text-base">Topics covered</Text>
            <Text className="text-[#2D3436] text-base font-semibold">
              {topicsCovered}
            </Text>
          </View>
          <View className="flex-row justify-between py-2 border-t border-[#E9ECEF]">
            <Text className="text-[#2D3436] text-base">Review sessions</Text>
            <Text className="text-[#2D3436] text-base font-semibold">
              {reviewSessions}
            </Text>
          </View>
        </View>
      </View>

      {/* Bottom button with safe area padding */}
      <View className="px-4 pb-4">
        <TouchableOpacity
          onPress={handleSeeToday}
          className="bg-white rounded-xl py-4 items-center"
        >
          <Text className="text-[#6C5CE7] font-semibold text-base">
            See Today's Plan →
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
