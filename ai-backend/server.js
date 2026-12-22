const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const cors = require("cors");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

app.use(cors());
app.use(express.json());
app.set("trust proxy", 1);
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: {
        error: "Too many login attempts. Please try again later."
    }
});

app.get("/", (req, res) => {
    res.send("Empower Sierra Leone AI Manager is running!");
});
app.post("/admin/login", loginLimiter, async (req, res) => {
    try {
        const { email, password } = req.body;

        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

        if (!adminEmail || !adminPasswordHash || !process.env.JWT_SECRET) {
            return res.status(500).json({
                error: "Admin login is not configured."
            });
        }

        if (
            !email ||
            !password ||
         email.trim().toLowerCase() !== adminEmail.trim().toLowerCase()
        ) {
            return res.status(401).json({
                error: "Invalid email or password."
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            adminPasswordHash
        );

        if (!validPassword) {
            return res.status(401).json({
                error: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            { role: "super_admin" },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        res.json({
            message: "Login successful.",
            token
        });

    } catch (error) {
        console.error("Admin login error:", error.message);

        res.status(500).json({
            error: "Login could not be completed."
        });
    }
});

function requireAdmin(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            error: "Access denied. Please sign in."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "super_admin") {
            return res.status(403).json({
                error: "You are not authorized."
            });
        }

        req.admin = decoded;
        next();

    } catch (error) {
        return res.status(401).json({
            error: "Invalid or expired login session."
        });
    }
}

app.get("/admin/dashboard", requireAdmin, (req, res) => {
    res.json({
        message: "Welcome to Empower AI Admin Dashboard.",
        role: req.admin.role
    });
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
                systemInstruction: "You are Empower AI, the official AI assistant of Empower Sierra Leone. Never introduce yourself as Gemini. Be friendly, respectful and honest."
            },
            contents: message
        });

        res.json({
            reply: response.text
        });

    } catch (error) {
        console.error("AI error:", error.message);

        res.status(500).json({
            error: "Sorry, the AI assistant could not respond."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`AI Manager running on port ${PORT}`);
});