export default function handler(_req: any, res: any) {
  const payload = {
    status: "ok",
    runtime: "vercel-serverless",
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
  };

  if (typeof res.status === "function" && typeof res.json === "function") {
    res.status(200).json(payload);
    return;
  }
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}
