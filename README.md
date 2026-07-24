# First AI Agent

A minimal AI agent built with Node.js, running on **Groq's free API** (Llama 3.3 70B):

- A chatbot loop that talks to a real LLM
- One tool the agent can call: a **calculator**
- Runs as a simple CLI you chat with in your terminal
- No billing/credit card required — Groq's free tier is enough for this

## How it works

1. You type a message.
2. The message goes to the model along with a description of the `calculator` tool (OpenAI-style function schema — Groq is API-compatible with OpenAI's SDK).
3. If the model decides it needs to do math, it responds with a `tool_calls` request instead of a plain answer.
4. Your code runs the actual calculation and sends the result back as a `role: "tool"` message.
5. The model uses that result to write the final answer.

This request → tool call → tool result → final answer loop is the core pattern behind every agent, no matter which provider or how many tools you add later.

## Setup

```bash
npm install
cp .env.example .env
# then put your real key in .env
```

Get a **free** API key from https://console.groq.com (Sign in → API Keys → Create). No card needed.

## Run it

```bash
npm start
```

Example:
```
You: What is 24 * 17, then add 100?
[agent] using tool "calculator" with input: { expression: '24 * 17' }
[agent] using tool "calculator" with input: { expression: '408 + 100' }

Agent: 24 * 17 is 408, and adding 100 gives you 508.
```

## Extending it

To add a second tool (e.g. weather or web search):
1. Add a new entry to the `tools` array in `index.js` describing its name, purpose, and input schema (OpenAI function-calling format).
2. Add a matching branch in `executeTool()` that implements the behavior.
3. That's it — the agent loop already knows how to call any tool you register.

## Swapping providers later

Since this uses the OpenAI SDK pointed at Groq's `baseURL`, switching to OpenAI itself later is a one-line change: swap the `baseURL` and `apiKey`, and pick an OpenAI model name. Switching to Anthropic's Claude API would need the tool-call loop rewritten slightly (Claude's `tool_use`/`tool_result` shape is a bit different from OpenAI's `tool_calls`/`role: "tool"` shape) — happy to show that version too if you want to compare the two APIs side by side.

## Push to GitHub

```bash
git init
git add .
git commit -m "First AI agent: chatbot + calculator tool"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

`.env` is already in `.gitignore` so your API key won't be committed.
