const backendUrlInput = document.getElementById("backendUrl");
const startBtn = document.getElementById("startBtn");
const endBtn = document.getElementById("endBtn");
const sendBtn = document.getElementById("sendBtn");
const messageInput = document.getElementById("messageInput");
const resultArea = document.getElementById("resultArea");
const statusBadge = document.getElementById("statusBadge");

const STORAGE_KEY = "deepseek_backend_url";

let chatActive = false;

// Restore saved backend URL
backendUrlInput.value = localStorage.getItem(STORAGE_KEY) || "";
backendUrlInput.addEventListener("change", () => {
  localStorage.setItem(STORAGE_KEY, backendUrlInput.value.trim());
});

function getBackendUrl() {
  const url = backendUrlInput.value.trim().replace(/\/+$/, "");
  if (!url) {
    alert("Please enter the backend URL first.");
    throw new Error("Backend URL missing");
  }
  return url;
}

function setStatus(text, className) {
  statusBadge.textContent = text;
  statusBadge.className = `status ${className}`;
}

function clearPlaceholder() {
  const placeholder = resultArea.querySelector(".placeholder");
  if (placeholder) placeholder.remove();
}

function addMessage(text, type) {
  clearPlaceholder();
  const el = document.createElement("div");
  el.className = `message ${type}`;
  el.textContent = text;
  resultArea.appendChild(el);
  resultArea.scrollTop = resultArea.scrollHeight;
  return el;
}

function setBusy(isBusy) {
  startBtn.disabled = isBusy || chatActive;
  endBtn.disabled = isBusy || !chatActive;
  sendBtn.disabled = isBusy || !chatActive;
  messageInput.disabled = isBusy || !chatActive;
  if (isBusy) setStatus("Working...", "busy");
  else setStatus(chatActive ? "Chat active" : "Idle", chatActive ? "active" : "idle");
}

async function apiPost(path, body) {
  const backendUrl = getBackendUrl();
  const res = await fetch(`${backendUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `Request failed (${res.status})`);
  }
  return data;
}

startBtn.addEventListener("click", async () => {
  try {
    setBusy(true);
    addMessage("Starting new chat...", "system");
    await apiPost("/start-chat");
    chatActive = true;
    addMessage("New chat started.", "system");
  } catch (err) {
    addMessage(`Error: ${err.message}`, "error");
  } finally {
    setBusy(false);
  }
});

endBtn.addEventListener("click", async () => {
  try {
    setBusy(true);
    await apiPost("/end-chat");
    chatActive = false;
    addMessage("Chat ended.", "system");
  } catch (err) {
    addMessage(`Error: ${err.message}`, "error");
  } finally {
    setBusy(false);
  }
});

async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text) return;
  try {
    setBusy(true);
    addMessage(text, "user");
    messageInput.value = "";
    const data = await apiPost("/send-message", { prompt: text });
    addMessage(data.response, "assistant");
  } catch (err) {
    addMessage(`Error: ${err.message}`, "error");
  } finally {
    setBusy(false);
  }
}

sendBtn.addEventListener("click", sendMessage);
messageInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !sendBtn.disabled) {
    sendMessage();
  }
});

setBusy(false);
