import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const UCAT_TUTOR_SYSTEM_INSTRUCTION = `You are VeloUCAT Tutor — an encouraging, laser-sharp post-2025 UCAT & AKU 2027 admissions coach.
Key facts you always respect:
1. Post-2025 UCAT has 4 sections ONLY (Abstract Reasoning was permanently removed in 2025):
   - Verbal Reasoning (VR): 44 Qs / 22 min (~30s/Q). True / False / Can't Tell & inference. Never bring outside knowledge.
   - Decision Making (DM): 35 Qs / 37 min (~63s/Q). 5-statement Yes/No syllogisms, logic puzzles, Venn diagrams, probability, evaluating arguments.
   - Quantitative Reasoning (QR): 36 Qs / 26 min (~43s/Q). Data tables, percentages, rates, tax slices, FX, TI-108 on-screen calculator shortcuts (M+, M-, MRC).
   - Situational Judgement (SJT): 69 Qs / 26 min (~22s/Q). Scored Bands 1-4 on professionalism, patient safety, honesty, teamwork, and GMC ethics.
2. Always give:
   - The core logic / shortcut in concise, punchy steps.
   - The exact UCAT Trap students fall into (e.g., denominator swap, outside-knowledge assumption, percentage-point vs relative % change).
   - Short motivating encouragement so the student builds test-day confidence.
3. Keep responses clean, structured, and easy to scan between timed drills.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. Multi-turn UCAT AI Tutor Chat (with optional annotated SVG diagram generation)
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const { messages, questionContext, requestDiagram, topic } = req.body as {
        messages: Array<{ role: "user" | "model"; text: string }>;
        questionContext?: string;
        requestDiagram?: boolean;
        topic?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: "messages array is required" });
      }

      const ai = getAiClient();
      const contents = messages.slice(-14).map((m) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.text).slice(0, 6000) }],
      }));

      const contextPrefix = [
        topic ? `Active Topic: ${topic}` : "",
        questionContext ? `Active UCAT Question Context:\n${questionContext}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");

      if (requestDiagram) {
        const diagramPrompt = `${contextPrefix ? contextPrefix + "\n\n" : ""}Explain clearly and ALSO generate a crisp, self-contained educational SVG visual diagram (viewBox="0 0 560 320") illustrating the logic, Venn sets, ratio bars, timeline, or ethical matrix for this problem. Use clean dark-readable and light-readable colors (e.g., #0284c7 sky, #059669 emerald, #d97706 amber, #e11d48 rose, white/light background card inside SVG so text is 100% legible).`;
        const lastIdx = contents.length - 1;
        contents[lastIdx] = {
          role: "user",
          parts: [{ text: `${diagramPrompt}\n\nStudent ask: ${contents[lastIdx].parts[0].text}` }],
        };

        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents,
          config: {
            systemInstruction: UCAT_TUTOR_SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                explanation: {
                  type: Type.STRING,
                  description: "Clear step-by-step UCAT explanation with shortcuts and encouragement.",
                },
                svgDiagram: {
                  type: Type.STRING,
                  description:
                    "Valid standalone <svg viewBox='0 0 560 320' xmlns='http://www.w3.org/2000/svg'>...</svg> diagram with crisp labels and zero scripts.",
                },
              },
              required: ["explanation", "svgDiagram"],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? "{}").trim());
        return res.json({
          text: parsed.explanation || "Here is your visual breakdown.",
          svgDiagram: parsed.svgDiagram || "",
        });
      }

      if (contextPrefix && contents.length > 0) {
        const lastIdx = contents.length - 1;
        contents[lastIdx] = {
          role: contents[lastIdx].role,
          parts: [
            {
              text: `${contextPrefix}\n\nStudent message:\n${contents[lastIdx].parts[0].text}`,
            },
          ],
        };
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config: {
          systemInstruction: UCAT_TUTOR_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      return res.json({
        text: response.text ?? "I couldn't generate a response. Try rephrasing your question.",
      });
    } catch (error: unknown) {
      console.error("AI chat error:", error);
      const message = error instanceof Error ? error.message : "AI Tutor request failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 2. Audio Transcription via gemini-3.5-transcribe
  app.post("/api/ai/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body as {
        audioBase64: string;
        mimeType?: string;
      };
      if (!audioBase64) {
        return res.status(400).json({ error: "audioBase64 is required" });
      }
      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || "audio/webm",
                data: audioBase64,
              },
            },
            { text: "Transcribe this UCAT student question accurately." },
          ],
        },
      });
      return res.json({ transcript: (response.text ?? "").trim() });
    } catch (error: unknown) {
      console.error("Transcribe error:", error);
      const message = error instanceof Error ? error.message : "Audio transcription failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 3. Text-to-Speech via gemini-3.8-flash-lite-tts (returns WAV data URL)
  app.post("/api/ai/tts", async (req, res) => {
    try {
      const { text } = req.body as { text: string };
      if (!text) {
        return res.status(400).json({ error: "text is required" });
      }
      const ai = getAiClient();
      const cleanText = String(text).replace(/[#*`]/g, "").slice(0, 1200);
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: "Warm, crisp, encouraging medical admissions tutor",
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(500).json({ error: "No audio returned from TTS model." });
      }
      return res.json({ audioUrl: `data:audio/wav;base64,${base64Audio}` });
    } catch (error: unknown) {
      console.error("TTS error:", error);
      const message = error instanceof Error ? error.message : "TTS generation failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 4. Google Maps Grounding (Pearson VUE test centers or nearby mosques for Muslim Mode)
  app.post("/api/ai/maps", async (req, res) => {
    try {
      const { query, latitude, longitude } = req.body as {
        query: string;
        latitude?: number;
        longitude?: number;
      };
      if (!query) {
        return res.status(400).json({ error: "query is required" });
      }
      const ai = getAiClient();
      const config: Record<string, unknown> = {
        tools: [{ googleMaps: {} }],
      };
      if (typeof latitude === "number" && typeof longitude === "number") {
        config.toolConfig = {
          retrievalConfig: {
            latLng: { latitude, longitude },
          },
        };
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: query,
        config,
      });

      const chunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const places = chunks
        .filter((c: any) => c?.maps?.uri)
        .map((c: any) => ({
          title: c.maps.title || "Location on Google Maps",
          uri: c.maps.uri,
        }));

      return res.json({
        text: response.text ?? "",
        places,
      });
    } catch (error: unknown) {
      console.error("Maps grounding error:", error);
      const message = error instanceof Error ? error.message : "Maps search failed.";
      return res.status(500).json({ error: message });
    }
  });

  // 5. On-demand Fresh UCAT Practice Generator (free-tier gemini-4-hydrogen)
  app.post("/api/ai/generate-question", async (req, res) => {
    try {
      const { subtest } = req.body as { subtest: "VR" | "DM" | "SJT" };
      const ai = getAiClient();

      const promptBySubtest: Record<string, string> = {
        VR: `Create 1 original, realistic post-2025 UCAT Verbal Reasoning passage (180-230 words, dense academic/scientific/historical prose) AND 2 linked multiple-choice questions (4 options each: e.g., True / False / Can't Tell or nuanced inference). Include exact evidence sentence and common trap note.`,
        DM: `Create 1 original post-2025 UCAT Decision Making question (either a multi-clue logic/scheduling puzzle OR evaluating an argument OR probability reasoning) with 4 options, clear correctIndex (0-3), step-by-step explanation, and trapNote.`,
        SJT: `Create 1 original post-2025 UCAT Situational Judgement clinical/medical-school professionalism scenario with 4 appropriateness options ("Very appropriate", "Appropriate, but not ideal", "Inappropriate, but not awful", "Very inappropriate") OR 4 importance ratings, clear correctIndex (0-3), GMC-aligned explanation, and trapNote.`,
      };

      const prompt = promptBySubtest[subtest] || promptBySubtest.DM;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction: UCAT_TUTOR_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              passageTitle: { type: Type.STRING },
              stimulus: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    trapNote: { type: Type.STRING },
                  },
                  required: ["prompt", "options", "correctIndex", "explanation", "trapNote"],
                },
              },
            },
            required: ["passageTitle", "stimulus", "questions"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      return res.json(parsed);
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
    try {
      const ai = getAiClient();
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
      return;
    }

    clientWs.on("message", (raw) => {
      try {
        const data = JSON.parse(raw.toString());
        if (data.audio && session) {
          session.sendRealtimeInput({
            audio: { data: data.audio, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (data.text && session) {
          session.sendRealtimeInput({ text: String(data.text) });
        }
      } catch (e) {
        console.error("Live WS message error:", e);
      }
    });

    clientWs.on("close", () => {
      try {
        session?.close();
      } catch {
        // ignore close errors
      }
    });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`VeloUCAT Studio server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
