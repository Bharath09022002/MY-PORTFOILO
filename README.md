# MY-PORTFOILO
## Run locally

```
npm run dev
```

Opens on http://localhost:5517. Needs Node 20+ and a `.env` file (copy `.env.example`) with `GEMINI_API_KEY`.

## AI assistant

- `api/chat.js` is a serverless function that calls Gemini. The key stays on the server.
- `api/_profile.js` holds everything the assistant knows. Update it when the portfolio changes.
- Deploy on Vercel: import the repo, add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) under Settings > Environment Variables, deploy.
- GitHub Pages cannot run `/api`, so on Pages the chat shows an "offline, email instead" message.
