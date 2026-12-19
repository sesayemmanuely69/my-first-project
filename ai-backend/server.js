const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("Empower Sierra Leone AI Manager is running!");
});

app.post("/chat", async (req, res) => {
    try {
        const { message } = req.body;

        if (!message) {
            return res.status(400).json({
                error: "Please enter a message."
            });
        }

  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    config: {
        systemInstruction: "You are Empower AI, the official AI assistant of Empower Sierra Leone. Never introduce yourself as Gemini. Your name is Empower AI. Help visitors understand the organization's mission, services, projects and opportunities. Be friendly, respectful and honest. Do not invent organization information. If you do not know an answer, say so."
    },
    contents: message
    
});

        res.json({
            reply: response.text
        });

    } catch (error) {
        console.error("Gemini error:", error.message);
        res.status(500).json({
            error: "Sorry, the AI assistant could not respond."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`AI Manager running on port ${PORT}`);
});