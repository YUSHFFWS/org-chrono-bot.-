import express from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (_req, res) => {
  res.json({ ready: Boolean(process.env.GEMINI_API_KEY) });
});

app.post("/api/chat", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: "A IA ainda não foi conectada. Configure GEMINI_API_KEY no servidor."
      });
    }

    const { message, history = [] } = req.body ?? {};
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Digite uma mensagem." });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-12).filter(item =>
          item &&
          ["user", "model"].includes(item.role) &&
          typeof item.text === "string"
        )
      : [];

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
      systemInstruction: `Você é KAIROS AI, uma assistente prestativa, criativa e honesta.
Responda em português brasileiro, a menos que o usuário peça outro idioma.
Ajude com estudos, ideias, programação e desenvolvimento de jogos.
Explique de forma clara e adequada à idade do usuário.
Não diga que aprendeu ou guardou algo permanentemente, a menos que isso tenha sido realmente salvo.
Se não souber, admita.`
    });

    const chat = model.startChat({
      history: safeHistory.map(item => ({
        role: item.role,
        parts: [{ text: item.text }]
      }))
    });
    const result = await chat.sendMessage(message.trim());
    res.json({ reply: result.response.text() });
  } catch (error) {
    console.error("Erro na API:", error?.message || error);
    res.status(500).json({
      error: "Não consegui responder agora. Verifique a conexão e a configuração da API."
    });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => {
  console.log(`KAIROS AI disponível na porta ${port}`);
});
