import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import dotenv from "dotenv";
import readline from "readline";

dotenv.config();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const tools = [
  {
    name: "calculator",
    description:
      "Evaluates a basic arithmetic expression (+, -, *, /, parentheses) and returns the numeric result. Use this whenever the user asks for any kind of calculation or math.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        expression: {
          type: SchemaType.STRING,
          description: "A math expression to evaluate, e.g. '12 * (3 + 4)'",
        },
      },
      required: ["expression"],
    },
  },
];

const model = genAI.getGenerativeModel({
  model: "gemini-2.0-flash",
  systemInstruction:
    "You are a helpful assistant with access to a calculator tool. Use the tool for any arithmetic instead of computing it yourself.",
  tools: [{ functionDeclarations: tools }],
});

// ---- 2. Implement what the tool actually does ----
function runCalculator(expression) {
  // Only allow digits, operators, parentheses, decimal points, and whitespace.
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
  if (name === "calculator") {
    return runCalculator(args.expression);
  }
  return `Error: unknown tool "${name}"`;
}

// ---- 3. The agent loop: call the model, run tools if requested, repeat ----
const chat = model.startChat({ history: [] });

async function runAgent(userMessage) {
  let result = await chat.sendMessage(userMessage);

  while (true) {
    const calls = result.response.functionCalls();

    if (!calls || calls.length === 0) {
      // No tool call -> final answer
      return result.response.text();
    }

    const responses = [];
    for (const call of calls) {
      console.log(`\n[agent] using tool "${call.name}" with input:`, call.args);
      const output = executeTool(call.name, call.args);
      responses.push({
        functionResponse: { name: call.name, response: { result: output } },
      });
    }
    // send tool result(s) back so the model can form its final answer
    result = await chat.sendMessage(responses);
  }
}

// ---- 4. Simple CLI chat interface ----
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

console.log("AI Agent ready (running on Gemini, free tier). Type a message (or 'exit' to quit).");
console.log('Try: "What is 24 * 17, then add 100?"\n');

function chatLoop() {
  rl.question("You: ", async (input) => {
    if (input.trim().toLowerCase() === "exit") {
      rl.close();
      return;
    }
    try {
      const reply = await runAgent(input);
      console.log(`\nAgent: ${reply}\n`);
    } catch (err) {
      console.error("Error talking to the model:", err.message);
    }
    chatLoop();
  });
}

chatLoop();