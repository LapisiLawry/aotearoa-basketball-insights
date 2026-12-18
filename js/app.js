import { initCourtflow } from "./courtflow.js";
import { initGovernance } from "./governance.js";
import { initCfoLens } from "./cfo_lens.js";
import { initFacilities } from "./facilities.js";
import { initOnesToWatch } from "./ones_to_watch.js";
import { initScrollProgress, syncMastheadHeight } from "./scrolly.js";

const TAB_IDS = ["courtflow", "governance", "cfo", "facilities", "watch"];

async function fetchOptionalJson(url) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function activateTab(tabId, controllers, scrollProgress) {
  const target = TAB_IDS.includes(tabId) ? tabId : "courtflow";
  document.body.dataset.surface = (target === "courtflow" || target === "watch") ? "dark" : "editorial";

  document.querySelectorAll(".tab-link").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.tab === target);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === `tab-${target}`);
  });

  controllers.courtflow?.setVisible(target === "courtflow");
  controllers.watch?.setVisible(target === "watch");
  window.scrollTo({ top: 0, behavior: "instant" });
  requestAnimationFrame(() => {
    controllers.scrolly?.[target]?.refresh();
    scrollProgress?.refresh();
  });
  if (window.location.hash !== `#${target}`) {
    history.replaceState(null, "", `#${target}`);
  }
}

function wireNavigation(controllers, scrollProgress, onEscape) {
  document.querySelectorAll(".tab-link").forEach((btn) => {
    btn.addEventListener("click", () => {
      activateTab(btn.dataset.tab, controllers, scrollProgress);
    });
  });

  window.addEventListener("keydown", (event) => {
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
      return;
    }
    const num = Number(event.key);
    if (num >= 1 && num <= TAB_IDS.length) {
      activateTab(TAB_IDS[num - 1], controllers, scrollProgress);
    } else if (event.key === "Escape") {
      onEscape();
    }
  });
}

async function bootstrap() {
  const [insightsData, salsNblData, tauihiData, courtflowData] = await Promise.all([
    fetchOptionalJson("data/bbnz_insights.json"),
    fetchOptionalJson("data/courtflow_nznbl.json"),
    fetchOptionalJson("data/courtflow_tauihi.json"),
    fetchOptionalJson("data/courtflow_nbl.json"),
  ]);
  const courtflowBundles = {
    sals_nbl: salsNblData,
    tauihi: tauihiData,
    anbl: courtflowData,
  };
  syncMastheadHeight(document.querySelector(".masthead"));
  const scrollProgress = initScrollProgress(document.getElementById("scroll-progress"));

  const modal = document.getElementById("dq-modal");
  const modalBody = document.getElementById("dq-modal-body");
  const closeModal = () => modal.classList.add("hidden");
  document.getElementById("dq-modal-close").addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });

  const openDqModal = (html) => {
    modalBody.innerHTML = html;
    modal.classList.remove("hidden");
  };

  const courtflowController = initCourtflow(
    document.getElementById("tab-courtflow"),
    courtflowBundles,
    openDqModal
  );
  const watchController = initOnesToWatch(
    document.getElementById("tab-watch"),
    courtflowBundles
  );
  const scrollyControllers = {
    governance: initGovernance(document.getElementById("tab-governance"), insightsData, courtflowBundles),
    cfo: initCfoLens(document.getElementById("tab-cfo"), insightsData),
    facilities: initFacilities(document.getElementById("tab-facilities"), insightsData),
  };
  const controllers = {
    courtflow: courtflowController,
    watch: watchController,
    scrolly: scrollyControllers,
  };

  wireNavigation(controllers, scrollProgress, () => {
    if (!modal.classList.contains("hidden")) {
      closeModal();
    } else {
      courtflowController.handleEscape();
    }
  });

  const initialHash = window.location.hash.replace("#", "");
  activateTab(
    TAB_IDS.includes(initialHash) ? initialHash : "courtflow",
    controllers,
    scrollProgress
  );
}

bootstrap();
