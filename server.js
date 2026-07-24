import express from "express";
import OpenAI from "openai";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const MODEL = "llama-3.3-70b-versatile";

// ---- Tool definition (same shape as the CLI version) ----
const tools = [
  {
    type: "function",
    function: {
      name: "calculator",
      description:
        "Evaluates a basic arithmetic expression (+, -, *, /, parentheses) and returns the numeric result. Use this whenever the user asks for any kind of calculation or math.",
      parameters: {
        type: "object",
        properties: {
          expression: {
            type: "string",
            description: "A math expression to evaluate, e.g. '12 * (3 + 4)'",
          },
        },
        required: ["expression"],
      },
    },
  },
];

function runCalculator(expression) {
  const isSafe = /^[0-9+\-*/().\s]+$/.test(expression);
  if (!isSafe) {
    return "Error: expression contains characters that are not allowed.";
  }
  try {
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${expression})`)();
    return String(result);
  } catch (err) {
    return `Error evaluating expression: ${err.message}`;
  }
}

function executeTool(name, args) {
  if (name === "calculator") return runCalculator(args.expression);
  return `Error: unknown tool "${name}"`;
}

// In-memory conversation — fine for a single-user learning demo.
// Restarting the server clears it. Not meant for multiple simultaneous users.
let history = [];

// ---- Agent loop, same pattern as the CLI, but also returns a trace ----
async function runAgent(userMessage) {
  history.push({ role: "user", content: userMessage });
  const trace = [];

  while (true) {
    const response = await client.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content:
            "You are a helpful assistant with access to a calculator tool. Use the tool for any arithmetic instead of computing it yourself.",
        },
        ...history,
      ],
      tools,
    });

    const message = response.choices[0].message;
    history.push(message);

    const toolCalls = message.tool_calls || [];
    if (toolCalls.length === 0) {
      return { reply: message.content, trace };
    }

    for (const call of toolCalls) {
      const args = JSON.parse(call.function.arguments);
      const result = executeTool(call.function.name, args);
      trace.push({ tool: call.function.name, input: args, output: result });
      history.push({ role: "tool", tool_call_id: call.id, content: result });
    }
  }
}

app.post("/api/chat", async (req, res) => {
  const { message } = req.body;
  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "message (string) is required" });
  }
  try {
    const { reply, trace } = await runAgent(message);
    res.json({ reply, trace });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/reset", (req, res) => {
  history = [];
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Agent web UI running at http://localhost:${PORT}`);
});