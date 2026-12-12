import { initSimulator } from "./simulator/simulator.js";
import { initCalibration } from "./simulator/calibration.js";
import { loadCalibration } from "./core/store.js";

const VIEWS = {
  record: "記録",
  sim: "流星シミュレーター",
  cal: "画面の明るさ校正",
};

const title = document.getElementById("viewTitle");
const status = document.getElementById("status");
const menuBtn = document.getElementById("menuBtn");
const backdrop = document.getElementById("menuBackdrop");
const darkWarn = document.getElementById("darkWarn");

const sim = initSimulator(document.getElementById("view-sim"));
const cal = initCalibration(document.getElementById("view-cal"), {
  onChanged() {
    sim.reloadCalibration();
    updateStatus();
  },
});

let current = "record";

function updateStatus() {
  if (current === "record") {
    status.textContent = "";
    return;
  }
  const c = loadCalibration();
  status.textContent = c ? `明るさ校正済み ${formatDate(c.date)}` : "明るさ未校正";
}

function formatDate(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${d.getMonth() + 1}/${d.getDate()}`;
}

function show(name) {
  for (const key of Object.keys(VIEWS)) {
    document.getElementById(`view-${key}`).hidden = key !== name;
  }
  current = name;
  title.textContent = VIEWS[name];
  for (const b of backdrop.querySelectorAll("[data-view]")) {
    b.classList.toggle("current", b.dataset.view === name);
  }
  if (name === "sim") sim.activate();
  else sim.deactivate();
  if (name === "cal") cal.activate();
  else cal.deactivate();
  updateStatus();
}

function openMenu() {
  backdrop.hidden = false;
  menuBtn.setAttribute("aria-expanded", "true");
}
function closeMenu() {
  backdrop.hidden = true;
  menuBtn.setAttribute("aria-expanded", "false");
}

menuBtn.addEventListener("click", () => (backdrop.hidden ? openMenu() : closeMenu()));
backdrop.addEventListener("click", (e) => {
  if (e.target === backdrop) closeMenu();
});

for (const b of backdrop.querySelectorAll("[data-view]")) {
  b.addEventListener("click", () => {
    closeMenu();
    const view = b.dataset.view;
    if (view === "sim" && current !== "sim") {
      // 暗順応が失われることを先に伝える
      darkWarn.showModal();
      return;
    }
    show(view);
  });
}

document.getElementById("warnBack").addEventListener("click", () => darkWarn.close());
document.getElementById("warnOpen").addEventListener("click", () => {
  darkWarn.close();
  show("sim");
});

show("record");

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
