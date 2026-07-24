# First AI Agent

A minimal AI agent built with Node.js, running on **Gemini's free API** (gemini-2.0-flash):

- A chatbot loop that talks to a real LLM
- One tool the agent can call: a **calculator**
- Runs as a simple CLI, or as a web chat UI with a live tool-trace panel
- No billing/credit card required — Gemini's free tier is enough for this

## How it works

1. You type a message.
2. The message goes to the model along with a description of the `calculator` tool (a Gemini "function declaration").
3. If the model decides it needs to do math, it responds with a function call instead of a plain answer.
4. Your code runs the actual calculation and sends the result back as a `functionResponse`.
5. The model uses that result to write the final answer.

This request → tool call → tool result → final answer loop is the core pattern behind every agent, no matter which provider or how many tools you add later.

## Setup

\`\`\`bash
npm install
cp .env.example .env
# then put your real key in .env
\`\`\`

Get a **free** API key from https://aistudio.google.com/app/apikey (sign in with a Google account → Create API Key). No card needed.

## Run it (CLI version)

\`\`\`bash
npm start
\`\`\`

Example:
\`\`\`
You: What is 24 * 17, then add 100?
[agent] using tool "calculator" with input: { expression: '24 * 17' }
[agent] using tool "calculator" with input: { expression: '408 + 100' }

Agent: 24 * 17 is 408, and adding 100 gives you 508.
\`\`\`

## Run it (web version, with frontend)

\`\`\`bash
npm run web
\`\`\`
Then open http://localhost:3000 in your browser.

This spins up an Express server that reuses the exact same agent loop (tool definition, `runCalculator`, the request → tool call → tool result → answer cycle), just wrapped in a `/api/chat` endpoint instead of a terminal prompt. The frontend (`public/`) is a small chat UI with a live **tool trace panel** on the right — every time the model calls the calculator, you'll see the input and output logged there in real time.

Files added for the web version:
- `server.js` — Express backend, same agent logic as `index.js`, exposed over HTTP
- `public/index.html`, `public/style.css`, `public/app.js` — the frontend chat UI

Note: the chat session lives in server memory for simplicity — it resets if you restart the server, and it's meant for one person using it at a time (not concurrent users), which is fine for learning/practice purposes.

## Extending it

To add a second tool (e.g. weather or web search):
1. Add a new entry to the `tools` array describing its name, purpose, and `parameters` schema (Gemini function-declaration format, using `SchemaType.OBJECT` / `SchemaType.STRING` etc.).
2. Add a matching branch in `executeTool()` that implements the behavior.
3. That's it — the agent loop already knows how to call any tool you register.

## Swapping providers later

The agent loop pattern (send message → check for tool call → run tool → send result back → repeat) is the same no matter the provider. Moving to Groq or OpenAI later just means rewriting the API call and the tool-call/result shape to match that provider's SDK — the surrounding logic barely changes.

## Push to GitHub

\`\`\`bash
git init
git add .
git commit -m "First AI agent: chatbot + calculator tool"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
\`\`\`

`.env` is already in `.gitignore` so your API key won't be committed.