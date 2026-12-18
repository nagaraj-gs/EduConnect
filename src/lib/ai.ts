export async function postAI<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
  const response = await fetch(`/api/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error('The AI service returned an invalid response.');
  }

  if (!response.ok) {
    const message = result && typeof result === 'object' && 'error' in result &&
      typeof result.error === 'string'
      ? result.error
      : `AI request failed (${response.status}).`;
    throw new Error(message);
  }

  return result as T;
}

export async function getAIResponse(prompt: string): Promise<string> {
  const result = await postAI<{ text: string }>('chat', { prompt });
  return result.text;
}

export async function textToSpeech(text: string, language: 'en-US' | 'ta-IN'): Promise<void> {
  return new Promise((resolve, reject) => {
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language;
    utterance.onend = () => resolve();
    utterance.onerror = (error) => reject(error);
    window.speechSynthesis.speak(utterance);
  });
}