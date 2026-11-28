import { GoogleGenAI } from "@google/genai";

function sendJson(res: any, statusCode: number, data: unknown) {
  if (typeof res.status === "function" && typeof res.json === "function") {
    res.status(statusCode).json(data);
    return;
  }
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

async function readBody(req: any): Promise<Record<string, any>> {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.trim()) return JSON.parse(req.body);
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req: any, res: any) {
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
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      sendJson(res, 500, { error: "GEMINI_API_KEY is missing in Vercel Environment Variables." });
      return;
    }

    const { text } = await readBody(req);
    if (!text) {
      sendJson(res, 400, { error: "text is required" });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta", headers: { "User-Agent": "aistudio-build" } },
    });

    const cleanText = String(text).replace(/[#*`]/g, "").slice(0, 1200);
    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: cleanText,
              speechMetadata: { style: "Warm, crisp, encouraging medical admissions tutor" },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      sendJson(res, 500, { error: "No audio returned from TTS model." });
      return;
    }
    sendJson(res, 200, { audioUrl: `data:audio/wav;base64,${base64Audio}` });
  } catch (error: unknown) {
    console.error("Vercel /api/ai/tts error:", error);
    sendJson(res, 500, {
      error: error instanceof Error ? error.message : "TTS generation failed.",
    });
  }
}
