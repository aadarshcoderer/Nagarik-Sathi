(function (global) {
  "use strict";

  function resizeImage(fileOrDataUrl, maxBytes) {
    return new Promise(function (resolve, reject) {
      var source = typeof fileOrDataUrl === "string" ? fileOrDataUrl : URL.createObjectURL(fileOrDataUrl);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, 1280 / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        var ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        function tryQuality(q) {
          canvas.toBlob(function (blob) {
            if (!blob) return reject(new Error("Could not prepare the image."));
            if (blob.size <= maxBytes || q <= 0.55) {
              resolve(blob);
            } else tryQuality(q - 0.12);
          }, "image/jpeg", q);
        }
        tryQuality(0.82);
        if (typeof fileOrDataUrl !== "string") URL.revokeObjectURL(source);
      };
      img.onerror = function () { reject(new Error("The selected photo could not be read.")); };
      img.src = source;
    });
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result).split(",")[1]); };
      reader.onerror = function () { reject(new Error("Could not encode the image.")); };
      reader.readAsDataURL(blob);
    });
  }

  async function analyze(dataUrl) {
    var blob = await resizeImage(dataUrl, 1024 * 1024);
    var base64 = await blobToBase64(blob);
    var sb;
    try {
      sb = global.GunasoData.getClient();
      var response = await sb.functions.invoke("analyze-civic-image", { body: { imageBase64: base64, mimeType: "image/jpeg" } });
      if (response.error) {
        var details = response.error.context && response.error.context.json ? await response.error.context.json().catch(function () { return null; }) : null;
        throw new Error(details && details.error ? details.error : response.error.message || "Gemini function request failed.");
      }
      var parsed = response.data && (response.data.result || response.data);
      if (!parsed) throw new Error("AI function returned an empty result.");
      if (!["Road Damage","Water Leakage","Electricity","Garbage","Other"].includes(parsed.category)) throw new Error("AI function returned an unsupported category.");
      if (!["Low","Medium","High"].includes(parsed.severity)) throw new Error("AI function returned an unsupported severity.");
      var confidence = Number(parsed.confidence);
      if (!Number.isFinite(confidence)) throw new Error("AI function returned an invalid confidence score.");
      parsed.confidence = Math.max(0, Math.min(100, Math.round(confidence <= 1 ? confidence * 100 : confidence)));
      parsed.reason = String(parsed.reason || parsed.description || "").trim();
      if (!parsed.reason) throw new Error("AI function returned no explanation.");
      // Map the new API contract into fields used by the existing report UI.
      parsed.description = parsed.reason;
      parsed.suggestedComplaint = parsed.reason;
      return { result: parsed, blob: blob };
    } catch (err) {
      if (/failed to send a request|failed to fetch|networkerror/i.test(String(err.message))) throw new Error("Could not reach the Gemini Edge Function. Deploy analyze-civic-image to the same Supabase project, set the GEMINI_API_KEY secret, and check your internet connection.");
      if (/404|not found/i.test(String(err.message))) throw new Error("Gemini service is not deployed or its model is unavailable. Deploy the analyze-civic-image Supabase function and set GEMINI_API_KEY.");
      if (/GEMINI_API_KEY/i.test(String(err.message))) throw new Error("Gemini API key is missing in Supabase function secrets. Set GEMINI_API_KEY.");
      if (/JSON|Unexpected/.test(String(err.message))) throw new Error("Gemini returned an invalid result. Please try again or select manually.");
      throw err;
    }
  }

  global.GeminiService = { analyze: analyze, resizeImage: resizeImage };
})(window);
