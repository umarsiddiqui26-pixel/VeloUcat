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

  let qText = "";
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      sendJson(res, 500, { error: "GEMINI_API_KEY is missing in Vercel Environment Variables." });
      return;
    }

    const { query, latitude, longitude } = await readBody(req);
    qText = String(query || "").trim();
    if (!qText) {
      sendJson(res, 400, { error: "query is required" });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta", headers: { "User-Agent": "aistudio-build" } },
    });

    const config: Record<string, unknown> = { tools: [{ googleMaps: {} }] };
    if (typeof latitude === "number" && typeof longitude === "number") {
      config.toolConfig = { retrievalConfig: { latLng: { latitude, longitude } } };
    }

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: qText,
      config,
    });

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const places = chunks
      .filter((c: any) => c?.maps?.uri)
      .map((c: any) => ({
        title: c.maps.title || "Location on Google Maps",
        uri: c.maps.uri,
      }));

    sendJson(res, 200, { text: response.text ?? "", places });
  } catch (error: unknown) {
    console.error("Vercel /api/ai/maps error:", error);
    const message = error instanceof Error ? error.message : "Maps search failed.";
    if (qText && (message.includes("429") || message.includes("RESOURCE_EXHAUSTED"))) {
      sendJson(res, 200, {
        text: "Live AI Maps grounding quota is currently reached on the free tier. Open the direct Google Maps link below to view nearby results.",
        places: [
          {
            title: `Search "${qText}" on Google Maps`,
            uri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(qText)}`,
          },
        ],
      });
      return;
    }
    sendJson(res, 500, { error: message });
  }
}
