const housePanel = document.getElementById("house-panel");
const agentEmail = document.getElementById("agent-email");
const agentStatus = document.getElementById("agent-status");
const loginButton = document.getElementById("agent-login");
const agentLocal = document.getElementById("agent-local");
const switchButton = document.getElementById("agent-switch");
const switchHelp = document.getElementById("agent-switch-help");
let agentPoll;
let agentWorking = false;
let loginPending = false;

async function agentRequest(action = "agent") {
  const response = await fetch("/api/" + action, {
    method: action === "agent" ? "GET" : "POST",
    headers: { "X-Harvest-Panel": "1" },
  });
  if (!(response.headers.get("content-type") || "").includes("application/json")) {
    throw new Error("Abrí Harvest desde el servidor local para conectar ChatGPT.");
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

async function updateAgent() {
  clearTimeout(agentPoll);
  try {
    const { connected, email, busy } = await agentRequest();
    agentEmail.textContent = connected ? email || "Correo no disponible" : "Sin sesión";
    agentLocal.hidden = true;
    loginButton.hidden = connected;
    switchButton.hidden = !connected;
    if (!connected) showSwitchHelp(false);
    loginButton.disabled = busy || agentWorking;
    if (!agentWorking) {
      if (loginPending && busy) {
        agentStatus.textContent = "Completá el inicio de sesión en el navegador que abrió Codex.";
      } else if (connected) {
        agentStatus.textContent = "";
      } else if (loginPending) {
        agentStatus.textContent = "El inicio de sesión quedó pendiente. Intentá de nuevo.";
      } else {
        agentStatus.textContent = busy ? "Hay una operación en curso…" : "";
      }
      if (!busy) loginPending = false;
    }
    if (busy && !agentWorking && housePanel.open) {
      clearTimeout(agentPoll);
      agentPoll = setTimeout(updateAgent, 1500);
    }
  } catch (error) {
    agentEmail.textContent = "Sesión sin verificar";
    loginButton.hidden = switchButton.hidden = true;
    showSwitchHelp(false);
    agentLocal.hidden = location.origin === agentLocal.origin;
    agentStatus.textContent = error.message;
  }
}

function openHousePanel() {
  if (housePanel.open) return;
  housePanel.showModal();
  if (location.protocol === "file:") {
    agentLocal.hidden = false;
    agentEmail.textContent = "Sesión sin verificar";
    agentStatus.textContent = "Abrí la app local para conectar ChatGPT.";
  } else if (!agentWorking) {
    updateAgent();
  }
}

housePanel.addEventListener("close", () => clearTimeout(agentPoll));
window.addEventListener("focus", () => {
  if (housePanel.open && location.protocol !== "file:" && !agentWorking) updateAgent();
});

async function signIn() {
  clearTimeout(agentPoll);
  agentWorking = true;
  loginButton.disabled = true;
  agentStatus.textContent = "Abriendo ChatGPT…";
  let failure;
  try {
    await agentRequest("login");
    loginPending = true;
  } catch (error) {
    failure = error.message;
  } finally {
    agentWorking = false;
    await updateAgent();
    if (failure) agentStatus.textContent = failure;
  }
}

function showSwitchHelp(open) {
  switchHelp.hidden = !open;
  switchButton.setAttribute("aria-expanded", String(open));
}

loginButton.onclick = signIn;
switchButton.onclick = () => showSwitchHelp(switchHelp.hidden);

if (new URLSearchParams(location.search).get("house") === "1") openHousePanel();
