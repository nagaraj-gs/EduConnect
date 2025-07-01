import { NextApiRequest, NextApiResponse } from 'next';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'AIzaSyBif5c4kQOeJKpo-aRNQva86h1ldss_ggE');
const model = genAI.getGenerativeModel({ model: "gemini-pro" });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    return res.status(200).json({ plan: text });
  } catch (error) {
    console.error('Error generating study plan:', error);
    return res.status(500).json({ error: 'Failed to generate study plan' });
  }
} 