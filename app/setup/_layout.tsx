import { Stack, Redirect } from "expo-router";
import { View, ActivityIndicator } from "react-native";
import { useAuthStore } from "../../src/stores/authStore";

export default function SetupLayout() {
  const { user, loading } = useAuthStore();

  // Show a loader while checking authentication status
  if (loading) {
    return (
      <View className="flex-1 bg-[#F8F9FA] justify-center items-center">
        <ActivityIndicator size="large" color="#6C5CE7" />
      </View>
    );
  }

  // If not logged in, redirect to the landing screen
  if (!user) {
    return <Redirect href="/landing" />;
  }

  // User is authenticated – render the setup stack
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hide the default header; each screen has its own progress bar and title
        contentStyle: { backgroundColor: "#F8F9FA" }, // Light gray background as per design
      }}
    />
  );
}
