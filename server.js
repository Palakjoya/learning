import express from "express";
import http from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import LogSignRoutes from "./routes/LogSignRoutes.js";
import Groq from "groq-sdk";
import LogSignMiddleware from "./middleware/LogSignMiddleware.js";

dotenv.config();

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const app = express();
const server = http.createServer(app);

// Socket.io Setup
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

// Middleware
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cors());

// ================= DATABASE CONNECTION =================
const MONGO_URI = process.env.Mongo_url || "mongodb://localhost:27017/Learning";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ Database Connected: Mentora DB"))
  .catch((err) => console.error("❌ DB Error:", err));

const conversationSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    title: { type: String, default: "New Chat" },
    messages: [
      {
        role: { type: String, enum: ["user", "model"] },
        text: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

const Conversation = mongoose.model("Conversation", conversationSchema);

// Study Tasks Schema
const taskSchema = new mongoose.Schema({
  userId: { type: String, required: true }, // User specific tasks ke liye
  title: { type: String, required: true },
  time: { type: String },
  type: { type: String, enum: ["Study", "Deadline", "Test"], default: "Study" },
  date: { type: String, required: true }, // Date string format (e.g., "Wed May 06 2026")
}, { timestamps: true });

const Task = mongoose.model("Task", taskSchema);


const SIGN_LANGUAGE_MODEL_CANDIDATES = [
  process.env.SIGN_LANGUAGE_MODEL,
  "llama-3.2-90b-vision-preview",
  "llama-3.2-11b-vision-preview",
].filter(Boolean);

const extractJsonBlock = (rawText = "") => {
  const text = String(rawText || "").trim();
  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    const firstBrace = text.indexOf("{");
    const lastBrace = text.lastIndexOf("}");
    if (firstBrace === -1 || lastBrace <= firstBrace) return null;

    const possibleJson = text.slice(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(possibleJson);
    } catch {
      return null;
    }
  }
};

const normalizeSignResult = (result) => {
  const fallback = {
    text: "",
    isMeaningful: false,
    confidence: "low",
  };

  if (!result || typeof result !== "object") return fallback;

  const confidenceValue = String(result.confidence || "low").toLowerCase();
  const confidence =
    confidenceValue === "high" ||
    confidenceValue === "medium" ||
    confidenceValue === "low"
      ? confidenceValue
      : "low";

  const text = typeof result.text === "string" ? result.text.trim() : "";
  const isMeaningful = Boolean(result.isMeaningful && text);

  return {
    text: isMeaningful ? text : "",
    isMeaningful,
    confidence,
  };
};

const inferSignLanguageFromFrame = async ({
  imageBase64,
  contextText = "",
}) => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is missing");
  }

  const imageDataUrl = `data:image/jpeg;base64,${imageBase64}`;

  const messages = [
    {
      role: "system",
      content:
        "You interpret sign language and communication gestures from a single frame. " +
        "If no meaningful sign is visible, return empty text and isMeaningful false. " +
        "Do not guess if uncertain. Return only compact JSON with keys: text, isMeaningful, confidence.",
    },
    {
      role: "user",
      content: [
        {
          type: "text",
          text:
            "Context from earlier frames: " +
            (contextText || "none") +
            ". Interpret this frame and return JSON: " +
            '{"text":"...", "isMeaningful": true/false, "confidence":"high|medium|low"}',
        },
        {
          type: "image_url",
          image_url: {
            url: imageDataUrl,
          },
        },
      ],
    },
  ];

  let lastError = null;
  for (const model of SIGN_LANGUAGE_MODEL_CANDIDATES) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        temperature: 0.1,
        max_tokens: 120,
        messages,
      });

      const rawOutput = completion.choices?.[0]?.message?.content || "";
      return normalizeSignResult(extractJsonBlock(rawOutput));
    } catch (error) {
      lastError = error;
      const message = String(error?.message || "").toLowerCase();
      const isModelError =
        message.includes("model") ||
        message.includes("not found") ||
        message.includes("unsupported");

      if (!isModelError) {
        throw error;
      }
    }
  }

  throw lastError || new Error("No supported vision model configured on Groq");
};

// ================= API ROUTES =================

// 1. CONTACT MAIL ROUTE (Contact Form ke liye)
app.post("/sendmail", async (req, res) => {
  try {
    const { name, email, contact, service, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).send("Please fill all required fields.");
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD, // Use 16-character App Password here
      },
    });

    await transporter.verify();

    const mailOptions = {
      from: `"${name}" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      replyTo: email,
      subject: `🚀 Mentora Enquiry: ${service} from ${name}`,
      text: `New message from Mentora Contact Form:\n\nName: ${name}\nEmail: ${email}\nContact: ${contact}\nService: ${service}\n\nMessage:\n${message}`,
    };

    await transporter.sendMail(mailOptions);
    console.log("📧 Contact Email Sent!");
    res.status(200).send("Email Sent Successfully");
  } catch (error) {
    console.error("🔴 Mail Error:", error.message);
    res.status(500).json({ error: error.message });
  }
});

// 2. SIGN LANGUAGE / GESTURE INTERPRETATION
app.post("/api/sign-language/interpret", async (req, res) => {
  try {
    const { imageBase64, contextText } = req.body || {};

    if (!imageBase64 || typeof imageBase64 !== "string") {
      return res.status(400).json({ error: "imageBase64 is required" });
    }

    const cleanBase64 = imageBase64
      .replace(/^data:image\/[a-zA-Z]+;base64,/, "")
      .replace(/\s/g, "");

    if (cleanBase64.length < 128) {
      return res.status(400).json({ error: "imageBase64 looks invalid" });
    }

    const result = await inferSignLanguageFromFrame({
      imageBase64: cleanBase64,
      contextText: typeof contextText === "string" ? contextText : "",
    });

    res.json(result);
  } catch (error) {
    console.error(
      "Sign language interpretation error:",
      error?.message || error,
    );
    res.status(500).json({
      error: "Unable to interpret gesture right now",
      text: "",
      isMeaningful: false,
      confidence: "low",
    });
  }
});

// 2. MAIN CHAT ROUTE (With Context History)
app.post("/api/chat", LogSignMiddleware(), async (req, res) => {
  try {
    const { userId, chatId, message } = req.body;
    if (!message) return res.status(400).json({ error: "Message is required" });

    let conversation = null;
    if (chatId && mongoose.Types.ObjectId.isValid(chatId)) {
      conversation = await Conversation.findById(chatId);
    }

    if (!conversation) {
      conversation = new Conversation({
        userId: userId || "default_user",
        title: message.substring(0, 35) + "...",
        messages: [],
      });
    }

    // Prepare History for AI
    const historyForAI = conversation.messages.map((msg) => ({
      role: msg.role === "user" ? "user" : "assistant",
      content: msg.text,
    }));

    historyForAI.push({ role: "user", content: message });

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content:
            "You are Mentora, a helpful AI tutor. Remember the previous context.",
        },
        ...historyForAI,
      ],
      model: "llama-3.3-70b-versatile",
    });

    const botReply =
      chatCompletion.choices[0]?.message?.content || "No response";

    conversation.messages.push({ role: "user", text: message });
    conversation.messages.push({ role: "model", text: botReply });

    const savedChat = await conversation.save();
    res.json({ botResponse: botReply, chatId: savedChat._id });
  } catch (error) {
    console.error("🔴 Chat Error:", error.message);
    res.status(500).json({ error: "Mentora forget the context. Try again." });
  }
});

// 3. Get All Chat History
app.get("/api/chat/history/:userId", LogSignMiddleware(), async (req, res) => {
  try {
    const history = await Conversation.find({ userId: req.params.userId })
      .select("title _id updatedAt")
      .sort({ updatedAt: -1 });
    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Get Specific Chat Details
app.get("/api/chat/:chatId", LogSignMiddleware(), async (req, res) => {
  try {
    const chat = await Conversation.findById(req.params.chatId);
    if (!chat) return res.status(404).json({ error: "Chat not found" });
    res.json(chat);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Update Chat Title
app.put("/api/chat/update-title", LogSignMiddleware(), async (req, res) => {
  const { chatId, title } = req.body;
  try {
    const updated = await Conversation.findByIdAndUpdate(
      chatId,
      { title },
      { new: true },
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Delete Chat
app.delete("/api/chat/:chatId", LogSignMiddleware(), async (req, res) => {
  try {
    await Conversation.findByIdAndDelete(req.params.chatId);
    res.json({ success: true, message: "Chat deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auth Routes
app.use("/api", LogSignRoutes);

const PORT = process.env.Port || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Mentora Server active on port ${PORT}`);
});


// ================= STUDY TASK ROUTES =================

// 1. Saare tasks get karne ke liye (specific user aur date ke liye)
app.get("/api/tasks/:userId", async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.params.userId });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Naya task save karne ke liye
app.post("/api/tasks", async (req, res) => {
  try {
    const { userId, title, time, type, date } = req.body;
    const newTask = new Task({ userId, title, time, type, date });
    const savedTask = await newTask.save();
    res.status(201).json(savedTask);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Task delete karne ke liye
app.delete("/api/tasks/:id", async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Task Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});