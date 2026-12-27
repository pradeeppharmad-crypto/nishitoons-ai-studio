export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({ error: "Please log in" });
    }

    const authResponse = await fetch(
      `${process.env.SUPABASE_URL}/auth/v1/user`,
      {
        headers: {
          apikey: process.env.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (!authResponse.ok) {
      return res.status(401).json({ error: "Invalid login" });
    }

    const { story } = req.body || {};

    if (!story || typeof story !== "string") {
      return res.status(400).json({ error: "Enter a story" });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Create a detailed animation scene plan from this story: ${story}`
            }]
          }]
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
  const errorText = JSON.stringify(result);
  console.error("Gemini error:", response.status, errorText);
  return res.status(502).json({
    error: "Gemini API error",
    details: errorText
  });
}

    return res.status(200).json({
      result: result.candidates?.[0]?.content?.parts?.[0]?.text || ""
    });

  } catch (error) {
    return res.status(500).json({ error: "Server error" });
  }
}
