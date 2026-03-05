import { View, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

export default function LandingScreen() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-[#F8F9FA]">
      {/* Purple top area with rounded bottom corners */}
      <SafeAreaView edges={["top"]} className="bg-[#6C5CE7] rounded-b-3xl">
        <View className="items-center py-10">
          {" "}
         
          <Text className="text-5xl">📚</Text>
          {/* App name */}
          <Text className="text-white font-bold text-[32px] mt-2">
            StudyPilot
          </Text>
          {/* Tagline */}
          <Text className="text-white text-base mt-1">
            You study. We think.
          </Text>
        </View>
      </SafeAreaView>

      {/* Main content – centered vertically */}
      <View className="flex-1 justify-center px-6">
        {/* Headline */}
        <Text className="text-[#2D3436] font-bold text-2xl text-center">
          Plan your studies in seconds
        </Text>
        {/* Description */}
        <Text className="text-[#636E72] text-base text-center mt-2 max-w-[300px] self-center">
          Tell us your exams and we'll build a daily study plan. No more
          deciding what to study.
        </Text>

        {/* Buttons */}
        <View className="mt-10 gap-4">
          {/* Log In button – primary */}
          <TouchableOpacity
            onPress={() => router.push("/login")}
            className="bg-[#6C5CE7] rounded-xl py-4 items-center"
          >
            <Text className="text-white font-semibold text-base">Log In</Text>
          </TouchableOpacity>

          {/* Sign Up button – secondary */}
          <TouchableOpacity
            onPress={() => router.push("/register")}
            className="bg-white border border-[#6C5CE7] rounded-xl py-4 items-center"
          >
            <Text className="text-[#6C5CE7] font-semibold text-base">
              Sign Up
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Footer with safe area bottom padding */}
      <SafeAreaView edges={["bottom"]} className="pb-4">
        <Text className="text-[#B2BEC3] text-xs text-center">
          By continuing, you agree to our Terms and Privacy Policy.
        </Text>
      </SafeAreaView>
    </View>
  );
}
