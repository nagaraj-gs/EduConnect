import { NextApiRequest, NextApiResponse } from 'next';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI('AIzaSyBif5c4kQOeJKpo-aRNQva86h1ldss_ggE');
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { notes } = req.body;

    if (!notes) {
      return res.status(400).json({ error: 'Notes are required' });
    }

    const prompt = `Convert the following into 5 Q&A format flashcards:\n\n${notes}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Parse the flashcards from the response
    const flashcards = text.split('\n\n').map((card, index) => {
      const [question, answer] = card.split('\n').filter(line => line.trim());
      return {
        id: `flashcard-${Date.now()}-${index}`,
        question: question.replace(/^Q:|^Question:/, '').trim(),
        answer: answer.replace(/^A:|^Answer:/, '').trim(),
        tags: ['AI Generated']
      };
    });

    res.status(200).json({ flashcards });
  } catch (error) {
    console.error('Error generating flashcards:', error);
    res.status(500).json({ error: 'Failed to generate flashcards' });
  }
} 