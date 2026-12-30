const express = require('express');
const router = express.Router();
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

router.post('/analyze-media', async (req, res) => {
  try {
    const { text, imageBase64, existingTags = [] } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'GEMINI_API_KEY is not configured.' });
    }

    const excludeNote =
      Array.isArray(existingTags) && existingTags.length > 0
        ? ` Do NOT repeat any of these already-added tags: ${existingTags.join(', ')}.`
        : '';

    const prompt = `Analyze the provided image and text. Generate exactly 5 highly relevant tech or hackathon related hashtags based on the content. Do not include generic words like 'love', 'want', 'team'. Focus on technologies, domains (e.g., Cybersecurity, Web3, AI), and core themes.${excludeNote} Return ONLY a comma-separated list of tags without the '#' symbol. Text provided by user: "${text || ''}"`;

    const contents = [prompt];

    if (imageBase64) {
      const mimeType = imageBase64.substring(
        imageBase64.indexOf(':') + 1,
        imageBase64.indexOf(';')
      );
      const base64Data = imageBase64.split(',')[1];
      contents.push({
        inlineData: {
          mimeType,
          data: base64Data,
        },
      });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents,
    });

    const aiText = response.text || '';
    const tagsArray = aiText
      .split(',')
      .map((tag) => tag.trim().replace(/[^a-zA-Z0-9]/g, ''))
      .filter(Boolean);

    res.json({ tags: tagsArray });
  } catch (error) {
    console.error('❌ AI Analysis Error:', error);
    res.status(500).json({ error: 'Failed to analyze media' });
  }
});

module.exports = router;