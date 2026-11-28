import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const SYSTEM_INSTRUCTION = `You are VeloUCAT Tutor — an encouraging, laser-sharp post-2025 UCAT & AKU 2027 admissions coach.`;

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

    const body = await readBody(req);
    const subtest = body.subtest || "DM";

    const promptBySubtest: Record<string, string> = {
      VR: `Create 1 original, realistic post-2025 UCAT Verbal Reasoning passage (180-230 words, dense academic prose) AND 2 linked multiple-choice questions (4 options each). Include exact evidence sentence and trap note.`,
      DM: `Create 1 original post-2025 UCAT Decision Making question (logic puzzle, argument evaluation, or probability) with 4 options, correctIndex (0-3), explanation, and trapNote.`,
      SJT: `Create 1 original post-2025 UCAT Situational Judgement clinical/medical-school professionalism scenario with 4 appropriateness options, correctIndex (0-3), GMC-aligned explanation, and trapNote.`,
    };

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta", headers: { "User-Agent": "aistudio-build" } },
    });

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: promptBySubtest[subtest] || promptBySubtest.DM,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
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
    sendJson(res, 200, parsed);
  } catch (error: unknown) {
    console.error("Vercel /api/ai/generate-question error:", error);
    sendJson(res, 500, {
      error: error instanceof Error ? error.message : "Failed to generate fresh question.",
    });
  }
}
