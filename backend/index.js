const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
import { GlobalWorkerOptions } from 'pdfjs-dist';

const app = express();
app.use(cors());
app.use(express.json());

const genAI = new GoogleGenerativeAI('YOUR_GEMINI_API_KEY');
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';

app.post('/api/generate-mindmap-node', async (req, res) => {
  try {
    const { nodeTopic, description } = req.body;
    if (!nodeTopic || !description) {
      return res.status(400).json({ error: 'Node topic and description are required' });
    }
    const prompt = `Create a SHORT, clear, and concise mind map node for the topic titled '${nodeTopic}'.\nSummarize the following concept in 3-5 bullet points, highlighting only the most important concepts and keywords:\n${description}\n\nFormat the output as a bullet list of key points or nodes suitable for a study mind map.`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const keyPoints = text.split('\n')
      .map(point => point.replace(/^[\s]*[\-\*\d\.]+\s*/, '').trim())
      .filter(point => point.length > 0);

    res.status(200).json({
      summary: text.trim(),
      keyPoints: keyPoints,
    });
  } catch (error) {
    console.error('Error generating mind map node:', error);
    res.status(500).json({ error: 'Failed to generate mind map node' });
  }
});

// New endpoint for full mind map generation
app.post('/api/generate-full-mindmap', async (req, res) => {
  try {
    const { nodeTopic, description, mediaUrl } = req.body;
    if (!nodeTopic || !description) {
      return res.status(400).json({ error: 'Node topic and description are required' });
    }
    const prompt = `Given the following topic and description, generate a mind map structure as JSON.\n- The mind map should include nodes (with id, label, summary, and optionally mediaUrl) and edges (connections between nodes).\n- The root node should be the main topic.\n- Use ONLY this format (no explanation, no markdown, just JSON!):\n{\n  "nodes": [\n    { "id": "1", "label": "Main Topic", "summary": "...", "mediaUrl": "..." },\n    { "id": "2", "label": "Subtopic 1", "summary": "...", "mediaUrl": "..." }\n  ],\n  "edges": [\n    { "source": "1", "target": "2" }\n  ]\n}\n\nTopic: ${nodeTopic}\nDescription: ${description}\nMedia URL (optional): ${mediaUrl}\n\nReturn only the JSON. Do not include any explanation or text before or after the JSON.`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Robust JSON extraction
    const jsonMatch = text.match(/{[\s\S]*}/);
    let mindmap = null;
    if (jsonMatch) {
      mindmap = JSON.parse(jsonMatch[0]);
    }

    res.status(200).json(mindmap);
  } catch (error) {
    console.error('Error generating full mind map:', error);
    res.status(500).json({ error: 'Failed to generate full mind map' });
  }
});

app.post('/api/summarize-notes', async (req, res) => {
  try {
    const { notes } = req.body;
    if (!notes) {
      return res.status(400).json({ error: 'Notes are required' });
    }
    // Use Gemini to summarize notes (like ai_note_summarizer.py)
    const prompt = `Summarize the following notes:\n\n${notes}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    res.status(200).json({
      summary: text,
      keyPoints: [] // Optionally extract key points later
    });
  } catch (error) {
    console.error('Error summarizing notes:', error);
    res.status(500).json({ error: 'Failed to summarize notes' });
  }
});

app.post('/api/generate-flashcards', async (req, res) => {
  try {
    const { subject, notes } = req.body;
    if (!notes) {
      return res.status(400).json({ error: 'Notes are required' });
    }
    const prompt = `
      Convert the following notes into 5 optimized Q&A flashcards.

      - Focus on key concepts, definitions, and facts.
      - Format each flashcard as:
        Q: [Question]
        A: [Answer]
      - Make questions clear and answers precise.
      - Each Q&A should be 2-3 sentences maximum.
      ${subject ? 'Subject: ' + subject : ''}

      Notes:
      ${notes}
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    res.status(200).json({ rawFlashcards: text });
  } catch (error) {
    console.error('Error generating flashcards:', error);
    res.status(500).json({ error: 'Failed to generate flashcards' });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
}); 