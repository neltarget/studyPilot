import { useLocalSearchParams, useRouter } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { ArrowLeft, Plus } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { db } from "../../src/config/firebase";
import { Exam } from "../../src/types";

export default function EditExamScreen() {
  const router = useRouter();
  const { examId } = useLocalSearchParams<{ examId: string }>();
  const [loading, setLoading] = useState(true);
  const [selectedExam, setSelectedExam] = useState<string | null>(null);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customExamName, setCustomExamName] = useState("");

  const presetExams = ["WASSCE", "JAMB UTME", "BECE", "GCE A-Level"];

  useEffect(() => {
    const loadExam = async () => {
      if (!examId) return;
      try {
        const examRef = doc(db, "exams", examId);
        const examSnap = await getDoc(examRef);
        if (examSnap.exists()) {
          const examData = examSnap.data() as Exam;
          const examName = examData.name;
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
      } catch (error) {
        Alert.alert("Error", "Failed to load exam data.");
      } finally {
        setLoading(false);
      }
    };
    loadExam();
  }, [examId]);

  const handleSelectPreset = (exam: string) => {
    setSelectedExam(exam);
    setShowCustomInput(false);
    setCustomExamName("");
  };

  const handleCustomPress = () => {
    setSelectedExam(null);
    setShowCustomInput(true);
  };

  const isContinueEnabled =
    selectedExam !== null || customExamName.trim() !== "";

  const handleContinue = () => {
    if (isContinueEnabled) {
      const finalExamName = selectedExam || customExamName.trim();
      router.push({
        pathname: "/setup/edit-topics",
        params: { examId, examName: finalExamName },
      });
    }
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
      {/* Header with back button */}
      <View className="flex-row items-center px-4 pt-2">
        <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
          <ArrowLeft size={24} color="#2D3436" />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-[#2D3436] text-2xl font-bold mr-6">
          Edit Exam
        </Text>
      </View>

      {/* Progress indicator (optional, could be removed or kept) */}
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

      <Text className="text-[#2D3436] text-lg font-semibold px-4 mt-2">
        What are you studying for?
      </Text>

      <ScrollView
        className="flex-1 px-4 mt-4"
        showsVerticalScrollIndicator={false}
      >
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
