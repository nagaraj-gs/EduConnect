import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

const moodOptions = ["Very Low", "Low", "Neutral", "Good", "Very Good"];
const stressOptions = ["None", "Mild", "Moderate", "High", "Very High"];

export default function Wellness() {
  const [mood, setMood] = useState("Neutral");
  const [stress, setStress] = useState("None");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState('');

  const handleGetSuggestions = async () => {
    setLoading(true);
    setSuggestions('');
    try {
      const prompt = `The user is feeling ${mood} mood and ${stress} stress level. Provide quick mindfulness exercises or break activities tailored to this state to help improve mental well-being. Keep suggestions short and practical.`;
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      const genAI = new GoogleGenerativeAI('AIzaSyBif5c4kQOeJKpo-aRNQva86h1ldss_ggE');
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      setSuggestions(response.text());
    } catch (err) {
      setSuggestions('Failed to get suggestions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle>🧘 Mental Health Check-ins & Stress Relief</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="text-gray-700 dark:text-gray-300">Periodically check in on your mood and stress levels. Get AI-guided quick mindfulness or break activity recommendations.</p>
          <div>
            <label className="block text-sm font-medium mb-2">How are you feeling right now?</label>
            <select className="w-full rounded border border-gray-300 dark:border-gray-700 p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white" value={mood} onChange={e => setMood(e.target.value)}>
              {moodOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">How stressed do you feel?</label>
            <select className="w-full rounded border border-gray-300 dark:border-gray-700 p-2 bg-white dark:bg-gray-800 text-gray-900 dark:text-white" value={stress} onChange={e => setStress(e.target.value)}>
              {stressOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          </div>
          <Button variant="primary" onClick={handleGetSuggestions} disabled={loading}>
            {loading ? 'Getting Suggestions...' : 'Get Stress Relief Suggestions'}
          </Button>
          {suggestions && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="text-lg font-semibold mb-2">🌿 Stress Relief Recommendations</h3>
              <div className="whitespace-pre-wrap">{suggestions}</div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 