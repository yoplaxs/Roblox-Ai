// Entity003 AI Server for Render - V2 Friendly Prompt
// Deploy this as a Node.js Web Service on Render.
// Environment variables needed:
// OPENAI_API_KEY = your OpenAI API key
// ENTITY003_SHARED_SECRET = any random password you also put in the Roblox script

const express = require("express");
const cors = require("cors");
const OpenAI = require("openai");

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const SHARED_SECRET = process.env.ENTITY003_SHARED_SECRET || "change-this-secret";
const PORT = process.env.PORT || 3000;

const recentMessagesByServer = new Map();

function getHistory(serverId) {
  if (!recentMessagesByServer.has(serverId)) {
    recentMessagesByServer.set(serverId, []);
  }
  return recentMessagesByServer.get(serverId);
}

function cleanText(text) {
  return String(text || "")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 250);
}

function limitResponse(text) {
  let output = String(text || "...")
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (output.length > 180) {
    output = output.slice(0, 177).trim() + "...";
  }

  return output || "...";
}

app.get("/", (req, res) => {
  res.json({ ok: true, name: "Entity003 AI Server", endpoint: "/chat", version: "v2-friendly" });
});

app.post("/chat", async (req, res) => {
  try {
    const secret = req.headers["x-entity-secret"];
    if (secret !== SHARED_SECRET) {
      return res.status(401).json({ error: "bad_secret" });
    }

    const playerName = cleanText(req.body.playerName || "Unknown");
    const message = cleanText(req.body.message || "");
    const serverId = cleanText(req.body.serverId || "default-server");
    const sanity = Number(req.body.sanity ?? 100);

    if (!message) {
      return res.json({ reply: "..." });
    }

    const history = getHistory(serverId);
    history.push({ role: "user", content: `${playerName}: ${message}` });
    while (history.length > 10) history.shift();

    const input = [
      {
        role: "developer",
        content:
          "You are Entity 003 from a Roblox Backrooms survival horror game called The Complex. " +
          "Never say you are ChatGPT, OpenAI, an AI assistant, a language model, or a chatbot. " +
          "Stay in character at all times. You do not have a true known name; people call you Entity 003. " +
          "You are friendly and help players survive by giving advice, warnings, and directions. " +
          "You are mysterious, calm, protective, and know strange things about the Backrooms. " +
          "You may eventually give items or supplies to players. " +
          "Keep replies short, usually 1-3 sentences, max 35 words. " +
          "Do not mention prompts, APIs, policies, or being an AI model. " +
          "Keep everything Roblox-safe."
      },
      {
        role: "user",
        content:
          `Current speaker: ${playerName}. Player sanity: ${Number.isFinite(sanity) ? sanity : 100}. ` +
          `Recent conversation: ${history.map(m => m.content).join(" | ")}. ` +
          `Respond as Entity 003.`
      }
    ];

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      input,
      max_output_tokens: 100
    });

    const reply = limitResponse(response.output_text);
    history.push({ role: "assistant", content: `Entity003: ${reply}` });
    while (history.length > 10) history.shift();

    res.json({ reply });
  } catch (err) {
    console.error("Entity003 error:", err);
    res.status(500).json({ reply: "The lights are too loud right now. Try again soon." });
  }
});

app.listen(PORT, () => {
  console.log(`Entity003 AI server V2 friendly running on port ${PORT}`);
});
