import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowUp, History, Trash } from "lucide-react-native";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "expo-router";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  limit,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "../../src/config/firebase";
import { useAuthStore } from "../../src/stores/authStore";
import { ChatMessage } from "../../src/types";

const suggestionChips = [
  "Explain [concept] as if I'm 10 years old.",
  "Break [concept] into 3 simple steps with examples.",
  "Compare [concept] with something from everyday life.",
  "First give me a one‑sentence summary of [concept], then expand it into a full explanation.",
  "Ask me to explain [concept] back to you, then correct my mistakes.",
  "What are the most common misconceptions about [concept], and how can I avoid them?",
  "Help me create a mnemonic to remember [concept].",
];

export default function ChatScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cleared, setCleared] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  useEffect(() => {
    if (!user) {
      router.replace("/landing");
      return;
    }

    const messagesQuery = query(
      collection(db, "chats"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "asc"),
      limit(100),
    );

    const unsubscribe = onSnapshot(
      messagesQuery,
      (snapshot) => {
        const msgs = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as ChatMessage[];
        setMessages(msgs);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching messages:", error);
        Alert.alert("Error", "Failed to load messages.");
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [user]);

  const handleSend = async () => {
    if (!inputText.trim() || isTyping || !user || isSending) return;

    setIsSending(true);
    const userMessage = inputText.trim();
    setInputText("");
    setIsTyping(true);

    try {
      // The cloud function handles all Firestore writes (user message + AI reply)
      const chatWithAI = httpsCallable(functions, "chatWithAI");
      await chatWithAI({ message: userMessage });
    } catch (error: any) {
      console.error("Chat error:", error);
      if (error.code === "resource-exhausted") {
        Alert.alert(
          "Limit Reached",
          "You've reached your daily message limit (50).",
        );
      } else {
        Alert.alert("Error", "Failed to get response. Please try again.");
      }
    } finally {
      setIsTyping(false);
      setIsSending(false);
    }
  };

  const handleChipPress = (chip: string) => {
    setInputText(chip);
  };

  const handleClear = () => {
    setCleared(true);
  };

  const handleHistory = () => {
    setCleared(false);
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-[#F8F9FA] justify-center items-center">
        <ActivityIndicator size="large" color="#6C5CE7" />
      </SafeAreaView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
    >
      <SafeAreaView className="flex-1 bg-[#F8F9FA]">
        {/* Header with icons */}
        <View className="bg-[#6C5CE7] rounded-b-3xl pt-4 pb-6 px-4">
          <View className="flex-row justify-between items-start">
            <View className="flex-1">
              <Text className="text-white text-xl font-semibold">
                Study Buddy
              </Text>
              <Text className="text-white text-sm opacity-90 mt-1">
                Ask me anything about what you're studying
              </Text>
            </View>
            <View className="flex-row gap-3">
              <TouchableOpacity onPress={handleHistory} className="p-2 m-1">
                <History size={24} color="white" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleClear} className="p-2">
                <View className="bg-[#FF6B6B] rounded-full p-2">
                  <Trash size={20} color="white" />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Chat area */}
        <ScrollView
          ref={scrollViewRef}
          className="flex-1 px-4 pt-4"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {cleared ? (
            // Show suggestion chips when cleared
            <View className="items-center justify-center py-8">
              <Text className="text-[#2D3436] text-lg font-bold text-center mb-4">
                Chat Cleared
              </Text>
              <Text className="text-[#636E72] text-base text-center mb-6 max-w-[300px]">
                Try one of these prompts to start a new conversation.
              </Text>
              <View className="flex-row flex-wrap justify-center">
                {suggestionChips.map((chip, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => handleChipPress(chip)}
                    className="bg-white border border-[#E9ECEF] rounded-full px-4 py-2 m-1"
                  >
                    <Text className="text-[#6C5CE7] text-sm">{chip}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : messages.length === 0 ? (
            // Empty state with suggestion chips
            <View className="items-center justify-center py-8">
              <Text className="text-5xl mb-4">🤖</Text>
              <Text className="text-[#2D3436] text-lg font-bold text-center">
                Hi! I'm your study buddy
              </Text>
              <Text className="text-[#636E72] text-base text-center mt-2 max-w-[300px]">
                Ask me to explain concepts, solve problems, or clarify doubts.
              </Text>
              <View className="flex-row flex-wrap justify-center mt-6">
                {suggestionChips.map((chip, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => handleChipPress(chip)}
                    className="bg-white border border-[#E9ECEF] rounded-full px-4 py-2 m-1"
                  >
                    <Text className="text-[#6C5CE7] text-sm">{chip}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            // Chat messages
            <View className="pb-4">
              {messages.map((msg) => (
                <View
                  key={msg.id}
                  className={`mb-4 ${msg.role === "user" ? "items-end" : "items-start"}`}
                >
                  {/* Message bubble */}
                  <View
                    className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      msg.role === "user"
                        ? "bg-[#6C5CE7] rounded-tr-none"
                        : "bg-white border border-[#E9ECEF] rounded-tl-none"
                    }`}
                  >
                    <Text
                      className={`text-base ${
                        msg.role === "user" ? "text-white" : "text-[#2D3436]"
                      }`}
                    >
                      {msg.content}
                    </Text>
                  </View>
                  {/* Sender label */}
                  <Text className="text-[#B2BEC3] text-xs mt-1">
                    {msg.role === "user" ? "You" : "🤖 StudyPilot AI"}
                  </Text>
                </View>
              ))}
              {/* Typing indicator */}
              {isTyping && (
                <View className="items-start mb-4">
                  <View className="bg-white border border-[#E9ECEF] rounded-2xl rounded-tl-none px-4 py-3">
                    <Text className="text-[#2D3436] text-base">
                      Thinking... 🤔
                    </Text>
                  </View>
                  <Text className="text-[#B2BEC3] text-xs mt-1">
                    🤖 StudyPilot AI
                  </Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Input bar */}
        <View className="bg-white border-t border-[#E9ECEF] px-4 py-3">
          <View className="flex-row items-center">
            <TextInput
              className="flex-1 bg-white border border-[#E9ECEF] rounded-full px-4 py-3 text-base text-[#2D3436]"
              placeholder="Ask a question..."
              placeholderTextColor="#B2BEC3"
              value={inputText}
              onChangeText={setInputText}
              multiline
              editable={!isTyping && !isSending}
            />
            <TouchableOpacity
              onPress={handleSend}
              disabled={!inputText.trim() || isTyping || isSending}
              className={`w-11 h-11 rounded-full items-center justify-center ml-2 ${
                !inputText.trim() || isTyping || isSending
                  ? "bg-[#B2BEC3]"
                  : "bg-[#6C5CE7]"
              }`}
            >
              <ArrowUp size={20} color="white" />
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
