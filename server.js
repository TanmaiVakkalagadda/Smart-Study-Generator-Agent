require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const IBM_API_KEY = process.env.IBM_API_KEY || 'eys7_ZBMltxg3g6BV1QJs1LlQjrl0EdqQq6Qrkl06oqu';
const IBM_PROJECT_ID = process.env.IBM_PROJECT_ID || '90c777b2-09cc-43bc-8a85-9c0c6292786a';
const IBM_MODEL_ID = process.env.IBM_MODEL_ID || 'ibm/granite-4-h-small';
const IBM_URL = process.env.IBM_URL || 'https://eu-de.ml.cloud.ibm.com/ml/v1/text/chat?version=2023-05-29';
const IBM_IAM_URL = 'https://iam.cloud.ibm.com/identity/token';

let cachedToken = null;
let tokenExpiry = 0;

async function getIAMToken() {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken;
  const res = await fetch(IBM_IAM_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ibm:params:oauth:grant-type:apikey&apikey=${IBM_API_KEY}`
  });
  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
  return cachedToken;
}

async function callGranite(messages, systemPrompt) {
  const token = await getIAMToken();
  const body = {
    model_id: IBM_MODEL_ID,
    project_id: IBM_PROJECT_ID,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages
    ],
    parameters: { max_new_tokens: 2048, temperature: 0.7 }
  };
  const res = await fetch(IBM_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
  , body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.errors?.[0]?.message || JSON.stringify(data));
  return data.choices?.[0]?.message?.content || '';
}

// ── Study Plan ──────────────────────────────────────────────────────────────
app.post('/api/study-plan', async (req, res) => {
  try {
    const { topic, level, time, goals } = req.body;
    const system = `You are an expert academic coach. Generate a detailed, structured study plan in HTML format using <h2>, <h3>, <ul>, <li>, <strong> tags. Make it well-organized with daily/weekly breakdowns.`;
    const userMsg = `Create a comprehensive study plan for:
Topic: ${topic}
Level: ${level}
Available time: ${time}
Goals: ${goals || 'General understanding and mastery'}

Provide a week-by-week breakdown with daily tasks, resources, and milestones.`;
    const result = await callGranite([{ role: 'user', content: userMsg }], system);
    res.json({ result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Quiz Generator ──────────────────────────────────────────────────────────
app.post('/api/quiz', async (req, res) => {
  try {
    const { topic, count, difficulty } = req.body;
    const system = `You are a quiz master. Return ONLY a valid JSON array of ${count} MCQ objects with this exact shape:
[{"question":"...","options":["A)...","B)...","C)...","D)..."],"answer":"A","explanation":"..."}]
No markdown, no extra text, just the JSON array.`;
    const userMsg = `Generate ${count} ${difficulty} multiple-choice questions about: ${topic}`;
    const raw = await callGranite([{ role: 'user', content: userMsg }], system);
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const questions = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    res.json({ questions });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Flashcards ──────────────────────────────────────────────────────────────
app.post('/api/flashcards', async (req, res) => {
  try {
    const { topic, count } = req.body;
    const system = `You are a study aid creator. Return ONLY a valid JSON array of ${count} flashcard objects:
[{"front":"term or question","back":"definition or answer"}]
No markdown, no extra text, just the JSON array.`;
    const userMsg = `Create ${count} flashcards for: ${topic}`;
    const raw = await callGranite([{ role: 'user', content: userMsg }], system);
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const cards = JSON.parse(jsonMatch ? jsonMatch[0] : raw);
    res.json({ cards });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Summarizer ──────────────────────────────────────────────────────────────
app.post('/api/summarize', async (req, res) => {
  try {
    const { text, style } = req.body;
    const styleMap = {
      brief: 'Write a very brief 2-3 sentence summary.',
      detailed: 'Write a detailed summary covering all key points.',
      bullets: 'Summarize as a bullet-point list using <ul><li> HTML tags.',
      eli5: 'Explain this like I am 5 years old, using very simple language.'
    };
    const system = `You are an expert summarizer. ${styleMap[style] || styleMap.brief} Use clear, concise language.`;
    const result = await callGranite([{ role: 'user', content: `Summarize this:\n\n${text}` }], system);
    res.json({ result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── AI Tutor Chat ───────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    const system = `You are an intelligent, friendly AI tutor. Help students understand concepts clearly. 
Use examples, analogies, and step-by-step explanations. If given code, format it properly. 
Keep responses helpful and educational.`;
    const result = await callGranite(messages, system);
    res.json({ result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/api/status', (req, res) => res.json({ status: 'ready', model: IBM_MODEL_ID }));

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`StudyAgent running on http://localhost:${PORT}`));
