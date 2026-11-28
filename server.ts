import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { Modality, type LiveServerMessage } from "@google/genai";
import {
  getAiClient,
  handleChat,
  handleGenerateQuestion,
  handleMaps,
  handleTranscribe,
  handleTTS,
  UCAT_TUTOR_SYSTEM_INSTRUCTION,
} from "./api/_lib/gemini.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post("/api/ai/chat", async (req, res) => {
    try {
      const result = await handleChat(req.body || {});
      return res.status(result.status).json(result.body);
    } catch (error: unknown) {
      console.error("AI chat error:", error);
      const message = error instanceof Error ? error.message : "AI Tutor request failed.";
      return res.status(500).json({ error: message });
    }
  });

  app.post("/api/ai/transcribe", async (req, res) => {
    try {
      const result = await handleTranscribe(req.body || {});
      return res.status(result.status).json(result.body);
    } catch (error: unknown) {
      console.error("Transcribe error:", error);
      const message = error instanceof Error ? error.message : "Audio transcription failed.";
      return res.status(500).json({ error: message });
    }
  });

  app.post("/api/ai/tts", async (req, res) => {
    try {
      const result = await handleTTS(req.body || {});
      return res.status(result.status).json(result.body);
    } catch (error: unknown) {
      console.error("TTS error:", error);
      const message = error instanceof Error ? error.message : "TTS generation failed.";
      return res.status(500).json({ error: message });
    }
  });

  app.post("/api/ai/maps", async (req, res) => {
    try {
      const result = await handleMaps(req.body || {});
      return res.status(result.status).json(result.body);
    } catch (error: unknown) {
      console.error("Maps grounding error:", error);
      const message = error instanceof Error ? error.message : "Maps search failed.";
      return res.status(500).json({ error: message });
    }
  });

  app.post("/api/ai/generate-question", async (req, res) => {
    try {
      const result = await handleGenerateQuestion(req.body || {});
      return res.status(result.status).json(result.body);
    } catch (error: unknown) {
      console.error("Generate question error:", error);
      const message = error instanceof Error ? error.message : "Failed to generate fresh question.";
      return res.status(500).json({ error: message });
    }
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = http.createServer(app);

  // WebSocket Bridge for Gemini Live API (gemini-3.8-live)
  const wss = new WebSocketServer({ server, path: "/api/live" });

  wss.on("connection", async (clientWs: WebSocket) => {
    let session: any = null;
    let clientClosed = false;
    const pendingMessages: Array<{ audio?: string; text?: string }> = [];

    const forwardToSession = (data: { audio?: string; text?: string }) => {
      if (!session) return;
      if (data.audio) {
        session.sendRealtimeInput({
          audio: { data: data.audio, mimeType: "audio/pcm;rate=16000" },
        });
      } else if (data.text) {
        session.sendRealtimeInput({ text: String(data.text) });
      }
    };

    clientWs.on("message", (raw) => {
      try {
        const data = JSON.parse(raw.toString());
        if (session) {
          forwardToSession(data);
        } else if (pendingMessages.length < 64) {
          pendingMessages.push(data);
        }
      } catch (e) {
        console.error("Live WS message error:", e);
      }
    });

    clientWs.on("close", () => {
      clientClosed = true;
      try {
        session?.close();
      } catch {
        // ignore close errors
      }
    });

    try {
      const ai = getAiClient("v1beta");
      session = await ai.live.connect({
        model: "gemini-3.8-live",
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Zephyr" },
            },
          },
          systemInstruction:
            UCAT_TUTOR_SYSTEM_INSTRUCTION +
            "\nYou are speaking live via voice. Keep spoken answers concise (2-4 sentences), motivating, and clear.",
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ inputTranscript: content.inputTranscription.text })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ outputTranscript: content.outputTranscription.text })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
          },
          onerror: (err: unknown) => {
            console.error("Live API session error:", err);
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  error: err instanceof Error ? err.message : "Live voice session error",
                })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ closed: true }));
            }
          },
        },
      });

      if (clientClosed) {
        try {
          session.close();
        } catch {
          // ignore
        }
        return;
      }

      while (pendingMessages.length > 0) {
        const queued = pendingMessages.shift();
        if (queued) forwardToSession(queued);
      }

      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ ready: true }));
      }
    } catch (err: unknown) {
      console.error("Failed to connect Live API:", err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            error: err instanceof Error ? err.message : "Failed to start Live voice session.",
          })
        );
        clientWs.close();
      }
    }
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`VeloUCAT Studio server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
