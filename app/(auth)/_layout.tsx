import { Stack } from "expo-router";

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Hide the default header; we use custom headers in each screen
        contentStyle: { backgroundColor: "#F8F9FA" }, // Light gray background as per design
      }}
    />
  );
}
