import { NextApiRequest, NextApiResponse } from 'next';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Use the provided API key and model directly
const genAI = new GoogleGenerativeAI('AIzaSyBif5c4kQOeJKpo-aRNQva86h1ldss_ggE');
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { nodeTopic, description } = req.body;

    if (!nodeTopic || !description) {
      return res.status(400).json({ error: 'Node topic and description are required' });
    }

    const prompt = `Create a detailed mind map node for the topic titled '${nodeTopic}'.\nSummarize the following concept clearly and concisely, breaking it down into key points or subtopics:\n${description}\n\nFormat the output as a bullet list of key points or nodes suitable for a study mind map.`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Split the response into key points
    const keyPoints = text.split('\n')
      .map(point => point.replace(/^[\s]*[\-\*\d\.]+\s*/, '').trim())
      .filter(point => point.length > 0);

    res.status(200).json({
      summary: text.trim(), // Sending the full text as summary for flexibility
      keyPoints: keyPoints,
    });
  } catch (error) {
    console.error('Error generating mind map node:', error);
    res.status(500).json({ error: 'Failed to generate mind map node' });
  }
} 