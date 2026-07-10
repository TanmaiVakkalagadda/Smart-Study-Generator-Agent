# 📚 Smart Study Agent

AI-powered study assistant built on **IBM Granite-4** (eu-de).

## Features
| Tool | Description |
|------|-------------|
| 📅 Study Plan | Day-by-day roadmap for any topic, level & duration |
| ❓ Quiz Generator | Interactive MCQ quiz with live scoring + explanations |
| 🃏 Flashcards | Flip-card deck for any topic |
| 📄 Summarizer | Brief / Detailed / Bullets / ELI5 styles |
| 💬 AI Tutor Chat | Multi-turn conversation with context memory |

## Quick Start

```bash
cd smart-study-agent
start.bat          # Windows — installs deps + creates .env + starts server
```

Or manually:
```bash
npm install
node server.js
```

Then open **http://localhost:3000**

## Config
Edit `.env` (auto-created by start.bat):
```
IBM_API_KEY=...
IBM_PROJECT_ID=...
IBM_MODEL_ID=ibm/granite-4-h-small
IBM_URL=https://eu-de.ml.cloud.ibm.com/ml/v1/text/chat?version=2023-05-29
PORT=3000
```
