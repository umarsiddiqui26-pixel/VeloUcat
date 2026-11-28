import type { IncomingMessage, ServerResponse } from "http";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

export const UCAT_TUTOR_SYSTEM_INSTRUCTION = `You are VeloUCAT Tutor — an encouraging, laser-sharp post-2025 UCAT & AKU 2027 admissions coach.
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

export function getAiClient(apiVersion = "v1beta"): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in your server / Vercel Environment Variables."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion,
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("429");
      if (!isTransient || i === retries) break;
      await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }
  }
  throw lastErr;
}

export interface ApiResult {
  status: number;
  body: Record<string, unknown>;
}

export async function handleChat(payload: {
  messages?: Array<{ role: "user" | "model"; text: string }>;
  questionContext?: string;
  requestDiagram?: boolean;
  topic?: string;
}): Promise<ApiResult> {
  const { messages, questionContext, requestDiagram, topic } = payload;

  if (!Array.isArray(messages) || messages.length === 0) {
    return { status: 400, body: { error: "messages array is required" } };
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
    const diagramPrompt = `${
      contextPrefix ? contextPrefix + "\n\n" : ""
    }Explain clearly and ALSO generate a crisp, self-contained educational SVG visual diagram (viewBox="0 0 560 320") illustrating the logic, Venn sets, ratio bars, timeline, or ethical matrix for this problem. Use clean dark-readable and light-readable colors (e.g., #0284c7 sky, #059669 emerald, #d97706 amber, #e11d48 rose, white/light background card inside SVG so text is 100% legible).`;
    const lastIdx = contents.length - 1;
    contents[lastIdx] = {
      role: "user",
      parts: [
        { text: `${diagramPrompt}\n\nStudent ask: ${contents[lastIdx].parts[0].text}` },
      ],
    };

    const response = await withRetry(() =>
      ai.models.generateContent({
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
                description:
                  "Clear step-by-step UCAT explanation with shortcuts and encouragement.",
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
      })
    );

    const parsed = JSON.parse((response.text ?? "{}").trim());
    return {
      status: 200,
      body: {
        text: parsed.explanation || "Here is your visual breakdown.",
        svgDiagram: parsed.svgDiagram || "",
      },
    };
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

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction: UCAT_TUTOR_SYSTEM_INSTRUCTION,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );

  return {
    status: 200,
    body: {
      text:
        response.text ??
        "I couldn't generate a response. Try rephrasing your question.",
    },
  };
}

export async function handleTranscribe(payload: {
  audioBase64?: string;
  mimeType?: string;
}): Promise<ApiResult> {
  const { audioBase64, mimeType } = payload;
  if (!audioBase64) {
    return { status: 400, body: { error: "audioBase64 is required" } };
  }
  const ai = getAiClient();
  const response = await withRetry(() =>
    ai.models.generateContent({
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
    })
  );
  return {
    status: 200,
    body: { transcript: (response.text ?? "").trim() },
  };
}

export async function handleTTS(payload: { text?: string }): Promise<ApiResult> {
  const { text } = payload;
  if (!text) {
    return { status: 400, body: { error: "text is required" } };
  }
  const ai = getAiClient();
  const cleanText = String(text).replace(/[#*`]/g, "").slice(0, 1200);
  const response = await withRetry(() =>
    ai.models.generateContent({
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
    })
  );

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    return { status: 500, body: { error: "No audio returned from TTS model." } };
  }
  return {
    status: 200,
    body: { audioUrl: `data:audio/wav;base64,${base64Audio}` },
  };
}

export async function handleMaps(payload: {
  query?: string;
  latitude?: number;
  longitude?: number;
}): Promise<ApiResult> {
  const { query, latitude, longitude } = payload;
  if (!query) {
    return { status: 400, body: { error: "query is required" } };
  }
  try {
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

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: query,
        config,
      })
    );

    const chunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const places = chunks
      .filter((c: any) => c?.maps?.uri)
      .map((c: any) => ({
        title: c.maps.title || "Location on Google Maps",
        uri: c.maps.uri,
      }));

    return {
      status: 200,
      body: {
        text: response.text ?? "",
        places,
      },
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Maps search failed.";
    if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
      return {
        status: 200,
        body: {
          text: "Live AI Maps grounding quota is currently reached on the free tier. Open the direct Google Maps link below to view nearby results.",
          places: [
            {
              title: `Search "${query}" on Google Maps`,
              uri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                query
              )}`,
            },
          ],
        },
      };
    }
    throw error;
  }
}

export async function handleGenerateQuestion(payload: {
  subtest?: "VR" | "DM" | "SJT";
}): Promise<ApiResult> {
  const subtest = payload.subtest || "DM";
  const ai = getAiClient();

  const promptBySubtest: Record<string, string> = {
    VR: `Create 1 original, realistic post-2025 UCAT Verbal Reasoning passage (180-230 words, dense academic/scientific/historical prose) AND 2 linked multiple-choice questions (4 options each: e.g., True / False / Can't Tell or nuanced inference). Include exact evidence sentence and common trap note.`,
    DM: `Create 1 original post-2025 UCAT Decision Making question (either a multi-clue logic/scheduling puzzle OR evaluating an argument OR probability reasoning) with 4 options, clear correctIndex (0-3), step-by-step explanation, and trapNote.`,
    SJT: `Create 1 original post-2025 UCAT Situational Judgement clinical/medical-school professionalism scenario with 4 appropriateness options ("Very appropriate", "Appropriate, but not ideal", "Inappropriate, but not awful", "Very inappropriate") OR 4 importance ratings, clear correctIndex (0-3), GMC-aligned explanation, and trapNote.`,
  };

  const prompt = promptBySubtest[subtest] || promptBySubtest.DM;

  const response = await withRetry(() =>
    ai.models.generateContent({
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
                required: [
                  "prompt",
                  "options",
                  "correctIndex",
                  "explanation",
                  "trapNote",
                ],
              },
            },
          },
          required: ["passageTitle", "stimulus", "questions"],
        },
      },
    })
  );

  const parsed = JSON.parse((response.text ?? "{}").trim());
  return { status: 200, body: parsed };
}

// Vercel Serverless Function HTTP helpers (compatible with Node IncomingMessage / ServerResponse)
type VercelReq = IncomingMessage & { body?: unknown; method?: string };
type VercelRes = ServerResponse & {
  status?: (code: number) => VercelRes;
  json?: (data: unknown) => void;
};

export async function readJsonBody(req: VercelReq): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === "object") {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === "string" && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

export function sendJson(res: VercelRes, statusCode: number, data: unknown): void {
  if (typeof res.status === "function" && typeof res.json === "function") {
    const target = res.status(statusCode);
    if (typeof target?.json === "function") {
      target.json(data);
      return;
    }
  }
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

export function runVercelPostHandler(
  handler: (payload: any) => Promise<ApiResult>,
  fallbackMsg: string
) {
  return async (req: VercelReq, res: VercelRes) => {
    if (req.method === "OPTIONS") {
      res.statusCode = 204;
      res.end();
      return;
    }
    if (req.method !== "POST") {
      sendJson(res, 405, { error: "Method not allowed. Use POST." });
      return;
    }
    try {
      const payload = await readJsonBody(req);
      const result = await handler(payload);
      sendJson(res, result.status, result.body);
    } catch (error: unknown) {
      console.error(fallbackMsg, error);
      const message = error instanceof Error ? error.message : fallbackMsg;
      sendJson(res, 500, { error: message });
    }
  };
}
