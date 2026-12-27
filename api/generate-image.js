
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({ error: "Please log in" });
    }

    const auth = await fetch(
      `${process.env.SUPABASE_URL}/auth/v1/user`,
      {
        headers: {
          apikey: process.env.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!auth.ok) {
      return res.status(401).json({ error: "Invalid login" });
    }

    const { prompt } = req.body || {};

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Enter an image prompt" });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-image:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Create a cinematic 3D animated movie scene. ${prompt}. High-quality lighting, detailed environment, expressive characters, 16:9 composition.`
            }]
          }],
          generationConfig: {
            responseModalities: ["IMAGE", "TEXT"]
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Image generation error:", response.status, result);
      return res.status(502).json({
        error: "Image generation failed",
        details: result.error?.message || "Unknown Gemini error"
      });
    }

    const imagePart = result.candidates?.[0]?.content?.parts?.find(
      part => part.inlineData?.data
    );

    if (!imagePart) {
      return res.status(502).json({
        error: "No image returned by Gemini"
      });
    }

    return res.status(200).json({
      image: `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`
    });

  } catch (error) {
    console.error("Image API error:", error);
    return res.status(500).json({ error: "Server error" });
  }
}
