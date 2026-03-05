import { View, Text, TextInput, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../src/config/firebase";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState("");

  const handleLogin = async () => {
    // Reset errors
    setEmailError("");
    setPasswordError("");
    setGeneralError("");

    // Validate fields
    let isValid = true;
    if (!email.trim()) {
      setEmailError("Email required");
      isValid = false;
    }
    if (!password.trim()) {
      setPasswordError("Password required");
      isValid = false;
    }
    if (!isValid) return;

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // Success – navigate to splash screen; it will redirect based on auth state
      router.replace("/");
    } catch (error: any) {
      console.error("Login error:", error);
      setGeneralError("Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8F9FA]">
      {/* Header with back arrow */}
      <View className="flex-row items-center px-4 pt-2">
        <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
          <ArrowLeft size={24} color="#2D3436" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-[#2D3436] text-2xl font-bold mr-6">
          Welcome Back
        </Text>
      </View>

      {/* Form */}
      <View className="flex-1 px-4 justify-center" style={{ marginTop: -40 }}>
        {/* General error message */}
        {generalError ? (
          <Text className="text-[#FF6B6B] text-sm text-center mb-4">
            {generalError}
          </Text>
        ) : null}

        {/* Email input */}
        <View className="mb-4">
          <TextInput
            className="bg-white border border-[#E9ECEF] rounded-xl px-4 py-4 text-base text-[#2D3436]"
            placeholder="Email"
            placeholderTextColor="#B2BEC3"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
            editable={!loading}
          />
          {emailError ? (
            <Text className="text-[#FF6B6B] text-sm mt-1 ml-1">
              {emailError}
            </Text>
          ) : null}
        </View>

        {/* Password input */}
        <View className="mb-2">
          <TextInput
            className="bg-white border border-[#E9ECEF] rounded-xl px-4 py-4 text-base text-[#2D3436]"
            placeholder="Password"
            placeholderTextColor="#B2BEC3"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            editable={!loading}
          />
          {passwordError ? (
            <Text className="text-[#FF6B6B] text-sm mt-1 ml-1">
              {passwordError}
            </Text>
          ) : null}
        </View>

        {/* Forgot password link */}
        <TouchableOpacity className="self-end mb-6" disabled={loading}>
          <Text className="text-[#636E72] text-sm">Forgot password?</Text>
        </TouchableOpacity>

        {/* Log In button */}
        <TouchableOpacity
          onPress={handleLogin}
          disabled={loading}
          className={`bg-[#6C5CE7] rounded-xl py-4 items-center mb-4 ${
            loading ? "opacity-70" : ""
          }`}
        >
          <Text className="text-white font-semibold text-base">
            {loading ? "Logging in..." : "Log In"}
          </Text>
        </TouchableOpacity>

        {/* Footer link */}
        <View className="flex-row justify-center">
          <Text className="text-[#636E72] text-sm">
            Don't have an account?{" "}
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/register")}
            disabled={loading}
          >
            <Text className="text-[#6C5CE7] text-sm font-semibold">
              Sign Up
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
