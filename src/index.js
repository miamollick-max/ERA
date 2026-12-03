export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/chat" && request.method === "POST") {
      try {
        if (!env.GEMINI_API_KEY) {
          return Response.json({ reply: "Gemini API key সেট করা হয়নি।" }, { status: 500 });
        }

        const data = await request.json();
        const message = (data.message || "").trim();
        const imageData = data.imageData;
        const mimeType = data.mimeType;

        if (!message && !imageData) {
          return Response.json({ reply: "কিছু লিখো অথবা ছবি দাও।" });
        }

        const parts = [];

        if (message) parts.push({ text: message });

        if (imageData) {
          if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
            return Response.json({ reply: "এই ছবির ফরম্যাট সমর্থিত নয়।" }, { status: 400 });
          }

          if (imageData.length > 7 * 1024 * 1024) {
            return Response.json({ reply: "ছবিটি অনেক বড়। ছোট ছবি দাও।" }, { status: 413 });
          }

          parts.push({
            inline_data: {
              mime_type: mimeType,
              data: imageData
            }
          });
        }

        const response = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{
                  text: "Your name is ERA. You are a helpful assistant. Answer in the language used by the user. Describe only visible details in images."
                }]
              },
              contents: [{ parts }]
            })
          }
        );

        const result = await response.json();

        if (!response.ok) {
          return Response.json({
            reply: "Gemini API error (" + response.status + "). API model, key বা quota পরীক্ষা করো।"
          }, { status: 502 });
        }

        const reply = result.candidates?.[0]?.content?.parts
          ?.map(part => part.text || "")
          .join("") || "উত্তর পাওয়া যায়নি।";

        return Response.json({ reply });

      } catch (error) {
        return Response.json({ reply: "ERA সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করো।" }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
