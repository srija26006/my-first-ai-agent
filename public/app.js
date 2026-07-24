const messagesEl = document.getElementById("messages");
const traceEl = document.getElementById("trace");
const form = document.getElementById("chatForm");
const input = document.getElementById("input");
const resetBtn = document.getElementById("resetBtn");

function addMessage(role, text) {
  const wrap = document.createElement("div");
  wrap.className = `msg msg-${role}`;
  const icon = role === "user" ? "fa-user" : "fa-robot";
  wrap.innerHTML = `
    <div class="msg-avatar"><i class="fa-solid ${icon}"></i></div>
    <div class="msg-content">
      <div class="msg-role">${role}</div>
      <div class="msg-body"></div>
    </div>`;
  wrap.querySelector(".msg-body").textContent = text;
  messagesEl.appendChild(wrap);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return wrap;
}

function addTraceEntries(trace) {
  if (!trace || trace.length === 0) return;
  const empty = traceEl.querySelector(".trace-empty");
  if (empty) empty.remove();

  for (const entry of trace) {
    const div = document.createElement("div");
    div.className = "trace-entry";
    div.innerHTML = `
      <div class="trace-tool"><i class="fa-solid fa-wrench"></i> ${entry.tool}()</div>
      <div class="trace-line">input: <span>${JSON.stringify(entry.input)}</span></div>
      <div class="trace-line">output: <span>${entry.output}</span></div>
    `;
    traceEl.appendChild(div);
  }
  traceEl.scrollTop = traceEl.scrollHeight;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  addMessage("user", text);
  input.value = "";
  input.disabled = true;

  const thinking = document.createElement("div");
  thinking.className = "thinking";
  thinking.innerHTML = `<div class="typing-dots"><span></span><span></span><span></span></div> agent is thinking`;
  messagesEl.appendChild(thinking);
  messagesEl.scrollTop = messagesEl.scrollHeight;

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text }),
    });
    const data = await res.json();
    thinking.remove();

    if (!res.ok) {
      addMessage("agent", `Error: ${data.error || "something went wrong"}`);
    } else {
      addTraceEntries(data.trace);
      addMessage("agent", data.reply);
    }
  } catch (err) {
    thinking.remove();
    addMessage("agent", `Network error: ${err.message}`);
  } finally {
    input.disabled = false;
    input.focus();
  }
});

resetBtn.addEventListener("click", async () => {
  await fetch("/api/reset", { method: "POST" });
  messagesEl.innerHTML = `
    <div class="msg msg-agent">
      <div class="msg-avatar"><i class="fa-solid fa-robot"></i></div>
      <div class="msg-content">
        <div class="msg-role">agent</div>
        <div class="msg-body">Conversation cleared. Ask me something new.</div>
      </div>
    </div>`;
  traceEl.innerHTML = `<div class="trace-empty">No tool calls yet. This panel fills in the moment the model decides it needs a tool instead of answering directly.</div>`;
});