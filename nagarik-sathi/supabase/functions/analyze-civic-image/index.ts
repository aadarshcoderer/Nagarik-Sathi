import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const prompt = "Classify this civic issue photo. Return only JSON with category, severity, confidence (0 to 1), and a reason of at most 15 words. Use only visible evidence.";

const categories = ["Road Damage", "Water Leakage", "Electricity", "Garbage", "Other"] as const;
const severities = ["Low", "Medium", "High"] as const;

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function requestGemini(model: string, apiKey: string, imageBase64: string, mimeType: string, signal: AbortSignal) {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    signal,
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType, data: imageBase64 } }] }],
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 128,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            category: { type: "STRING", enum: [...categories] },
            severity: { type: "STRING", enum: [...severities] },
            confidence: { type: "NUMBER" },
            reason: { type: "STRING" },
          },
          required: ["category", "severity", "confidence", "reason"],
        },
      },
    }),
  });
  const payload = await response.json().catch(() => ({}));
  return { response, payload };
}

function isTemporaryAvailabilityFailure(response: Response, payload: any) {
  const message = String(payload?.error?.message || "");
  return (!response.ok && [429, 500, 502, 503, 504].includes(response.status)) ||
    /high demand|spikes in demand|temporarily unavailable|temporary availability|overloaded|resource exhausted|service unavailable/i.test(message);
}

serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return reply({ error: "Method not allowed." }, 405);

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return reply({ error: "GEMINI_API_KEY is missing from Supabase function secrets." }, 500);

  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return reply({ error: "Request body must be valid JSON." }, 400);
    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "") : "";
    const mimeType = typeof body.mimeType === "string" ? body.mimeType : "image/jpeg";
    if (!imageBase64 || imageBase64.length > 1_500_000) return reply({ error: "Image is missing or too large. Please choose a smaller photo." }, 400);
    if (!/^image\/(jpeg|png|webp)$/.test(mimeType)) return reply({ error: "Unsupported image format." }, 400);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15_000);
    let upstream: Response;
    let payload: any;
    try {
      const primary = await requestGemini("gemini-3.8-flash", apiKey, imageBase64, mimeType, controller.signal);
      upstream = primary.response;
      payload = primary.payload;
      if (isTemporaryAvailabilityFailure(upstream, payload)) {
        console.warn("Primary Gemini model temporarily unavailable; trying fallback once.");
        const fallback = await requestGemini("gemini-3.8-flash-lite", apiKey, imageBase64, mimeType, controller.signal);
        upstream = fallback.response;
        payload = fallback.payload;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return reply({ error: "Gemini image analysis timed out. Please continue with manual category and severity selection." }, 504);
      }
      if (error instanceof SyntaxError) return reply({ error: "Gemini returned an invalid response." }, 502);
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }

    if (!upstream.ok || payload?.error) {
      const message = payload?.error?.message || `Gemini returned HTTP ${upstream.status}.`;
      console.error("Gemini API request failed:", upstream.status, message);
      return reply({ error: message }, upstream.status === 429 ? 429 : 502);
    }
    const text = payload?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
    if (!text) return reply({ error: "Gemini returned no analysis. Please try another image." }, 502);
    const result = JSON.parse(text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim());
    if (!categories.includes(result.category) || !severities.includes(result.severity)) {
      return reply({ error: "Gemini returned an unsupported category or severity." }, 502);
    }
    const confidence = Number(result.confidence);
    const reason = typeof result.reason === "string" ? result.reason.trim() : "";
    if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1 || !reason) return reply({ error: "Gemini returned an incomplete analysis." }, 502);
    return reply({
      category: result.category,
      severity: result.severity,
      confidence,
      reason: reason.slice(0, 200),
    });
  } catch (error) {
    console.error("analyze-civic-image failed:", error);
    return reply({ error: error instanceof Error ? error.message : "AI analysis failed." }, 502);
  }
});
