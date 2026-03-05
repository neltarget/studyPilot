import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../src/config/firebase";

export default function RegisterScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [fullNameError, setFullNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [generalError, setGeneralError] = useState("");
  const [loading, setLoading] = useState(false);

  const validateAndRegister = async () => {
    // Reset errors
    setFullNameError("");
    setEmailError("");
    setPasswordError("");
    setConfirmPasswordError("");
    setGeneralError("");

    // Validate fields
    let isValid = true;
    if (!fullName.trim()) {
      setFullNameError("This field is required");
      isValid = false;
    }
    if (!email.trim()) {
      setEmailError("This field is required");
      isValid = false;
    }
    if (!password.trim()) {
      setPasswordError("This field is required");
      isValid = false;
    } else if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      isValid = false;
    }
    if (!confirmPassword.trim()) {
      setConfirmPasswordError("This field is required");
      isValid = false;
    } else if (password !== confirmPassword) {
      setConfirmPasswordError("Passwords must match");
      isValid = false;
    }
    if (!isValid) return;

    setLoading(true);
    try {
      // Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      const user = userCredential.user;

      // Create user profile document in Firestore
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        name: fullName.trim(),
        email: email.trim(),
        createdAt: serverTimestamp(),
        currentStreak: 0,
        longestStreak: 0,
        totalStudyMinutes: 0,
        lastStudyDate: null,
      });

      // Navigate to exam setup
      router.replace("/setup/exam");
    } catch (error: any) {
      console.error("Registration error:", error);
      // Handle specific Firebase errors
      if (error.code === "auth/email-already-in-use") {
        setGeneralError("Email is already registered");
      } else if (error.code === "auth/weak-password") {
        setGeneralError("Password is too weak (minimum 6 characters)");
      } else if (error.code === "auth/invalid-email") {
        setGeneralError("Invalid email address");
      } else {
        setGeneralError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8F9FA]">
      {/* Header with back arrow */}
      <View className="flex-row items-center px-4 pt-2">
        <TouchableOpacity
          onPress={() => router.back()}
          className="p-2 -ml-2"
          disabled={loading}
        >
          <ArrowLeft size={24} color="#2D3436" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-[#2D3436] text-2xl font-bold mr-6">
          Create Account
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

        {/* Full Name input */}
        <View className="mb-4">
          <TextInput
            className="bg-white border border-[#E9ECEF] rounded-xl px-4 py-4 text-base text-[#2D3436]"
            placeholder="Full Name"
            placeholderTextColor="#B2BEC3"
            autoCapitalize="words"
            value={fullName}
            onChangeText={setFullName}
            editable={!loading}
          />
          {fullNameError ? (
            <Text className="text-[#FF6B6B] text-sm mt-1 ml-1">
              {fullNameError}
            </Text>
          ) : null}
        </View>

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
        <View className="mb-4">
          <TextInput
            className="bg-white border border-[#E9ECEF] rounded-xl px-4 py-4 text-base text-[#2D3436]"
            placeholder="Password (min. 6 characters)"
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

        {/* Confirm Password input */}
        <View className="mb-6">
          <TextInput
            className="bg-white border border-[#E9ECEF] rounded-xl px-4 py-4 text-base text-[#2D3436]"
            placeholder="Confirm Password"
            placeholderTextColor="#B2BEC3"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            editable={!loading}
          />
          {confirmPasswordError ? (
            <Text className="text-[#FF6B6B] text-sm mt-1 ml-1">
              {confirmPasswordError}
            </Text>
          ) : null}
        </View>

        {/* Create Account button */}
        <TouchableOpacity
          onPress={validateAndRegister}
          disabled={loading}
          className={`bg-[#6C5CE7] rounded-xl py-4 items-center mb-4 ${
            loading ? "opacity-70" : ""
          }`}
        >
          <Text className="text-white font-semibold text-base">
            {loading ? "Creating account..." : "Create Account"}
          </Text>
        </TouchableOpacity>

        {/* Footer link */}
        <View className="flex-row justify-center">
          <Text className="text-[#636E72] text-sm">
            Already have an account?{" "}
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/login")}
            disabled={loading}
          >
            <Text className="text-[#6C5CE7] text-sm font-semibold">Log In</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
