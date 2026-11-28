import type { IncomingMessage, ServerResponse } from "http";
import { sendJson } from "./_lib/gemini";

export default function handler(_req: IncomingMessage, res: ServerResponse) {
  sendJson(res, 200, {
    status: "ok",
    runtime: "vercel-serverless",
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
  });
}
