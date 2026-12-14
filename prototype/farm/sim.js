// Show the local simulator's state on the map: date, money and which plots carry ripe fruit.
const simDate = document.getElementById("sim-date");
const simCapital = document.getElementById("sim-capital");
const simExports = document.getElementById("sim-exports");
const simActions = document.getElementById("sim-actions");
const simAdvance = document.getElementById("sim-advance");
const simReset = document.getElementById("sim-reset");
const simStatus = document.getElementById("sim-status");
let simRunning = true;
const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");

async function simRequest(action) {
  const response = await fetch("/api/sim" + (action ? "/" + action : ""), {
    method: action ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: action ? JSON.stringify({ days: 1 }) : undefined,
  });
  if (!(response.headers.get("content-type") || "").includes("application/json"))
    throw new Error("Open Harvest from the local server to follow the simulation.");
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

// Apply a snapshot. Returns true when a field changed and the map must be painted again.
function showSnapshot(s) {
  simDate.textContent = `Year ${Math.floor(s.day / 365) + 1} · Day ${(s.day % 365) + 1} · 07:00`;
  simCapital.textContent = usd(s.capital_usd);
  simExports.textContent = `${usd(s.exports_paid_usd)} / ${usd(s.goal_usd)}`;
  simStatus.textContent = s.status === "running" ? "" : `Run ended on day ${s.ended_day}: ${s.end_reason}`;
  simRunning = s.status === "running";
  simAdvance.disabled = !simRunning;
  let changed = false;
  for (const field of Object.keys(PLOT_ID)) {
    const plot = s.plots.find((p) => p.id === PLOT_ID[field]);
    if (!plot || plot.crop !== PLOT_CROP[field]) {
      console.warn(`Simulator plot ${PLOT_ID[field]} is not the ${PLOT_CROP[field]} field.`);
      continue;
    }
    const ripe = plot.ready_kg > 0;
    if (fruiting[field] !== ripe) {
      fruiting[field] = ripe;
      changed = true;
    }
  }
  return changed;
}

// Called by camera.js before the first paint, so the map opens on the simulator's state.
window.loadSimulation = async () => {
  if (location.protocol === "file:") return;
  try {
    showSnapshot(await simRequest());
    simActions.hidden = false;
  } catch (error) {
    simStatus.textContent = error.message;
  }
};

async function simulate(action) {
  simAdvance.disabled = simReset.disabled = true;
  try {
    const snapshot = await simRequest(action);
    if (showSnapshot(snapshot)) await window.repaintFarm();
  } catch (error) {
    simStatus.textContent = error.message;
  } finally {
    simReset.disabled = false;
    simAdvance.disabled = !simRunning;
  }
}

simAdvance.onclick = () => simulate("advance");
simReset.onclick = () => simulate("reset");
