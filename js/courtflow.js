const DEFAULT_THEME = {
  base: "#09090b",
  tint1: "rgba(228, 228, 231, 0.14)",
  tint2: "rgba(161, 161, 170, 0.11)",
  tint3: "rgba(217, 93, 36, 0.08)",
  accent: "#e4e4e7",
};

export function mapSeasonAcrossLeagues(prevSeason, nextLeague, nextData) {
  const nextSeasons = nextData?.meta?.seasons || [];
  if (nextLeague === "anbl") {
    const mapped = prevSeason === "2026"
      ? "2026-27"
      : prevSeason === "2025"
        ? "2025-26"
        : prevSeason === "2024"
          ? "2024-25"
          : null;
    if (mapped && nextSeasons.includes(mapped)) return mapped;
    return nextSeasons[nextSeasons.length - 1] || nextData?.meta?.default_season || "2026-27";
  }
  const yearMatch = String(prevSeason || "").match(/^(20\d\d)/);
  const mapped = yearMatch ? yearMatch[1] : null;
  if (mapped && nextSeasons.includes(mapped)) return mapped;
  return nextSeasons[nextSeasons.length - 1] || nextData?.meta?.default_season || "2026";
}

const NZB_THEME = {
  base: "#0a1114",
  tint1: "rgba(94, 234, 212, 0.24)",
  tint2: "rgba(212, 212, 216, 0.16)",
  tint3: "rgba(21, 52, 62, 0.36)",
  accent: "#5eead4",
};

function hexToRgba(hex, alpha) {
  const clean = (hex || "#e4e4e7").replace("#", "");
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean.padEnd(6, "0");
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function shortBubbleName(fullName) {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  const suffixes = new Set(["II", "III", "IV", "JR", "JR.", "SR", "SR."]);
  const last = parts[parts.length - 1];
  if (suffixes.has(last.toUpperCase()) && parts.length >= 2) {
    return `${parts[parts.length - 2]} ${last}`;
  }
  return last;
}

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function layoutPositions(count, mode) {
  const coords = [];
  if (mode === "teams") {
    let spots = [
      [50, 22], [24, 28], [76, 28],
      [15, 53], [38, 50], [62, 50], [85, 53],
      [27, 79], [50, 81], [73, 79],
    ];
    if (count === 11) {
      spots = [
        [26, 21], [50, 19], [74, 21],
        [14, 50], [38, 49], [62, 49], [86, 50],
        [18, 80], [40, 80], [60, 80], [82, 80],
      ];
    } else if (count >= 12) {
      spots = [
        [18, 21], [40, 20], [60, 20], [82, 21],
        [14, 50], [38, 50], [62, 50], [86, 50],
        [18, 80], [40, 80], [60, 80], [82, 80],
      ];
    }
    for (let i = 0; i < count; i++) {
      const s = spots[i % spots.length];
      coords.push({ xPct: s[0], yPct: s[1] });
    }
    return coords;
  }

  const innerCount = Math.min(5, Math.ceil(count * 0.36));
  const outerCount = Math.max(0, count - innerCount);
  for (let i = 0; i < innerCount; i++) {
    const angle = (i / innerCount) * Math.PI * 2 - Math.PI / 2;
    coords.push({
      xPct: 50 + Math.cos(angle) * 20,
      yPct: 50 + Math.sin(angle) * 19,
    });
  }
  for (let i = 0; i < outerCount; i++) {
    const angle = (i / outerCount) * Math.PI * 2 - Math.PI / 2 + 0.25;
    coords.push({
      xPct: 50 + Math.cos(angle) * 38,
      yPct: 50 + Math.sin(angle) * 35,
    });
  }
  return coords;
}

function renderHalfCourtSvg(shots, accentHex) {
  const markers = shots.map((s) => {
    const cx = Number(s.x);
    const cy = Number(s.y);
    if (s.pts === 3) {
      return `<polygon points="${cx},${cy - 1.9} ${cx + 1.9},${cy} ${cx},${cy + 1.9} ${cx - 1.9},${cy}" fill="#d95d24" fill-opacity="0.95" stroke="#09090b" stroke-width="0.45" />`;
    }
    return `<circle cx="${cx}" cy="${cy}" r="1.55" fill="${accentHex}" fill-opacity="0.92" stroke="#09090b" stroke-width="0.45" />`;
  }).join("");

  return `
    <svg class="half-court-svg" viewBox="0 0 100 100" aria-label="Assisted Shot Origins">
      <rect x="2" y="2" width="96" height="96" rx="1" fill="#09090b" stroke="#3f3f46" stroke-width="0.7" />
      <rect x="33" y="2" width="34" height="36" fill="rgba(255,255,255,0.03)" stroke="#3f3f46" stroke-width="0.6" />
      <circle cx="50" cy="38" r="11" fill="none" stroke="#3f3f46" stroke-width="0.6" />
      <line x1="9" y1="2" x2="9" y2="27" stroke="#3f3f46" stroke-width="0.6" />
      <line x1="91" y1="2" x2="91" y2="27" stroke="#3f3f46" stroke-width="0.6" />
      <path d="M 9 27 A 42 42 0 0 0 91 27" fill="none" stroke="#3f3f46" stroke-width="0.6" />
      <circle cx="50" cy="7" r="2.2" fill="none" stroke="#d95d24" stroke-width="0.9" />
      <line x1="43" y1="4" x2="57" y2="4" stroke="#e4e4e7" stroke-width="0.9" />
      ${markers}
    </svg>
  `;
}

export function initCourtflow(container, datasets, openDqModal) {
  const leagueMap = (datasets && ("sals_nbl" in datasets || "tauihi" in datasets || "anbl" in datasets))
    ? datasets
    : { sals_nbl: null, tauihi: null, anbl: datasets };
  const initialLeague = leagueMap.sals_nbl ? "sals_nbl" : (leagueMap.tauihi ? "tauihi" : "anbl");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const state = {
    mode: "IDLE",
    league: initialLeague,
    season: (leagueMap[initialLeague] || leagueMap.anbl)?.meta?.default_season || "2026",
    kiwiOnly: false,
    teamCode: null,
    playerId: null,
    direction: "given",
    isolatedPartnerId: null,
    inspectorTab: "network",
    visible: true,
    rafId: null,
    lastFrameMs: 0,
    mouseNormX: 0,
    mouseNormY: 0,
    bubbleNodes: [],
    arcElements: [],
  };

  function getData() {
    return leagueMap[state.league] || leagueMap.sals_nbl || leagueMap.tauihi || leagueMap.anbl;
  }

  container.innerHTML = `
    <div class="section-header">
      <div>
        <p id="cf-eyebrow" class="eyebrow">Sal's NBL public match statistics (2025 &amp; 2026 seasons)</p>
        <h2>Courtflow: who's setting up who</h2>
        <p class="lead">
          Pick a club to see how their assists flow and where every assisted shot comes from.
          Starts on Sal's NBL (11 NZ men's clubs), or switch to Tauihi (5 NZ women's clubs) or the Australian NBL Breakers view.
        </p>
      </div>
      <div class="league-switch" role="tablist" aria-label="League selector">
        <button class="league-btn ${state.league === "sals_nbl" ? "is-active" : ""}" data-league="sals_nbl" type="button" ${leagueMap.sals_nbl ? "" : "disabled"}>Sal's NBL (Men)</button>
        <button class="league-btn ${state.league === "tauihi" ? "is-active" : ""}" data-league="tauihi" type="button" ${leagueMap.tauihi ? "" : "disabled"}>Tauihi (Women)</button>
        <button class="league-btn ${state.league === "anbl" ? "is-active" : ""}" data-league="anbl" type="button" ${leagueMap.anbl ? "" : "disabled"}>NBL (Breakers)</button>
      </div>
    </div>

    <div id="cf-layout" class="courtflow-layout is-wide">
      <div id="cf-stage" class="cloud-stage">
        <div class="cloud-layer">
          <div class="cloud-orb cloud-orb-1"></div>
          <div class="cloud-orb cloud-orb-2"></div>
          <div class="cloud-orb cloud-orb-3"></div>
        </div>
        <svg class="court-watermark" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect x="40" y="30" width="920" height="500" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1.5" />
          <line x1="500" y1="30" x2="500" y2="530" stroke="rgba(255,255,255,0.05)" stroke-width="1.5" />
          <circle cx="500" cy="280" r="88" fill="none" stroke="rgba(255,255,255,0.055)" stroke-width="1.5" />
          <path d="M 40 120 L 140 120 A 185 185 0 0 1 140 440 L 40 440" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1.5" />
          <path d="M 960 120 L 860 120 A 185 185 0 0 0 860 440 L 960 440" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1.5" />
        </svg>
        <div id="cf-hud" class="stage-hud"></div>
        <div id="cf-arena" class="stage-arena">
          <svg id="cf-svg" class="assist-svg"></svg>
          <div id="cf-bubbles" class="bubble-layer"></div>
          <svg id="cf-pill-svg" class="assist-pill-svg"></svg>
        </div>
      </div>
      <aside id="cf-inspector" class="inspector-card" style="display:none;"></aside>
    </div>
  `;

  const layoutEl = container.querySelector("#cf-layout");
  const stageEl = container.querySelector("#cf-stage");
  const hudEl = container.querySelector("#cf-hud");
  const arenaEl = container.querySelector("#cf-arena");
  const svgEl = container.querySelector("#cf-svg");
  const pillSvgEl = container.querySelector("#cf-pill-svg");
  const bubblesEl = container.querySelector("#cf-bubbles");
  const inspectorEl = container.querySelector("#cf-inspector");

  arenaEl.addEventListener("mousemove", (event) => {
    const r = arenaEl.getBoundingClientRect();
    if (!r.width || !r.height) return;
    state.mouseNormX = ((event.clientX - r.left) / r.width - 0.5) * 2;
    state.mouseNormY = ((event.clientY - r.top) / r.height - 0.5) * 2;
  });

  function setAtmosphere(team) {
    if (!team) {
      stageEl.style.setProperty("--canvas-base", DEFAULT_THEME.base);
      stageEl.style.setProperty("--canvas-tint-1", DEFAULT_THEME.tint1);
      stageEl.style.setProperty("--canvas-tint-2", DEFAULT_THEME.tint2);
      stageEl.style.setProperty("--canvas-tint-3", DEFAULT_THEME.tint3);
      stageEl.style.setProperty("--canvas-accent", DEFAULT_THEME.accent);
      return;
    }
    if (team.code === "NZB") {
      stageEl.style.setProperty("--canvas-base", NZB_THEME.base);
      stageEl.style.setProperty("--canvas-tint-1", NZB_THEME.tint1);
      stageEl.style.setProperty("--canvas-tint-2", NZB_THEME.tint2);
      stageEl.style.setProperty("--canvas-tint-3", NZB_THEME.tint3);
      stageEl.style.setProperty("--canvas-accent", NZB_THEME.accent);
      return;
    }
    stageEl.style.setProperty("--canvas-base", team.canvas_bg_soft || "#121216");
    stageEl.style.setProperty("--canvas-tint-1", hexToRgba(team.accent_hex, 0.28));
    stageEl.style.setProperty("--canvas-tint-2", hexToRgba(team.primary_hex, 0.36));
    stageEl.style.setProperty("--canvas-tint-3", hexToRgba(team.glow_hex, 0.18));
    stageEl.style.setProperty("--canvas-accent", team.glow_hex || team.accent_hex);
  }

  function getTeamMap() {
    const map = new Map();
    for (const t of getData()?.teams || []) map.set(t.code, t);
    return map;
  }

  function getTeamSeasonData(code) {
    return getData()?.by_season?.[state.season]?.teams?.[code] || null;
  }

  container.querySelectorAll(".league-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.league;
      if (!leagueMap[next] || state.league === next) return;
      const prevSeason = state.season;
      state.league = next;
      state.season = mapSeasonAcrossLeagues(prevSeason, next, getData());
      state.teamCode = null;
      state.playerId = null;
      state.isolatedPartnerId = null;
      state.kiwiOnly = false;
      state.mode = state.mode === "IDLE" ? "IDLE" : "TEAM_SELECT";
      setAtmosphere(null);
      container.querySelectorAll(".league-btn").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.league === state.league);
      });
      renderStage();
    });
  });

  function getActiveEdgesForPlayer(teamSeason, playerId) {
    const edges = teamSeason?.edges || [];
    return edges.filter((e) => {
      if (state.isolatedPartnerId) {
        const matchesPair = (
          (e.from === playerId && e.to === state.isolatedPartnerId) ||
          (e.to === playerId && e.from === state.isolatedPartnerId)
        );
        if (!matchesPair) return false;
      }
      if (state.direction === "given") return e.from === playerId;
      if (state.direction === "received") return e.to === playerId;
      return e.from === playerId || e.to === playerId;
    });
  }

  function stopMotionLoop() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function computeNodeGeometry(dt, elapsedSec) {
    const rect = arenaEl.getBoundingClientRect();
    const w = rect.width || 900;
    const h = rect.height || 545;
    const reduce = reducedMotionQuery.matches;

    const stiffness = 140;
    const damping = 18;

    for (const node of state.bubbleNodes) {
      const targetX = (node.xPct / 100) * w;
      const targetY = (node.yPct / 100) * h;

      if (reduce) {
        node.curX = targetX;
        node.curY = targetY;
      } else {
        const ax = (targetX - node.springX) * stiffness - node.vx * damping;
        const ay = (targetY - node.springY) * stiffness - node.vy * damping;
        node.vx += ax * dt;
        node.vy += ay * dt;
        node.springX += node.vx * dt;
        node.springY += node.vy * dt;

        const floatX = Math.sin(elapsedSec * node.freqX + node.phase) * node.ampX;
        const floatY = Math.cos(elapsedSec * node.freqY + node.phase * 1.3) * node.ampY;
        const parallaxX = state.mouseNormX * node.parallax;
        const parallaxY = state.mouseNormY * node.parallax;

        node.curX = node.springX + floatX + parallaxX;
        node.curY = node.springY + floatY + parallaxY;
      }

      const half = node.size / 2;
      node.el.style.transform = `translate3d(${(node.curX - half).toFixed(1)}px, ${(node.curY - half).toFixed(1)}px, 0)`;
    }
  }

  function updateArcPaths() {
    if (!state.arcElements.length) return;
    const posById = new Map();
    for (const node of state.bubbleNodes) {
      posById.set(node.id, { x: node.curX, y: node.curY });
    }
    for (const item of state.arcElements) {
      const a = posById.get(item.from);
      const b = posById.get(item.to);
      if (!a || !b) continue;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const cx = mx - dy * 0.21;
      const cy = my + dx * 0.21;
      const d = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      item.pathEl.setAttribute("d", d);
      const lx = 0.25 * a.x + 0.5 * cx + 0.25 * b.x;
      const ly = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
      item.pillCircle.setAttribute("cx", lx.toFixed(1));
      item.pillCircle.setAttribute("cy", ly.toFixed(1));
      item.pillText.setAttribute("x", lx.toFixed(1));
      item.pillText.setAttribute("y", (ly + 3.5).toFixed(1));
    }
  }

  function startMotionLoop() {
    stopMotionLoop();
    if (window.innerWidth <= 680) {
      bubblesEl.classList.add("is-grid-fallback");
      for (const node of state.bubbleNodes) {
        node.el.style.transform = "";
      }
      svgEl.innerHTML = "";
      pillSvgEl.innerHTML = "";
      return;
    }
    bubblesEl.classList.remove("is-grid-fallback");
    if (!state.visible || document.hidden || !state.bubbleNodes.length) return;

    const originTime = performance.now();
    state.lastFrameMs = originTime;
    const step = (now) => {
      if (!state.visible || document.hidden) {
        state.rafId = null;
        return;
      }
      const dt = Math.min(0.04, Math.max(0.008, (now - state.lastFrameMs) / 1000));
      state.lastFrameMs = now;
      const elapsedSec = (now - originTime) / 1000;
      computeNodeGeometry(dt, elapsedSec);
      if (state.mode === "PLAYER_FOCUSED") {
        updateArcPaths();
      }
      if (!reducedMotionQuery.matches) {
        state.rafId = requestAnimationFrame(step);
      }
    };
    computeNodeGeometry(0.016, 0);
    if (state.mode === "PLAYER_FOCUSED") {
      updateArcPaths();
    }
    if (!reducedMotionQuery.matches) {
      state.rafId = requestAnimationFrame(step);
    }
  }

  function buildAssistArcs() {
    svgEl.innerHTML = "";
    pillSvgEl.innerHTML = "";
    state.arcElements = [];

    const teamSeason = getTeamSeasonData(state.teamCode);
    if (!teamSeason || !state.playerId || window.innerWidth <= 680) return;

    const team = getTeamMap().get(state.teamCode);
    const glow = team?.code === "NZB" ? NZB_THEME.accent : (team?.glow_hex || "#d95d24");
    const edges = getActiveEdgesForPlayer(teamSeason, state.playerId);
    const maxCount = Math.max(1, ...edges.map((e) => e.count));
    const reduce = reducedMotionQuery.matches;

    const posById = new Map();
    for (const node of state.bubbleNodes) {
      posById.set(node.id, { x: node.curX, y: node.curY });
    }

    const ns = "http://www.w3.org/2000/svg";
    edges.forEach((edge, idx) => {
      const a = posById.get(edge.from);
      const b = posById.get(edge.to);
      if (!a || !b) return;

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const cx = mx - dy * 0.21;
      const cy = my + dx * 0.21;
      const d = `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      const width = 1.6 + (edge.count / maxCount) * 5.0;

      const pathEl = document.createElementNS(ns, "path");
      pathEl.setAttribute("class", "assist-edge-path");
      pathEl.setAttribute("d", d);
      pathEl.setAttribute("stroke", glow);
      pathEl.setAttribute("stroke-opacity", "0.78");
      pathEl.setAttribute("stroke-width", width.toFixed(1));
      svgEl.appendChild(pathEl);

      if (!reduce) {
        const len = Math.ceil(pathEl.getTotalLength() || 360);
        pathEl.style.strokeDasharray = `${len}`;
        pathEl.style.strokeDashoffset = `${len}`;
        pathEl.style.transitionDelay = `${idx * 35}ms`;
        requestAnimationFrame(() => {
          pathEl.style.strokeDashoffset = "0";
          setTimeout(() => {
            pathEl.style.strokeDasharray = "none";
          }, 720 + idx * 35);
        });
      }

      const lx = 0.25 * a.x + 0.5 * cx + 0.25 * b.x;
      const ly = 0.25 * a.y + 0.5 * cy + 0.25 * b.y;
      const pillCircle = document.createElementNS(ns, "circle");
      pillCircle.setAttribute("cx", lx.toFixed(1));
      pillCircle.setAttribute("cy", ly.toFixed(1));
      pillCircle.setAttribute("r", "11");
      pillCircle.setAttribute("fill", "#09090b");
      pillCircle.setAttribute("fill-opacity", "0.94");
      pillCircle.setAttribute("stroke", glow);
      pillCircle.setAttribute("stroke-width", "1.35");

      const pillText = document.createElementNS(ns, "text");
      pillText.setAttribute("x", lx.toFixed(1));
      pillText.setAttribute("y", (ly + 3.5).toFixed(1));
      pillText.setAttribute("text-anchor", "middle");
      pillText.setAttribute("font-size", "10");
      pillText.setAttribute("font-family", "var(--font-mono)");
      pillText.setAttribute("font-weight", "600");
      pillText.setAttribute("fill", "#ffffff");
      pillText.textContent = String(edge.count);

      pillSvgEl.appendChild(pillCircle);
      pillSvgEl.appendChild(pillText);
      state.arcElements.push({ from: edge.from, to: edge.to, pathEl, pillCircle, pillText });
    });
  }

  function updatePlayerSelectionVisuals() {
    const teamSeason = getTeamSeasonData(state.teamCode);
    const connectedIds = new Set();
    if (state.mode === "PLAYER_FOCUSED" && state.playerId && teamSeason) {
      connectedIds.add(state.playerId);
      for (const e of getActiveEdgesForPlayer(teamSeason, state.playerId)) {
        connectedIds.add(e.from);
        connectedIds.add(e.to);
      }
    }
    for (const node of state.bubbleNodes) {
      node.el.classList.toggle("is-selected", state.playerId === node.id);
      const shouldDim = (
        (state.mode === "PLAYER_FOCUSED" && !connectedIds.has(node.id)) ||
        (state.mode === "TEAM_ACTIVE" && state.kiwiOnly && !node.isKiwi)
      );
      node.el.classList.toggle("is-dimmed", shouldDim);
    }
    buildAssistArcs();
    renderInspector();
  }

  function renderHud() {
    const d = getData();
    const seasons = d?.meta?.seasons || [];
    const seasonButtons = seasons.map((s) => `
      <button class="hud-btn ${s === state.season ? "is-active" : ""}" data-season="${s}" type="button">${s}</button>
    `).join("");

    const backBtn = (state.mode === "TEAM_ACTIVE" || state.mode === "PLAYER_FOCUSED")
      ? `<button id="cf-back-btn" class="hud-btn" type="button">&larr; All Clubs</button>`
      : "";

    const eyebrowEl = container.querySelector("#cf-eyebrow");
    if (eyebrowEl) {
      eyebrowEl.textContent = state.league === "sals_nbl"
        ? "Sal's NBL public match statistics (2025 & 2026 seasons)"
        : state.league === "tauihi"
          ? "G.J. Gardner Homes Tauihi public match statistics (2024 to 2026)"
          : "Australian NBL play-by-play (NZ Breakers spotlight)";
    }

    hudEl.innerHTML = `
      <div class="hud-group">
        ${backBtn}
        ${state.mode !== "IDLE" ? seasonButtons : ""}
      </div>
      <div class="hud-group">
        ${state.mode !== "IDLE" && state.league === "anbl" ? `
          <button id="cf-kiwi-btn" class="hud-btn ${state.kiwiOnly ? "is-active" : ""}" type="button">
            Kiwi Spotlight
          </button>
        ` : ""}
        <button id="cf-dq-btn" class="hud-btn" type="button">DQ Proof</button>
      </div>
    `;

    hudEl.querySelectorAll("[data-season]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.season = btn.dataset.season;
        state.isolatedPartnerId = null;
        if (state.mode === "PLAYER_FOCUSED") {
          const ts = getTeamSeasonData(state.teamCode);
          if (!ts?.players?.some((p) => p.id === state.playerId)) {
            state.playerId = null;
            state.mode = "TEAM_ACTIVE";
          }
        }
        renderStage();
      });
    });

    const back = hudEl.querySelector("#cf-back-btn");
    if (back) {
      back.addEventListener("click", () => {
        state.teamCode = null;
        state.playerId = null;
        state.isolatedPartnerId = null;
        state.mode = "TEAM_SELECT";
        setAtmosphere(null);
        renderStage();
      });
    }

    const kiwiBtn = hudEl.querySelector("#cf-kiwi-btn");
    if (kiwiBtn) {
      kiwiBtn.addEventListener("click", () => {
        state.kiwiOnly = !state.kiwiOnly;
        if (state.mode === "TEAM_ACTIVE" || state.mode === "PLAYER_FOCUSED") {
          updatePlayerSelectionVisuals();
          renderHud();
        } else {
          renderStage();
        }
      });
    }

    hudEl.querySelector("#cf-dq-btn").addEventListener("click", showDqModal);
  }

  function showDqModal() {
    const d = getData();
    if (!d?.meta?.data_quality) {
      openDqModal(`<p class="plate-sub">Courtflow JSON has not been generated yet.</p>`);
      return;
    }
    const dq = d.meta.data_quality;
    const failedChecksums = (dq.checksums_run || 0) - (dq.checksums_passed || 0);
    const rows = dq.by_season.map((r) => `
      <tr>
        <td><b>${escapeHtml(r.season)}</b></td>
        <td>${escapeHtml(r.source)}</td>
        <td class="num">${r.games}</td>
        <td class="num">${r.events.toLocaleString()}</td>
        <td class="num">${r.assist_linkage_pct}%</td>
        <td class="num">${r.box_assist_coverage_pct ?? r.assist_linkage_pct}%</td>
        <td class="num">${r.checksums_passed ?? r.games}/${r.checksums_run ?? r.games}</td>
        <td class="num">${r.valid_shot_coords_pct}%</td>
      </tr>
    `).join("");

    const sourceNote = (state.league === "sals_nbl" || state.league === "tauihi")
      ? `${state.league === "tauihi" ? "G.J. Gardner Homes Tauihi (Women's NBL)" : "Sal's NBL (Men's NBL)"} aggregates public match statistics where every made field-goal assist links explicitly to its shooter (${failedChecksums} box-vs-final discrepancy across ${dq.checksums_run} games; free-throw assists tracked separately).`
      : `FG-Assist Link % measures made field-goal assist events paired to a teammate scorer (free-throw assists like 746 rows in 2025-26 are tracked separately so shot origins stay clean). Pipeline checksums also caught ${failedChecksums} upstream box-vs-final score discrepancies across ${dq.checksums_run} games (for example, NZB vs CNS 2023: box 98 vs official final 99).`;

    openDqModal(`
      <p style="font-size:0.84rem;color:var(--silver-muted);margin-top:0;">${sourceNote}</p>
      <table class="dark-table">
        <thead>
          <tr>
            <th>Season</th><th>Source</th><th class="num">Games</th><th class="num">Events</th>
            <th class="num">FG Link %</th><th class="num">Box AST %</th>
            <th class="num">Checksums</th><th class="num">Shot XY</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `);
  }

  function renderInspector() {
    if (state.mode !== "TEAM_ACTIVE" && state.mode !== "PLAYER_FOCUSED") {
      layoutEl.classList.add("is-wide");
      inspectorEl.style.display = "none";
      return;
    }

    layoutEl.classList.remove("is-wide");
    inspectorEl.style.display = "flex";
    const team = getTeamMap().get(state.teamCode);
    const teamSeason = getTeamSeasonData(state.teamCode);

    if (!teamSeason) {
      inspectorEl.innerHTML = `<h3>${escapeHtml(team?.name)}</h3><p style="color:var(--silver-muted);">No games recorded in ${escapeHtml(state.season)}.</p>`;
      return;
    }

    if (!state.playerId) {
      const featured = state.league === "anbl"
        ? teamSeason.players.filter((p) => p.is_kiwi).slice(0, 4)
        : teamSeason.players.slice().sort((a, b) => b.ast_given_linked - a.ast_given_linked).slice(0, 5);
      const listTitle = state.league === "anbl" ? "NZ Pathway Players" : "Top Club Playmakers";
      const seasonLabel = (state.league === "anbl" && state.season === "2026-27")
        ? `${state.season} (to 6 Dec 2026)`
        : state.season;
      inspectorEl.innerHTML = `
        <div>
          <p class="eyebrow">${escapeHtml(seasonLabel)} · ${escapeHtml(team?.city)}</p>
          <h3 style="margin:0;font-family:var(--font-display);font-size:1.55rem;text-transform:uppercase;">${escapeHtml(team?.name)}</h3>
          <p style="margin:0.25rem 0 0;font-size:0.82rem;color:var(--silver-muted);">Click any player bubble to trace assist edges and shot origins.</p>
        </div>
        <div class="inspector-kpis">
          <div class="mini-kpi"><span>Record</span><strong>${teamSeason.wins}-${teamSeason.losses}</strong></div>
          <div class="mini-kpi"><span>Games</span><strong>${teamSeason.games}</strong></div>
          <div class="mini-kpi"><span>Linked AST</span><strong>${teamSeason.total_linked_assists}</strong></div>
        </div>
        <div>
          <p class="eyebrow">${listTitle}</p>
          <div class="edge-list">
            ${featured.length ? featured.map((p) => `
              <button class="edge-row" data-pick-player="${escapeHtml(p.id)}" type="button">
                <span>#${escapeHtml(p.jersey || "-")} ${escapeHtml(p.name)}</span>
                <span class="tag tag-dark">${p.ast_given_linked} AST</span>
              </button>
            `).join("") : `<p style="font-size:0.8rem;color:var(--silver-muted);">Select any player orb on court.</p>`}
          </div>
        </div>
      `;
      inspectorEl.querySelectorAll("[data-pick-player]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.playerId = btn.dataset.pickPlayer;
          state.mode = "PLAYER_FOCUSED";
          updatePlayerSelectionVisuals();
        });
      });
      return;
    }

    const playerById = new Map(teamSeason.players.map((p) => [p.id, p]));
    const focus = playerById.get(state.playerId);
    const allEdges = getActiveEdgesForPlayer(teamSeason, state.playerId)
      .slice()
      .sort((a, b) => b.count - a.count);

    const allShots = [];
    for (const e of allEdges) {
      for (const s of e.shots || []) allShots.push(s);
    }

    const edgeRows = allEdges.map((e) => {
      const isPasser = e.from === state.playerId;
      const partnerId = isPasser ? e.to : e.from;
      const partner = playerById.get(partnerId);
      const arrow = isPasser ? "&rarr;" : "&larr;";
      const activeCls = state.isolatedPartnerId === partnerId ? "is-active" : "";
      return `
        <button class="edge-row ${activeCls}" data-partner="${escapeHtml(partnerId)}" type="button">
          <span>${arrow} ${escapeHtml(partner?.name || partnerId)}</span>
          <span style="font-family:var(--font-mono);font-size:0.74rem;"><b>${e.count}</b> ast · ${e.pts_generated} pts</span>
        </button>
      `;
    }).join("");

    const tableRows = allEdges.map((e) => {
      const passer = playerById.get(e.from)?.name || e.from;
      const scorer = playerById.get(e.to)?.name || e.to;
      return `
        <tr>
          <td>${escapeHtml(shortBubbleName(passer))} &rarr; ${escapeHtml(shortBubbleName(scorer))}</td>
          <td class="num">${e.count}</td>
          <td class="num">${e.two_pt}</td>
          <td class="num">${e.three_pt}</td>
          <td class="num">${e.pts_generated}</td>
        </tr>
      `;
    }).join("");

    const accentHex = team?.code === "NZB" ? NZB_THEME.accent : (team?.glow_hex || "#e4e4e7");

    const seasonNote = (state.league === "anbl" && state.season === "2026-27")
      ? `${state.season} (to 6 Dec 2026)`
      : state.season;

    inspectorEl.innerHTML = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
          <p class="eyebrow">#${escapeHtml(focus?.jersey || "-")} · ${escapeHtml(focus?.position || "NBL")}</p>
          ${state.league === "anbl" && focus?.is_kiwi ? `<span class="tag tag-dark">NZ Pathway</span>` : ""}
        </div>
        <h3 style="margin:0;font-family:var(--font-display);font-size:1.5rem;font-weight:600;letter-spacing:-0.015em;">${escapeHtml(focus?.name)}</h3>
        <p style="margin:0.15rem 0 0;font-size:0.8rem;color:var(--silver-muted);">${escapeHtml(team?.name)} · ${escapeHtml(seasonNote)}</p>
      </div>

      <div class="player-rate-strip" aria-label="Per-game averages and wins credit">
        <span class="rate-metrics">ppg: <strong>${(focus?.ppg ?? 0).toFixed(1)}</strong> · apg: <strong>${(focus?.apg ?? 0).toFixed(1)}</strong> · rpg: <strong>${(focus?.rpg ?? 0).toFixed(1)}</strong> · spg: <strong>${(focus?.spg ?? 0).toFixed(1)}</strong> · bpg: <strong>${(focus?.bpg ?? 0).toFixed(1)}</strong></span>
        <span class="rate-ws" title="Wins Credit: team wins split by positive Hollinger Game Score share">Wins Credit: <strong>${(focus?.win_shares ?? 0).toFixed(2)}</strong></span>
      </div>

      <div class="inspector-kpis">
        <div class="mini-kpi"><span>Points</span><strong>${focus?.pts ?? 0}</strong></div>
        <div class="mini-kpi"><span>AST Given</span><strong>${focus?.ast_given_linked ?? 0}</strong></div>
        <div class="mini-kpi"><span>AST Recv</span><strong>${focus?.ast_received_linked ?? 0}</strong></div>
      </div>

      <div class="hud-group" style="justify-content:space-between;">
        <div class="hud-group">
          ${["given", "received", "both"].map((dir) => `
            <button class="hud-btn ${state.direction === dir ? "is-active" : ""}" data-dir="${dir}" type="button">
              ${dir === "given" ? "Given" : dir === "received" ? "Recv" : "Both"}
            </button>
          `).join("")}
        </div>
        <div class="hud-group">
          <button class="hud-btn ${state.inspectorTab === "network" ? "is-active" : ""}" data-itab="network" type="button">Court</button>
          <button class="hud-btn ${state.inspectorTab === "table" ? "is-active" : ""}" data-itab="table" type="button">Table</button>
        </div>
      </div>

      ${state.isolatedPartnerId ? `<button id="cf-clear-pair" class="hud-btn" type="button">Reset Isolated Pair</button>` : ""}

      <div>
        <p class="eyebrow">Teammate Connections</p>
        <div class="edge-list">${edgeRows || `<p style="font-size:0.8rem;color:var(--silver-muted);">No edges in this filter.</p>`}</div>
      </div>

      ${state.inspectorTab === "network" ? `
        <div>
          <p class="eyebrow">Assisted Shot Origins (${allShots.length} makes · Dot=2PT, Diamond=3PT)</p>
          <div class="half-court-box">
            ${renderHalfCourtSvg(allShots, accentHex)}
          </div>
        </div>
      ` : `
        <div>
          <p class="eyebrow">Copyable Edge Summary</p>
          <div class="dark-scroll">
            <table class="dark-table">
              <thead><tr><th>Pair</th><th class="num">AST</th><th class="num">2PT</th><th class="num">3PT</th><th class="num">PTS</th></tr></thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>
        </div>
      `}
    `;

    inspectorEl.querySelectorAll("[data-dir]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.direction = btn.dataset.dir;
        state.isolatedPartnerId = null;
        updatePlayerSelectionVisuals();
      });
    });

    inspectorEl.querySelectorAll("[data-itab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.inspectorTab = btn.dataset.itab;
        renderInspector();
      });
    });

    inspectorEl.querySelectorAll("[data-partner]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.dataset.partner;
        state.isolatedPartnerId = state.isolatedPartnerId === pid ? null : pid;
        updatePlayerSelectionVisuals();
      });
    });

    const clearPairBtn = inspectorEl.querySelector("#cf-clear-pair");
    if (clearPairBtn) {
      clearPairBtn.addEventListener("click", () => {
        state.isolatedPartnerId = null;
        updatePlayerSelectionVisuals();
      });
    }
  }

  function spawnBubbleNodes(items, mode, team) {
    const rect = arenaEl.getBoundingClientRect();
    const centerX = (rect.width || 900) * 0.5;
    const centerY = (rect.height || 545) * 0.5;

    items.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "float-bubble";
      btn.style.width = `${item.size}px`;
      btn.style.height = `${item.size}px`;
      btn.style.setProperty("--orb-glow", item.glowCore || "rgba(122, 179, 232, 0.44)");
      btn.style.setProperty("--orb-glow-soft", item.glowOuter || "rgba(29, 95, 184, 0.24)");
      btn.setAttribute("aria-label", item.ariaLabel);
      if (mode === "teams") btn.classList.add("is-team-orb");
      if (item.isKiwi) btn.classList.add("is-kiwi");
      if (item.isDimmed) btn.classList.add("is-dimmed");
      if (item.isSelected) btn.classList.add("is-selected");

      const core = document.createElement("div");
      core.className = "bubble-core";
      core.style.background = item.bg;
      core.innerHTML = item.html;
      btn.appendChild(core);
      btn.addEventListener("click", item.onClick);
      bubblesEl.appendChild(btn);

      const period = 5.2 + ((idx * 1.13) % 4.1);
      state.bubbleNodes.push({
        id: item.id,
        el: btn,
        size: item.size,
        isKiwi: item.isKiwi,
        xPct: item.xPct,
        yPct: item.yPct,
        springX: centerX,
        springY: centerY,
        curX: centerX,
        curY: centerY,
        vx: (idx % 2 === 0 ? 1 : -1) * 35,
        vy: (idx % 3 === 0 ? -1 : 1) * 35,
        ampX: 15 + (idx % 4) * 2.2,
        ampY: 17 + ((idx + 1) % 4) * 2.4,
        freqX: (Math.PI * 2) / period,
        freqY: (Math.PI * 2) / (period * 1.12),
        phase: idx * 1.05,
        parallax: mode === "teams" ? 6.5 : 5.0,
      });
    });

    if (team && mode === "players") {
      // keep existing atmosphere
    }
  }

  function renderStage() {
    stopMotionLoop();
    state.bubbleNodes = [];
    state.arcElements = [];
    svgEl.innerHTML = "";
    pillSvgEl.innerHTML = "";
    bubblesEl.innerHTML = "";
    renderHud();
    renderInspector();

    const d = getData();
    if (!d) {
      bubblesEl.innerHTML = `<div class="idle-wrap"><div class="hero-bubble" style="cursor:default;"><strong>Awaiting Extract</strong><span>Courtflow JSON pending</span></div></div>`;
      return;
    }

    if (state.mode === "IDLE") {
      const m = d.meta;
      const activeTeams = Object.keys(d.by_season?.[state.season]?.teams || {}).length || (d.teams || []).length;
      const subLabel = state.league === "sals_nbl"
        ? `Click to see all ${activeTeams} Sal's NBL clubs`
        : state.league === "tauihi"
          ? `Click to see all ${activeTeams} Tauihi clubs`
          : `Click to see all ${activeTeams} Australian NBL clubs`;
      const stat3 = (state.league === "sals_nbl" || state.league === "tauihi")
        ? `<b>${activeTeams}</b> NZ Franchises`
        : `<b>${m.breakers_games}</b> Breakers Games`;
      const spanYears = state.league === "sals_nbl"
        ? "2025 &amp; 2026"
        : state.league === "tauihi"
          ? "2024 to 2026"
          : "2023-27";

      bubblesEl.innerHTML = `
        <div class="idle-wrap">
          <button id="cf-start-orb" class="hero-bubble" type="button" aria-label="${subLabel}">
            <strong>Choose your Team</strong>
            <span>${subLabel}</span>
          </button>
          <div class="hero-stats-row">
            <span class="hero-stat-chip"><b>${m.total_games}</b> Games</span>
            <span class="hero-stat-chip"><b>${m.total_events_processed.toLocaleString()}</b> Events</span>
            <span class="hero-stat-chip">${stat3}</span>
            <span class="hero-stat-chip"><b>${m.seasons.length}</b> Seasons (${spanYears})</span>
          </div>
        </div>
      `;
      bubblesEl.querySelector("#cf-start-orb").addEventListener("click", () => {
        state.mode = "TEAM_SELECT";
        renderStage();
      });
      return;
    }

    if (state.mode === "TEAM_SELECT") {
      const seasonTeams = d.by_season?.[state.season]?.teams || {};
      const teams = (d.teams || []).filter((t) => Boolean(seasonTeams[t.code]?.games));
      const coords = layoutPositions(teams.length, "teams");

      const items = teams.map((team, idx) => {
        const ts = seasonTeams[team.code];
        const hasKiwi = team.is_nz || (ts?.players || []).some((p) => p.is_kiwi);
        const tint = team.code === "NZB" ? "rgba(94, 234, 212, 0.24)" : team.bubble_tint;
        const size = (state.league === "anbl" && team.is_nz) ? 116 : 98;
        const nzTag = (state.league === "anbl" && team.is_nz)
          ? `<span class="bubble-nz-tag">NZ CLUB</span>`
          : "";
        const glowCore = team.code === "NZB"
          ? "rgba(94, 234, 212, 0.56)"
          : hexToRgba(team.glow_hex || team.accent_hex, 0.54);
        const glowOuter = team.code === "NZB"
          ? "rgba(0, 180, 176, 0.30)"
          : hexToRgba(team.primary_hex || team.accent_hex, 0.34);
        return {
          id: team.code,
          size,
          xPct: coords[idx].xPct,
          yPct: coords[idx].yPct,
          isKiwi: state.league === "anbl" ? (team.is_nz || hasKiwi) : false,
          isDimmed: state.league === "anbl" && state.kiwiOnly && !hasKiwi,
          isSelected: false,
          glowCore,
          glowOuter,
          ariaLabel: `${team.name}, ${ts?.games || 0} games in ${state.season}`,
          bg: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.22), ${tint} 70%)`,
          html: `
            <span class="bubble-code">${escapeHtml(team.code)}</span>
            <span class="bubble-sub">${escapeHtml(team.short_name)}</span>
            ${nzTag}
          `,
          onClick: () => {
            state.teamCode = team.code;
            state.playerId = null;
            state.isolatedPartnerId = null;
            state.mode = "TEAM_ACTIVE";
            setAtmosphere(team);
            renderStage();
          },
        };
      });

      spawnBubbleNodes(items, "teams", null);
      startMotionLoop();
      return;
    }

    // TEAM_ACTIVE or PLAYER_FOCUSED
    const team = getTeamMap().get(state.teamCode);
    const teamSeason = getTeamSeasonData(state.teamCode);
    const players = (teamSeason?.players || [])
      .slice()
      .sort((a, b) => (b.ast_given_linked + b.ast_received_linked) - (a.ast_given_linked + a.ast_received_linked) || b.minutes - a.minutes)
      .slice(0, 14);

    const coords = layoutPositions(players.length, "players");
    const maxActivity = Math.max(1, ...players.map((p) => p.ast_given_linked + p.ast_received_linked));
    const bubbleTint = team?.code === "NZB" ? "rgba(94, 234, 212, 0.24)" : (team?.bubble_tint || "rgba(212,212,216,0.22)");
    const playerGlowCore = team?.code === "NZB"
      ? "rgba(94, 234, 212, 0.44)"
      : hexToRgba(team?.glow_hex || team?.accent_hex, 0.42);
    const playerGlowOuter = team?.code === "NZB"
      ? "rgba(0, 180, 176, 0.24)"
      : hexToRgba(team?.primary_hex || team?.accent_hex, 0.24);

    const items = players.map((p, idx) => {
      const activity = p.ast_given_linked + p.ast_received_linked;
      const size = Math.round(64 + (activity / maxActivity) * 32);
      const shortName = shortBubbleName(p.name);
      const nameSize = shortName.length > 11 ? "0.72rem" : shortName.length > 9 ? "0.80rem" : "0.94rem";
      return {
        id: p.id,
        size,
        xPct: coords[idx].xPct,
        yPct: coords[idx].yPct,
        isKiwi: state.league === "anbl" ? p.is_kiwi : false,
        isDimmed: state.league === "anbl" && state.kiwiOnly && !p.is_kiwi,
        isSelected: state.playerId === p.id,
        glowCore: playerGlowCore,
        glowOuter: playerGlowOuter,
        ariaLabel: `${p.name}, jersey ${p.jersey || "unknown"}, ${p.ast_given_linked} assists given, ${p.ast_received_linked} received`,
        bg: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.22), ${bubbleTint} 72%)`,
        html: `
          <span class="bubble-code" style="font-size:${nameSize};">${escapeHtml(shortName)}</span>
          <span class="bubble-sub">#${escapeHtml(p.jersey || "-")} · ${p.ast_given_linked}a</span>
          ${state.league === "anbl" && p.is_kiwi ? `<span class="bubble-nz-tag">NZ</span>` : ""}
        `,
        onClick: () => {
          if (state.playerId === p.id) {
            state.playerId = null;
            state.isolatedPartnerId = null;
            state.mode = "TEAM_ACTIVE";
          } else {
            state.playerId = p.id;
            state.isolatedPartnerId = null;
            state.mode = "PLAYER_FOCUSED";
          }
          updatePlayerSelectionVisuals();
        },
      };
    });

    spawnBubbleNodes(items, "players", team);
    startMotionLoop();
    if (state.mode === "PLAYER_FOCUSED") {
      updatePlayerSelectionVisuals();
    }
  }

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (state.mode !== "IDLE") {
        startMotionLoop();
        if (state.mode === "PLAYER_FOCUSED") buildAssistArcs();
      }
    }, 150);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopMotionLoop();
    } else if (state.visible && state.mode !== "IDLE") {
      startMotionLoop();
    }
  });

  renderStage();

  return {
    setVisible(isVisible) {
      state.visible = isVisible;
      if (isVisible && state.mode !== "IDLE") {
        startMotionLoop();
      } else if (!isVisible) {
        stopMotionLoop();
      }
    },
    handleEscape() {
      if (state.mode === "PLAYER_FOCUSED") {
        state.playerId = null;
        state.isolatedPartnerId = null;
        state.mode = "TEAM_ACTIVE";
        updatePlayerSelectionVisuals();
      } else if (state.mode === "TEAM_ACTIVE") {
        state.teamCode = null;
        state.mode = "TEAM_SELECT";
        setAtmosphere(null);
        renderStage();
      } else if (state.mode === "TEAM_SELECT") {
        state.mode = "IDLE";
        setAtmosphere(null);
        renderStage();
      }
    },
  };
}
