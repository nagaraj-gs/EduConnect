const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function requiredText(body, field) {
  const value = body?.[field];
  if (typeof value !== 'string' || !value.trim()) {
    throw new RequestError(`${field} is required`);
  }
  return value.trim();
}

function parseJsonResponse(text, label) {
  try {
    return JSON.parse(text);
  } catch {
    throw new RequestError(`The AI service returned an invalid ${label} response`, 502);
  }
}

async function generateText(prompt, json = false) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new RequestError('AI service is not configured. Set GEMINI_API_KEY for the backend.', 503);
  }

  const model = new GoogleGenerativeAI(apiKey).getGenerativeModel({
    model: 'gemini-2.0-flash',
    ...(json ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
  });
  const result = await model.generateContent(prompt);
  return result.response.text();
}

function aiRoute(handler) {
  return async (req, res) => {
    try {
      res.json(await handler(req.body || {}));
    } catch (error) {
      if (error instanceof RequestError) {
        return res.status(error.status).json({ error: error.message });
      }
      console.error('AI request failed:', error instanceof Error ? error.message : 'Unknown error');
      return res.status(502).json({ error: 'AI provider request failed' });
    }
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
});

app.post('/api/chat', aiRoute(async ({ prompt }) => ({
  text: await generateText(requiredText({ prompt }, 'prompt')),
})));

app.post('/api/summarize-notes', aiRoute(async ({ notes }) => ({
  summary: await generateText(`Summarize these study notes clearly and accurately. Preserve important definitions, formulas, and examples.\n\n${requiredText({ notes }, 'notes')}`),
  keyPoints: [],
})));

app.post('/api/generate-flashcards', aiRoute(async ({ subject, notes }) => {
  const noteText = requiredText({ notes }, 'notes');
  const subjectText = typeof subject === 'string' && subject.trim() ? `Subject: ${subject.trim()}\n` : '';
  const response = await generateText(
    `Create five concise study flashcards from these notes. Return only a JSON array of objects with "question" and "answer" string fields.\n${subjectText}\nNotes:\n${noteText}`,
    true,
  );
  const cards = parseJsonResponse(response, 'flashcards');
  if (!Array.isArray(cards) || cards.length === 0 || cards.some(card =>
    !card || typeof card.question !== 'string' || typeof card.answer !== 'string'
  )) {
    throw new RequestError('The AI service returned invalid flashcards', 502);
  }
  return {
    flashcards: cards.map((card, index) => ({
      id: `ai-flashcard-${Date.now()}-${index}`,
      question: card.question,
      answer: card.answer,
      tags: ['AI Generated'],
    })),
  };
}));

app.post('/api/recommendations', aiRoute(async ({ subject, level, goal }) => {
  const prompt = `Recommend three useful learning resources for a ${requiredText({ level }, 'level')} student studying ${requiredText({ subject }, 'subject')} with this goal: ${requiredText({ goal }, 'goal')}. Return only a JSON array of objects with "title", "description", "resourceLink", and "referenceLink" string fields. Use real, safe educational websites.`;
  const response = await generateText(prompt, true);
  const resources = parseJsonResponse(response, 'recommendations');
  if (!Array.isArray(resources) || resources.length === 0 || resources.some(resource =>
    !resource || typeof resource.title !== 'string' ||
    (resource.resourceLink && typeof resource.resourceLink !== 'string') ||
    (resource.referenceLink && typeof resource.referenceLink !== 'string')
  )) {
    throw new RequestError('The AI service returned invalid recommendations', 502);
  }
  return { resources };
}));

app.post('/api/study-plan', aiRoute(async ({ prompt }) => ({
  plan: await generateText(requiredText({ prompt }, 'prompt')),
})));

app.post('/api/revision-plan', aiRoute(async ({ prompt }) => ({
  plan: await generateText(requiredText({ prompt }, 'prompt')),
})));

app.post('/api/wellness-suggestions', aiRoute(async ({ mood, stress }) => ({
  suggestions: await generateText(`Offer brief, practical, non-clinical mindfulness or break suggestions for a student reporting ${requiredText({ mood }, 'mood')} mood and ${requiredText({ stress }, 'stress')} stress. Keep the tone supportive and do not diagnose.`),
})));

app.post('/api/generate-mindmap-node', aiRoute(async ({ nodeTopic, description }) => {
  const topic = requiredText({ nodeTopic }, 'nodeTopic');
  const concept = requiredText({ description }, 'description');
  const summary = await generateText(`Summarize "${topic}" as 3-5 concise bullet points for a study mind map.\n\n${concept}`);
  return {
    summary,
    keyPoints: summary.split('\n').map(point => point.replace(/^[\s-*•\d.]+/, '').trim()).filter(Boolean),
  };
}));

app.post('/api/generate-full-mindmap', aiRoute(async ({ nodeTopic, description, mediaUrl }) => {
  const topic = requiredText({ nodeTopic }, 'nodeTopic');
  const concept = requiredText({ description }, 'description');
  const response = await generateText(`Create a mind map for "${topic}" based on the description below. Return only a JSON object with "nodes" (array of objects with "id", "label", "summary") and "edges" (array of objects with "source" and "target"). Include a root node and at least three connected subtopics. Do not invent a media URL.\n\nDescription: ${concept}\nOptional media URL: ${typeof mediaUrl === 'string' ? mediaUrl : ''}`, true);
  const map = parseJsonResponse(response, 'mind map');
  if (!map || !Array.isArray(map.nodes) || !Array.isArray(map.edges) ||
      map.nodes.some(node => !node || typeof node.id !== 'string' || typeof node.label !== 'string') ||
      map.edges.some(edge => !edge || typeof edge.source !== 'string' || typeof edge.target !== 'string')) {
    throw new RequestError('The AI service returned an invalid mind map', 502);
  }
  return map;
}));

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }
  console.error('Backend request failed:', error instanceof Error ? error.message : 'Unknown error');
  return res.status(500).json({ error: 'Backend request failed' });
});

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
