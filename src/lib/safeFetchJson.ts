export async function safeFetchJson<T = Record<string, any>>(
  url: string,
  options?: RequestInit
): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  const res = await fetch(url, options);
  const raw = await res.text();
  try {
    const parsed = raw ? JSON.parse(raw) : {};
    return { ok: res.ok, status: res.status, data: parsed };
  } catch {
    const snippet = raw.replace(/\s+/g, " ").trim().slice(0, 140);
    throw new Error(
      res.ok
        ? `Server returned non-JSON response (${snippet || "empty"}).`
        : `API route unavailable (${res.status}). Check that /api serverless functions and GEMINI_API_KEY are deployed.`
    );
  }
}
