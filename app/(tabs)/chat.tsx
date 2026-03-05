import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowUp } from "lucide-react-native";
import { useState, useRef, useEffect } from "react";
import { useRouter } from "expo-router";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
  limit,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "../../src/config/firebase";
import { useAuthStore } from "../../src/stores/authStore";
import { ChatMessage } from "../../src/types";

const suggestionChips = [
  "Explain Faraday's law simply",
  "What is the quadratic formula?",
  "How does photosynthesis work?",
  "Help me understand trigonometry",
];

export default function ChatScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const scrollViewRef = useRef<ScrollView>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  // Listen for messages in real time
  useEffect(() => {
    if (!user) {
      router.replace("/landing");
      return;
    }

    const messagesQuery = query(
      collection(db, "chats"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "asc"),
      limit(100), // reasonable limit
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
    if (!inputText.trim() || isTyping || !user) return;

    const userMessage = inputText.trim();
    setInputText("");
    setIsTyping(true);

    try {
      // Save user message to Firestore
      await addDoc(collection(db, "chats"), {
        userId: user.uid,
        role: "user",
        content: userMessage,
        date: new Date().toISOString().split("T")[0],
        createdAt: serverTimestamp(),
      });

      // Call Cloud Function for AI response
      const chatWithAI = httpsCallable(functions, "chatWithAI");
      const result = await chatWithAI({ message: userMessage });
      const aiReply = (result.data as { reply: string }).reply;

      // Save AI response to Firestore
      await addDoc(collection(db, "chats"), {
        userId: user.uid,
        role: "assistant",
        content: aiReply,
        date: new Date().toISOString().split("T")[0],
        createdAt: serverTimestamp(),
      });
    } catch (error: any) {
      console.error("Chat error:", error);
      // Show user-friendly error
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
    }
  };

  const handleChipPress = (chip: string) => {
    setInputText(chip);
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
      {/* Header */}
      <View className="bg-[#6C5CE7] rounded-b-3xl pt-4 pb-6 px-4">
        <Text className="text-white text-xl font-semibold">
          🤖 Study Assistant
        </Text>
        <Text className="text-white text-sm opacity-90 mt-1">
          Ask me anything about what you're studying
        </Text>
      </View>

      {/* Chat area */}
      <ScrollView
        ref={scrollViewRef}
        className="flex-1 px-4 pt-4"
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 ? (
          // Empty state with suggestion chips
          <View className="items-center justify-center py-8">
            <Text className="text-5xl mb-4">🤖</Text>
            <Text className="text-[#2D3436] text-lg font-bold text-center">
              Hi! I'm your study assistant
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
            onSubmitEditing={handleSend}
            editable={!isTyping}
          />
          <TouchableOpacity
            onPress={handleSend}
            disabled={!inputText.trim() || isTyping}
            className={`w-11 h-11 rounded-full items-center justify-center ml-2 ${
              !inputText.trim() || isTyping ? "bg-[#B2BEC3]" : "bg-[#6C5CE7]"
            }`}
          >
            <ArrowUp size={20} color="white" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
