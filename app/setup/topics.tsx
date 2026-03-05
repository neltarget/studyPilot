import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Plus, X, Check } from "lucide-react-native";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../src/config/firebase";
import { useAuthStore } from "../../src/stores/authStore";
import {
  useExamStore,
  Subject as StoreSubject,
} from "../../src/stores/examStore";
import { generatePlan } from "../../src/utils/generatePlan";
import { savePlan } from "../../src/utils/savePlan";
import { auth } from "../../src/config/firebase";

const SUBJECT_COLORS = [
  "#FF6B6B",
  "#FFA502",
  "#00B894",
  "#0984E3",
  "#6C5CE7",
  "#E84393",
  "#FDCB6E",
  "#00CEC9",
];

type LocalTopic = {
  name: string;
  difficulty: "easy" | "medium" | "hard";
};

type LocalSubject = {
  id: string;
  name: string;
  color: string;
  topics: LocalTopic[];
};

const storeToLocalDifficulty = (
  diff: 1 | 2 | 3,
): "easy" | "medium" | "hard" => {
  switch (diff) {
    case 1:
      return "easy";
    case 2:
      return "medium";
    case 3:
      return "hard";
  }
};

const localToStoreDifficulty = (
  diff: "easy" | "medium" | "hard",
): 1 | 2 | 3 => {
  switch (diff) {
    case "easy":
      return 1;
    case "medium":
      return 2;
    case "hard":
      return 3;
  }
};

export default function TopicsSetupScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    examName,
    examDate,
    subjects: storeSubjects,
    dailyHours,
    preferredTime,
    addSubject,
    removeSubject,
    updateSubject,
  } = useExamStore();

  const [subjectName, setSubjectName] = useState("");
  const [topicInput, setTopicInput] = useState("");
  const [currentTopics, setCurrentTopics] = useState<LocalTopic[]>([]);
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    "easy" | "medium" | "hard"
  >("medium");
  const [localSubjects, setLocalSubjects] = useState<LocalSubject[]>([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const converted: LocalSubject[] = storeSubjects.map((s, index) => ({
      id: index.toString(),
      name: s.name,
      color: s.color || SUBJECT_COLORS[index % SUBJECT_COLORS.length],
      topics: s.topics.map((t) => ({
        name: t.name,
        difficulty: storeToLocalDifficulty(t.difficulty),
      })),
    }));
    setLocalSubjects(converted);
  }, [storeSubjects]);

  const handleAddTopic = () => {
    if (topicInput.trim()) {
      setCurrentTopics([
        ...currentTopics,
        { name: topicInput.trim(), difficulty: selectedDifficulty },
      ]);
      setTopicInput("");
    }
  };

  const handleRemoveCurrentTopic = (index: number) => {
    setCurrentTopics(currentTopics.filter((_, i) => i !== index));
  };

  const handleRemoveTopicFromSubject = (
    subjectIndex: number,
    topicIndex: number,
  ) => {
    const subject = localSubjects[subjectIndex];
    const updatedTopics = subject.topics.filter((_, i) => i !== topicIndex);
    if (updatedTopics.length === 0) {
      handleRemoveSubject(subjectIndex);
    } else {
      const updatedSubject = { ...subject, topics: updatedTopics };
      const newLocalSubjects = [...localSubjects];
      newLocalSubjects[subjectIndex] = updatedSubject;
      setLocalSubjects(newLocalSubjects);

      const storeSubject: StoreSubject = {
        name: updatedSubject.name,
        color: updatedSubject.color,
        topics: updatedSubject.topics.map((t) => ({
          name: t.name,
          difficulty: localToStoreDifficulty(t.difficulty),
        })),
      };
      updateSubject(subjectIndex, storeSubject);
    }
  };

  const handleRemoveSubject = (index: number) => {
    const newLocalSubjects = localSubjects.filter((_, i) => i !== index);
    setLocalSubjects(newLocalSubjects);
    removeSubject(index);
  };

  const handleSaveSubject = () => {
    if (!subjectName.trim()) {
      Alert.alert("Error", "Please enter a subject name");
      return;
    }
    if (currentTopics.length === 0) {
      Alert.alert("Error", "Please add at least one topic");
      return;
    }

    const newLocalSubject: LocalSubject = {
      id: Date.now().toString(),
      name: subjectName.trim(),
      color: SUBJECT_COLORS[localSubjects.length % SUBJECT_COLORS.length],
      topics: [...currentTopics],
    };

    const newLocalSubjects = [...localSubjects, newLocalSubject];
    setLocalSubjects(newLocalSubjects);

    const storeSubject: StoreSubject = {
      name: newLocalSubject.name,
      color: newLocalSubject.color,
      topics: newLocalSubject.topics.map((t) => ({
        name: t.name,
        difficulty: localToStoreDifficulty(t.difficulty),
      })),
    };
    addSubject(storeSubject);

    setSubjectName("");
    setCurrentTopics([]);
    setSelectedDifficulty("medium");
  };

  const handleBuildPlan = async () => {
    if (localSubjects.length === 0) {
      Alert.alert("Error", "Please add at least one subject");
      return;
    }

    if (!examName) {
      Alert.alert(
        "Error",
        "Exam name is missing. Please go back and select an exam.",
      );
      router.back();
      return;
    }

    if (!examDate) {
      Alert.alert(
        "Error",
        "Exam date is missing. Please go back and set a date.",
      );
      router.back();
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      Alert.alert("Error", "You must be logged in to create a plan.");
      router.replace("/landing");
      return;
    }

    setGenerating(true);
    try {
      // ✅ Fixed: generatePlan now expects 3 arguments
      const sessions = generatePlan(storeSubjects, examDate, dailyHours);

      await savePlan(
        currentUser.uid,
        {
          name: examName,
          examDate: examDate,
          subjects: storeSubjects,
        },
        sessions,
      );

      const userRef = doc(db, "users", currentUser.uid);
      await updateDoc(userRef, {
        dailyHours,
        preferredTime,
      });

      const daysPlanned = new Set(sessions.map((s) => s.date)).size;
      const totalSessions = sessions.length;
      const topicsCovered = new Set(
        sessions.map((s) => `${s.subjectName}-${s.topicName}`),
      ).size;
      const reviewSessions = sessions.filter((s) => s.type === "review").length;

      router.push({
        pathname: "/setup/ready",
        params: {
          daysPlanned: String(daysPlanned),
          totalSessions: String(totalSessions),
          topicsCovered: String(topicsCovered),
          reviewSessions: String(reviewSessions),
        },
      });
    } catch (error) {
      console.error("Plan generation error:", error);
      Alert.alert("Error", "Failed to generate plan. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const getDifficultyEmoji = (difficulty: "easy" | "medium" | "hard") => {
    switch (difficulty) {
      case "easy":
        return "😊";
      case "medium":
        return "😐";
      case "hard":
        return "😰";
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F8F9FA]">
      <View className="flex-row justify-center items-center px-4 pt-4 pb-2">
        <View className="w-8 h-8 rounded-full bg-[#E9ECEF] items-center justify-center mx-1">
          <Text className="text-[#B2BEC3] text-xs font-bold">1</Text>
        </View>
        <View className="w-8 h-8 rounded-full bg-[#6C5CE7] items-center justify-center mx-1">
          <Text className="text-white text-xs font-bold">2</Text>
        </View>
        <View className="w-8 h-8 rounded-full bg-[#E9ECEF] items-center justify-center mx-1">
          <Text className="text-[#B2BEC3] text-xs font-bold">3</Text>
        </View>
      </View>

      <Text className="text-[#2D3436] text-lg font-semibold px-4 mt-2">
        Add your subjects & topics
      </Text>

      <ScrollView
        className="flex-1 px-4 mt-4"
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-white rounded-xl p-4 border border-[#E9ECEF] mb-6">
          <TextInput
            className="bg-[#F8F9FA] border border-[#E9ECEF] rounded-xl px-4 py-3 text-base text-[#2D3436] mb-3"
            placeholder="Subject name (e.g. Physics)"
            placeholderTextColor="#B2BEC3"
            value={subjectName}
            onChangeText={setSubjectName}
          />

          <View className="flex-row items-center mb-3">
            <TextInput
              className="flex-1 bg-[#F8F9FA] border border-[#E9ECEF] rounded-xl px-4 py-3 text-base text-[#2D3436]"
              placeholder="Add topic"
              placeholderTextColor="#B2BEC3"
              value={topicInput}
              onChangeText={setTopicInput}
              onSubmitEditing={handleAddTopic}
            />
            <TouchableOpacity
              onPress={handleAddTopic}
              className="w-12 h-12 bg-[#6C5CE7] rounded-xl items-center justify-center ml-2"
            >
              <Plus size={24} color="white" />
            </TouchableOpacity>
          </View>

          <View className="flex-row justify-around mb-4">
            {["easy", "medium", "hard"].map((diff) => (
              <TouchableOpacity
                key={diff}
                onPress={() =>
                  setSelectedDifficulty(diff as "easy" | "medium" | "hard")
                }
                className={`px-6 py-2 rounded-full ${
                  selectedDifficulty === diff ? "bg-[#6C5CE7]" : "bg-[#F0EDFF]"
                }`}
              >
                <Text
                  className={`text-base ${
                    selectedDifficulty === diff
                      ? "text-white"
                      : "text-[#6C5CE7]"
                  }`}
                >
                  {diff === "easy"
                    ? "😊 Easy"
                    : diff === "medium"
                      ? "😐 Medium"
                      : "😰 Hard"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {currentTopics.length > 0 && (
            <View className="flex-row flex-wrap mb-3">
              {currentTopics.map((topic, index) => (
                <View
                  key={index}
                  className="flex-row items-center bg-[#F0EDFF] rounded-full px-3 py-2 mr-2 mb-2"
                >
                  <Text className="text-[#6C5CE7] text-base mr-1">
                    {topic.name} {getDifficultyEmoji(topic.difficulty)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleRemoveCurrentTopic(index)}
                  >
                    <X size={16} color="#6C5CE7" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity
            onPress={handleSaveSubject}
            className="flex-row items-center justify-center bg-white border border-[#6C5CE7] rounded-xl py-3"
          >
            <Check size={20} color="#6C5CE7" />
            <Text className="text-[#6C5CE7] font-semibold text-base ml-2">
              Save Subject
            </Text>
          </TouchableOpacity>
        </View>

        {localSubjects.length > 0 && (
          <View className="mb-24">
            <Text className="text-[#2D3436] font-semibold text-base mb-2">
              Saved Subjects
            </Text>
            {localSubjects.map((subject, idx) => (
              <View
                key={subject.id}
                className="bg-white rounded-xl p-3 mb-3 border-l-4"
                style={{ borderLeftColor: subject.color }}
              >
                <View className="flex-row justify-between items-center mb-2">
                  <Text className="text-[#2D3436] font-bold text-base">
                    {subject.name}
                  </Text>
                  <TouchableOpacity onPress={() => handleRemoveSubject(idx)}>
                    <X size={18} color="#FF6B6B" />
                  </TouchableOpacity>
                </View>

                <View className="flex-row flex-wrap">
                  {subject.topics.map((topic, topicIndex) => (
                    <View
                      key={topicIndex}
                      className="flex-row items-center bg-[#F8F9FA] rounded-full px-3 py-2 mr-2 mb-2 border border-[#E9ECEF]"
                    >
                      <Text className="text-[#2D3436] text-sm mr-1">
                        {topic.name} {getDifficultyEmoji(topic.difficulty)}
                      </Text>
                      <TouchableOpacity
                        onPress={() =>
                          handleRemoveTopicFromSubject(idx, topicIndex)
                        }
                      >
                        <X size={14} color="#B2BEC3" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View className="px-4 pb-4">
        <TouchableOpacity
          onPress={handleBuildPlan}
          disabled={localSubjects.length === 0 || generating}
          className={`bg-[#6C5CE7] rounded-xl py-4 items-center ${
            localSubjects.length === 0 || generating ? "opacity-70" : ""
          }`}
        >
          <Text className="text-white font-semibold text-base">
            {generating ? "Generating plan..." : "Build My Plan ✨"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
