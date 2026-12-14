
const $ = (id) => document.getElementById(id);

const form = $("composer");
const input = $("messageInput");
const chat = $("chat");
const sendBtn = $("sendBtn");
const statusDot = $("statusDot");
const statusText = document.querySelector(".status-line span:not(#statusDot)");

let busy = false;

function setStatus(text, color) {
  if (statusText) statusText.textContent = text;
  if (statusDot) statusDot.style.background = color;
}

function addMessage(text, who) {
  const item = document.createElement("div");
  item.className = `message ${who}`;
  item.textContent = text;
  chat.appendChild(item);
  chat.scrollTop = chat.scrollHeight;
  return item;
}

async function checkConnection() {
  setStatus("Verificando conexão...", "#eab308");

  try {
    const response = await fetch("/api/status", {
      cache: "no-store"
    });

    if (!response.ok) throw new Error("Servidor indisponível");

    const data = await response.json();

    if (data.ready) {
      setStatus("KAIROS conectado", "#22c55e");
    } else {
      setStatus("Servidor conectado • Gemini não configurado", "#eab308");
    }
  } catch (error) {
    setStatus("Não foi possível conectar ao servidor", "#ef4444");
  }
}

async function sendMessage(message) {
  if (busy || !message.trim()) return;

  busy = true;
  sendBtn.disabled = true;

  addMessage(message, "user");
  input.value = "";

  const loading = addMessage("KAIROS está pensando...", "assistant");

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ message })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || data.message || "Erro ao conversar com a IA.");
    }

    loading.textContent =
      data.reply || data.response || data.text || "A IA não retornou uma resposta.";
  } catch (error) {
    loading.textContent = "Erro: " + error.message;
  } finally {
    busy = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  sendMessage(input.value);
});

document.querySelectorAll("[data-prompt]").forEach((button) => {
  button.addEventListener("click", () => {
    sendMessage(button.dataset.prompt);
  });
});

$("settingsBtn")?.addEventListener("click", () => {
  $("settingsDialog")?.showModal();
});

$("clearMemory")?.addEventListener("click", () => {
  chat.innerHTML = "";
  localStorage.removeItem("kairos_history");
});

$("micBtn")?.addEventListener("click", () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert("Reconhecimento de voz não disponível neste navegador.");
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "pt-BR";
  recognition.onresult = (event) => {
    input.value = event.results[0][0].transcript;
  };
  recognition.start();
});

checkConnection();

