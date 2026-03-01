import { ComprehensiveSummaryData } from '../types';

export const summarizeText = async (title: string, content: string): Promise<string> => {
  const response = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'summarize', payload: { title, content } })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to summarize');
  return data.result;
};

export const translateArticle = async (title: string, description: string): Promise<{ title: string; description: string }> => {
  const response = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'translate', payload: { title, description } })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to translate');
  return { title: data.result.translatedTitle, description: data.result.translatedDescription };
};

export const generateComprehensiveSummary = async (rawFeeds: Record<string, string>): Promise<ComprehensiveSummaryData> => {
  const response = await fetch('/api/gemini', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'comprehensive', payload: { rawFeeds } })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Failed to generate summary');
  return data.result as ComprehensiveSummaryData;
};
