import DateTimePicker from "@react-native-community/datetimepicker";
import { useRouter } from "expo-router";
import { collection, getDocs, query, where } from "firebase/firestore";
import { ArrowLeft, Plus } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "../../src/config/firebase";
import { useAuthStore } from "../../src/stores/authStore";
import { PreferredTime, useExamStore } from "../../src/stores/examStore";

export default function ExamSetupScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    examName,
    examDate,
    dailyHours,
    preferredTime,
    setExamName,
    setExamDate,
    setDailyHours,
    setPreferredTime,
  } = useExamStore();

  const [selectedExam, setSelectedExam] = useState<string | null>(null);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customExamName, setCustomExamName] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    examDate ? new Date(examDate) : undefined,
  );
  const [dailyHoursInput, setDailyHoursInput] = useState(dailyHours.toString());
  const [selectedTime, setSelectedTime] =
    useState<PreferredTime>(preferredTime);
  const [checkingPlan, setCheckingPlan] = useState(false);

  const presetExams = ["WASSCE", "JAMB UTME", "BECE", "GCE A-Level"];

  // Load existing exam name from store
  useEffect(() => {
    if (examName) {
      if (presetExams.includes(examName)) {
        setSelectedExam(examName);
        setShowCustomInput(false);
        setCustomExamName("");
      } else {
        setSelectedExam(null);
        setShowCustomInput(true);
        setCustomExamName(examName);
      }
    }
  }, [examName]);

  // Check for existing plan and warn user
  useEffect(() => {
    const checkExistingPlan = async () => {
      if (!user) return;
      setCheckingPlan(true);
      try {
        const q = query(
          collection(db, "exams"),
          where("userId", "==", user.uid),
        );
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          Alert.alert(
            "Replace Existing Plan?",
            "You already have a study plan. Creating a new one will permanently delete your current plan and all its sessions. Continue?",
            [
              { text: "Cancel", style: "cancel", onPress: () => router.back() },
              { text: "Continue", style: "destructive" },
            ],
          );
        }
      } catch (error) {
        console.error("Error checking existing plan:", error);
      } finally {
        setCheckingPlan(false);
      }
    };
    checkExistingPlan();
  }, [user]);

  const handleSelectPreset = (exam: string) => {
    setSelectedExam(exam);
    setShowCustomInput(false);
    setCustomExamName("");
  };

  const handleCustomPress = () => {
    setSelectedExam(null);
    setShowCustomInput(true);
  };

  const handleDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
      setExamDate(date.toISOString().split("T")[0]);
    }
  };

  const handleHoursChange = (text: string) => {
    setDailyHoursInput(text);
    const hours = parseFloat(text);
    if (!isNaN(hours) && hours > 0 && hours <= 12) {
      setDailyHours(hours);
    }
  };

  const handleTimeSelect = (time: PreferredTime) => {
    setSelectedTime(time);
    setPreferredTime(time);
  };

  const isContinueEnabled =
    (selectedExam !== null || customExamName.trim() !== "") &&
    selectedDate !== undefined &&
    dailyHoursInput !== "" &&
    !isNaN(parseFloat(dailyHoursInput)) &&
    parseFloat(dailyHoursInput) > 0 &&
    parseFloat(dailyHoursInput) <= 12 &&
    selectedTime !== "" &&
    !checkingPlan;

  const handleContinue = () => {
    if (isContinueEnabled) {
      const finalExamName = selectedExam || customExamName.trim();
      setExamName(finalExamName);
      router.push("/setup/topics");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8F9FA]">
      {/* Header with back button */}
      <View className="flex-row items-center px-4 pt-2">
        <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
          <ArrowLeft size={24} color="#2D3436" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-[#2D3436] text-2xl font-bold mr-6">
          Plan Your Exam
        </Text>
      </View>

      {/* Progress indicator */}
      <View className="flex-row justify-center items-center px-4 pt-4 pb-2">
        <View className="w-8 h-8 rounded-full bg-[#6C5CE7] items-center justify-center mx-1">
          <Text className="text-white text-xs font-bold">1</Text>
        </View>
        <View className="w-8 h-8 rounded-full bg-[#E9ECEF] items-center justify-center mx-1">
          <Text className="text-[#B2BEC3] text-xs font-bold">2</Text>
        </View>
        <View className="w-8 h-8 rounded-full bg-[#E9ECEF] items-center justify-center mx-1">
          <Text className="text-[#B2BEC3] text-xs font-bold">3</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1 px-4 mt-4"
        showsVerticalScrollIndicator={false}
      >
        {/* Exam Name Selection */}
        <Text className="text-[#2D3436] text-base font-semibold mb-2">
          What are you studying for?
        </Text>
        {presetExams.map((exam) => (
          <TouchableOpacity
            key={exam}
            onPress={() => handleSelectPreset(exam)}
            className={`bg-white border rounded-xl p-4 mb-3 ${
              selectedExam === exam
                ? "border-[#6C5CE7] bg-[#F0EDFF]"
                : "border-[#E9ECEF]"
            }`}
          >
            <Text
              className={`text-base ${
                selectedExam === exam
                  ? "text-[#6C5CE7] font-semibold"
                  : "text-[#2D3436]"
              }`}
            >
              {exam}
            </Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          onPress={handleCustomPress}
          className="flex-row items-center bg-white border border-[#E9ECEF] rounded-xl p-4 mb-3"
        >
          <Plus size={20} color="#6C5CE7" />
          <Text className="text-[#6C5CE7] text-base font-semibold ml-2">
            Custom Exam
          </Text>
        </TouchableOpacity>

        {showCustomInput && (
          <View className="mb-4">
            <TextInput
              className="bg-white border border-[#6C5CE7] rounded-xl px-4 py-4 text-base text-[#2D3436]"
              placeholder="Enter exam name"
              placeholderTextColor="#B2BEC3"
              value={customExamName}
              onChangeText={setCustomExamName}
              autoFocus
            />
          </View>
        )}

        {/* Exam Date */}
        <Text className="text-[#2D3436] text-base font-semibold mt-4 mb-2">
          Exam date
        </Text>
        <TouchableOpacity
          onPress={() => setShowDatePicker(true)}
          className="bg-white border border-[#E9ECEF] rounded-xl px-4 py-4 mb-4"
        >
          <Text className="text-base text-[#2D3436]">
            {selectedDate ? selectedDate.toDateString() : "Select date"}
          </Text>
        </TouchableOpacity>
        {showDatePicker && (
          <DateTimePicker
            value={selectedDate || new Date()}
            mode="date"
            minimumDate={new Date()}
            onChange={handleDateChange}
          />
        )}

        {/* Daily Study Hours */}
        <Text className="text-[#2D3436] text-base font-semibold mb-2">
          How many hours can you study per day?
        </Text>
        <TextInput
          className="bg-white border border-[#E9ECEF] rounded-xl px-4 py-4 text-base text-[#2D3436] mb-4"
          placeholder="e.g., 2"
          placeholderTextColor="#B2BEC3"
          keyboardType="numeric"
          value={dailyHoursInput}
          onChangeText={handleHoursChange}
        />
        {dailyHoursInput !== "" &&
          (isNaN(parseFloat(dailyHoursInput)) ||
            parseFloat(dailyHoursInput) <= 0 ||
            parseFloat(dailyHoursInput) > 12) && (
            <Text className="text-[#FF6B6B] text-sm mb-2">
              Please enter a number between 1 and 12
            </Text>
          )}

        {/* Preferred Study Time */}
        <Text className="text-[#2D3436] text-base font-semibold mb-2">
          When do you study best?
        </Text>
        <View className="flex-row justify-between mb-4">
          {["morning", "afternoon", "evening"].map((time) => (
            <TouchableOpacity
              key={time}
              onPress={() => handleTimeSelect(time as PreferredTime)}
              className={`flex-1 py-3 mx-1 rounded-xl items-center ${
                selectedTime === time
                  ? "bg-[#6C5CE7]"
                  : "bg-white border border-[#E9ECEF]"
              }`}
            >
              <Text
                className={`text-base ${
                  selectedTime === time ? "text-white" : "text-[#2D3436]"
                }`}
              >
                {time.charAt(0).toUpperCase() + time.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View className="h-24" />
      </ScrollView>

      <View className="px-4 pb-4">
        <TouchableOpacity
          onPress={handleContinue}
          disabled={!isContinueEnabled}
          className={`bg-[#6C5CE7] rounded-xl py-4 items-center ${
            !isContinueEnabled ? "opacity-70" : ""
          }`}
        >
          <Text className="text-white font-semibold text-base">Continue →</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
