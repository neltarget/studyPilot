// app/_layout.tsx
import { Slot } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { auth } from "../src/config/firebase";
import { useAuthStore } from "../src/stores/authStore";

export default function RootLayout() {
  const { setUser, setLoading, loading } = useAuthStore();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    // Optional: show a loading indicator while checking auth
    return (
      <View className="flex-1 bg-[#6C5CE7] justify-center items-center">
        <ActivityIndicator size="large" color="white" />
      </View>
    );
  }

  return <Slot />;
}
