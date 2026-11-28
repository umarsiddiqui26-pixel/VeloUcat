import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const SYSTEM_INSTRUCTION = `You are VeloUCAT Tutor — an encouraging, laser-sharp post-2025 UCAT & AKU 2027 admissions coach.
Post-2025 UCAT has 4 sections ONLY (Abstract Reasoning removed in 2025): VR (44 Qs/22m), DM (35 Qs/37m), QR (36 Qs/26m), SJT (69 Qs/26m, Bands 1-4).
Always give concise step-by-step logic, the exact UCAT Trap, and brief encouragement.`;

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

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      if (!(msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("429")) || i === retries) {
        break;
      }
      await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }
  }
  throw lastErr;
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

    const { messages, questionContext, requestDiagram, topic } = await readBody(req);
    if (!Array.isArray(messages) || messages.length === 0) {
      sendJson(res, 400, { error: "messages array is required" });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta", headers: { "User-Agent": "aistudio-build" } },
    });

    const contents = messages.slice(-14).map((m: any) => ({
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
      const lastIdx = contents.length - 1;
      contents[lastIdx] = {
        role: "user",
        parts: [
          {
            text: `${
              contextPrefix ? contextPrefix + "\n\n" : ""
            }Explain clearly and ALSO generate a crisp, self-contained educational SVG visual diagram (viewBox="0 0 560 320") illustrating the logic, Venn sets, ratio bars, timeline, or ethical matrix for this problem.\n\nStudent ask: ${contents[lastIdx].parts[0].text}`,
          },
        ],
      };

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                explanation: { type: Type.STRING },
                svgDiagram: { type: Type.STRING },
              },
              required: ["explanation", "svgDiagram"],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? "{}").trim());
      sendJson(res, 200, {
        text: parsed.explanation || "Here is your visual breakdown.",
        svgDiagram: parsed.svgDiagram || "",
      });
      return;
    }

    if (contextPrefix && contents.length > 0) {
      const lastIdx = contents.length - 1;
      contents[lastIdx] = {
        role: contents[lastIdx].role,
        parts: [{ text: `${contextPrefix}\n\nStudent message:\n${contents[lastIdx].parts[0].text}` }],
      };
    }

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    sendJson(res, 200, {
      text: response.text ?? "I couldn't generate a response. Try rephrasing your question.",
    });
  } catch (error: unknown) {
    console.error("Vercel /api/ai/chat error:", error);
    sendJson(res, 500, {
      error: error instanceof Error ? error.message : "AI Tutor request failed.",
    });
  }
}
