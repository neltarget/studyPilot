import * as admin from "firebase-admin";
import { defineSecret } from "firebase-functions/params"; // <-- New import for secrets
import {
  CallableRequest,
  HttpsError,
  onCall,
} from "firebase-functions/v2/https";
import OpenAI from "openai";

admin.initializeApp();
const db = admin.firestore();

// Define your secret (this does not load the value yet)
const groqApiKey = defineSecret("GROQ_KEY");

export const chatWithAI = onCall(
  { secrets: [groqApiKey] }, // <-- Bind the secret to this function
  async (request: CallableRequest) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "You must be logged in to use the chat.",
      );
    }

    const userId = request.auth.uid;
    const { message } = request.data;

    if (!message || typeof message !== "string") {
      throw new HttpsError(
        "invalid-argument",
        "Message is required and must be a string.",
      );
    }

    const today = new Date().toISOString().split("T")[0];
    const messagesRef = db
      .collection("chats")
      .where("userId", "==", userId)
      .where("role", "==", "user")
      .where("date", "==", today);
    const snapshot = await messagesRef.get();
    if (snapshot.size >= 50) {
      throw new HttpsError(
        "resource-exhausted",
        "Daily message limit reached (50).",
      );
    }

    // Access the secret value at runtime
    const apiKey = groqApiKey.value();
    const openai = new OpenAI({
      apiKey,
      baseURL: "https://api.groq.com/openai/v1",
    });

    const historySnapshot = await db
      .collection("chats")
      .where("userId", "==", userId)
      .orderBy("createdAt", "asc")
      .limit(10)
      .get();
    const history = historySnapshot.docs.map((doc) => ({
      role: doc.data().role,
      content: doc.data().content,
    }));

    const messages = [
      {
        role: "system",
        content:
          "You are a friendly study assistant. Explain concepts simply and concisely. Use examples where helpful. Keep answers focused on academic topics.",
      },
      ...history,
      { role: "user", content: message },
    ];

    try {
      const completion = await openai.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages,
        max_tokens: 500,
      });

      const reply = completion.choices[0].message.content;

      const batch = db.batch();
      const userMsgRef = db.collection("chats").doc();
      batch.set(userMsgRef, {
        userId,
        role: "user",
        content: message,
        date: today,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      const aiMsgRef = db.collection("chats").doc();
      batch.set(aiMsgRef, {
        userId,
        role: "assistant",
        content: reply,
        date: today,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      await batch.commit();

      return { reply };
    } catch (error) {
      console.error("Groq API error:", error);
      throw new HttpsError(
        "internal",
        "Failed to get response from AI. Please try again later.",
      );
    }
  },
);
