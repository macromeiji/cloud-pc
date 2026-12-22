const form = document.querySelector("#chat-form");
const input = document.querySelector("#message-input");
const messagesElement = document.querySelector("#messages");
const welcome = document.querySelector("#welcome");
const statusElement = document.querySelector("#model-status");
const statusText = document.querySelector("#status-text");
const sendButton = document.querySelector("#send-button");
const installButton = document.querySelector("#install-button");
const installHint = document.querySelector("#install-hint");
const installHintText = document.querySelector("#install-hint-text");

const conversation = [];
let installPrompt = null;
let busy = false;

function scrollToLatest() {
  const scroll = document.querySelector("#chat-scroll");
  scroll.scrollTo({ top: scroll.scrollHeight, behavior: "smooth" });
}

function appendMessage(role, text, options = {}) {
  const row = document.createElement("article");
  row.className = `message ${role}${options.error ? " error" : ""}${options.thinking ? " thinking" : ""}`;

  const avatar = document.createElement("span");
  avatar.className = "message-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = role === "user" ? "Y" : "M";

  const body = document.createElement("div");
  body.className = "message-body";
  if (options.thinking) {
    body.setAttribute("aria-label", "MiniCPM is thinking");
    body.innerHTML = '<span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>';
  } else {
    body.textContent = text;
  }

  row.append(avatar, body);
  messagesElement.append(row);
  scrollToLatest();
  return row;
}

function updateStatus(ready) {
  statusElement.classList.toggle("ready", ready);
  statusElement.classList.toggle("offline", !ready);
  statusText.textContent = ready ? "Model ready" : "Model offline";
}

async function checkHealth() {
  try {
    const response = await fetch("/health", { cache: "no-store" });
    updateStatus(response.ok);
  } catch {
    updateStatus(false);
  }
}

async function sendMessage(text) {
  if (busy) return;
  busy = true;
  sendButton.disabled = true;
  welcome.hidden = true;
  appendMessage("user", text);
  const thinking = appendMessage("assistant", "", { thinking: true });
  input.value = "";
  input.style.height = "auto";
  conversation.push({ role: "user", content: text });

  try {
    const response = await fetch("/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "MiniCPM5-1B",
        messages: conversation,
        max_tokens: 256,
        temperature: 0.7,
        chat_template_kwargs: { enable_thinking: false },
      }),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error?.message || `Request failed (${response.status})`);
    }
    const answer = result.choices?.[0]?.message?.content?.trim();
    if (!answer) throw new Error("The model returned an empty response. Try a shorter prompt.");

    thinking.querySelector(".message-body").textContent = answer;
    thinking.classList.remove("thinking");
    conversation.push({ role: "assistant", content: answer });
    updateStatus(true);
  } catch (error) {
    thinking.remove();
    conversation.pop();
    appendMessage("assistant", error.message || "Could not reach the model. Try again.", { error: true });
    updateStatus(false);
  } finally {
    busy = false;
    sendButton.disabled = false;
    input.focus({ preventScroll: true });
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (text) sendMessage(text);
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
});

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

document.querySelector("#clear-button").addEventListener("click", () => {
  if (busy) return;
  conversation.length = 0;
  messagesElement.replaceChildren();
  welcome.hidden = false;
  input.value = "";
  input.focus({ preventScroll: true });
});

document.querySelectorAll(".suggestion").forEach((button) => {
  button.addEventListener("click", () => {
    input.value = button.textContent;
    form.requestSubmit();
  });
});

document.querySelector("#hint-close").addEventListener("click", () => {
  installHint.hidden = true;
});

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (installPrompt) {
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    installButton.hidden = true;
    return;
  }

  installHintText.textContent = /iPhone|iPad|iPod/.test(navigator.userAgent)
    ? "In Safari, tap Share, then choose “Add to Home Screen” and tap Add."
    : "Use your browser menu and choose “Add to Home screen” or “Install app”.";
  installHint.hidden = false;
});

window.addEventListener("appinstalled", () => {
  installButton.hidden = true;
  installHint.hidden = true;
});

if (/iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone) {
  installButton.hidden = false;
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("Could not register the chat app service worker.", error);
    });
  });
}

checkHealth();
