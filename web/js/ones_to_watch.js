import { mapSeasonAcrossLeagues } from "./courtflow.js";

/**
 * Tab 05: Ones to Watch - 5 half-court jersey slots (PG, SG, SF, PF, C)
 * backed by Sal's NBL, Tauihi & Australian NBL raw box scores, per-game averages, and Wins Credit.
 */

const POSITIONS = [
  { code: "PG", label: "Point Guard", role: "Primary initiator & assist engine", x: 50, y: 21 },
  { code: "SG", label: "Shooting Guard", role: "Perimeter spacing & secondary punch", x: 22, y: 39 },
  { code: "SF", label: "Small Forward", role: "Two-way wing & transition pressure", x: 78, y: 39 },
  { code: "PF", label: "Power Forward", role: "Stretch size & glass physicality", x: 29, y: 71 },
  { code: "C", label: "Centre", role: "Rim protection & paint efficiency", x: 71, y: 71 },
];

const SORT_MODES = [
  { id: "win_shares", label: "Wins Credit" },
  { id: "ppg", label: "Scoring (PPG)" },
  { id: "game_score_pg", label: "Game Score /G" },
];

const DEFAULT_THEME = {
  base: "#0E0F13",
  tint1: "rgba(122, 179, 232, 0.22)",
  tint2: "rgba(29, 95, 184, 0.18)",
  tint3: "rgba(228, 228, 231, 0.12)",
  accent: "#7AB3E8",
};

function hexToRgba(hex, alpha) {
  const clean = (hex || "#7AB3E8").replace("#", "");
  if (clean.length !== 6) return `rgba(122, 179, 232, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pctStr(frac) {
  return `${((Number(frac) || 0) * 100).toFixed(1)}%`;
}

function buildScoutingBlurb(entry, showKiwiTag) {
  const { player: p, team, teamWins } = entry;
  const parts = [];

  if (p.pos_slot === "PG") {
    parts.push(
      `Generates ${p.apg.toFixed(1)} apg and ${p.spg.toFixed(1)} spg alongside ${p.ppg.toFixed(1)} ppg on ${pctStr(p.ts_pct)} true shooting.`
    );
  } else if (p.pos_slot === "SG") {
    parts.push(
      `Scores ${p.ppg.toFixed(1)} ppg across ${p.games} games, hitting ${pctStr(p.fg3_pct)} from deep (${p.fg3m} threes) on ${pctStr(p.ts_pct)} TS.`
    );
  } else if (p.pos_slot === "SF") {
    parts.push(
      `Two-way wing output at ${p.ppg.toFixed(1)} ppg, ${p.rpg.toFixed(1)} rpg, and ${p.apg.toFixed(1)} apg across ${p.games} games.`
    );
  } else if (p.pos_slot === "PF") {
    parts.push(
      `Stuffs the box sheet with ${p.ppg.toFixed(1)} ppg and ${p.rpg.toFixed(1)} rpg (${p.bpg.toFixed(1)} bpg) on ${pctStr(p.fg_pct)} FG.`
    );
  } else {
    parts.push(
      `Anchors the paint at ${p.rpg.toFixed(1)} rpg and ${p.bpg.toFixed(1)} bpg while finishing at ${pctStr(p.fg_pct)} from the floor.`
    );
  }

  const winShareClause = teamWins > 0
    ? `Carries ${p.win_shares.toFixed(2)} wins credit of ${team?.code || ""}'s ${teamWins} wins (${p.ws_per_40.toFixed(2)} credit/40).`
    : `Grades at ${p.game_score_pg.toFixed(1)} Game Score per outing.`;
  parts.push(winShareClause);

  if (showKiwiTag && p.is_kiwi) {
    parts.push("NZ Pathway eligible.");
  }
  return parts.join(" ");
}

function jerseySvg(posCode, jerseyNum, primaryHex, accentHex) {
  const numText = jerseyNum ? `#${jerseyNum}` : "";
  const bodyColor = primaryHex || "#1D5FB8";
  const trimColor = accentHex || "#7AB3E8";
  return `
    <svg class="jersey-svg" viewBox="0 0 96 106" aria-hidden="true">
      <defs>
        <linearGradient id="jgrad-${posCode}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${escapeHtml(bodyColor)}" stop-opacity="0.96"/>
          <stop offset="100%" stop-color="#0E0F13" stop-opacity="0.96"/>
        </linearGradient>
      </defs>
      <path
        d="M28 8 L37 8 C39 18 57 18 59 8 L68 8 L74 28 C66 34 65 44 74 49 L77 95 C77 97 75 99 73 99 L23 99 C21 99 19 97 19 95 L22 49 C31 44 30 34 22 28 Z"
        fill="url(#jgrad-${posCode})"
        stroke="${escapeHtml(trimColor)}"
        stroke-width="2.2"
        stroke-linejoin="round"
      />
      <path
        d="M36 9 C39 20 57 20 60 9"
        fill="none"
        stroke="rgba(255,255,255,0.65)"
        stroke-width="1.6"
      />
      <line x1="25" y1="91" x2="71" y2="91" stroke="${escapeHtml(trimColor)}" stroke-opacity="0.7" stroke-width="2" />
      <text class="jersey-pos-label" x="48" y="57" text-anchor="middle">${escapeHtml(posCode)}</text>
      <text class="jersey-num-label" x="48" y="75" text-anchor="middle">${escapeHtml(numText)}</text>
    </svg>
  `;
}

export function initOnesToWatch(container, datasets) {
  const leagueMap = (datasets && ("sals_nbl" in datasets || "tauihi" in datasets || "anbl" in datasets))
    ? datasets
    : { sals_nbl: null, tauihi: null, anbl: datasets };
  const initialLeague = leagueMap.sals_nbl ? "sals_nbl" : (leagueMap.tauihi ? "tauihi" : "anbl");

  const state = {
    league: initialLeague,
    season: (leagueMap[initialLeague] || leagueMap.anbl)?.meta?.default_season || "2026",
    pos: "PG",
    sortBy: "win_shares",
    kiwiOnly: false,
    selectedPlayerKey: null,
  };

  function getData() {
    return leagueMap[state.league] || leagueMap.sals_nbl || leagueMap.tauihi || leagueMap.anbl;
  }

  container.innerHTML = `
    <div class="section-header">
      <div>
        <p id="ow-eyebrow" class="eyebrow">Sal's NBL, Tauihi &amp; Australian NBL positional scout</p>
        <h2>Ones to Watch: top five by position</h2>
        <p class="lead">
          Click any jersey slot on the half-court to pull the top five players at PG, SG, SF, PF, and C
          using raw box scores, per-game averages, and Wins Credit.
        </p>
      </div>
      <div class="league-switch" role="tablist" aria-label="League selector for Ones to Watch">
        <button class="league-btn ${state.league === "sals_nbl" ? "is-active" : ""}" data-league="sals_nbl" type="button" ${leagueMap.sals_nbl ? "" : "disabled"}>Sal's NBL (Men)</button>
        <button class="league-btn ${state.league === "tauihi" ? "is-active" : ""}" data-league="tauihi" type="button" ${leagueMap.tauihi ? "" : "disabled"}>Tauihi (Women)</button>
        <button class="league-btn ${state.league === "anbl" ? "is-active" : ""}" data-league="anbl" type="button" ${leagueMap.anbl ? "" : "disabled"}>NBL (Breakers)</button>
      </div>
    </div>

    <div class="courtflow-layout">
      <div id="ow-stage" class="cloud-stage">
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
        <div id="ow-hud" class="stage-hud"></div>
        <div class="stage-arena watch-arena">
          <div id="ow-jerseys" class="jersey-layer" role="group" aria-label="Five court position jersey slots"></div>
        </div>
      </div>
      <aside id="ow-inspector" class="inspector-card"></aside>
    </div>
  `;

  const stageEl = container.querySelector("#ow-stage");
  const hudEl = container.querySelector("#ow-hud");
  const jerseysEl = container.querySelector("#ow-jerseys");
  const inspectorEl = container.querySelector("#ow-inspector");
  const eyebrowEl = container.querySelector("#ow-eyebrow");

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
      stageEl.style.setProperty("--canvas-base", "#0E0F13");
      stageEl.style.setProperty("--canvas-tint-1", "rgba(122, 179, 232, 0.24)");
      stageEl.style.setProperty("--canvas-tint-2", "rgba(29, 95, 184, 0.28)");
      stageEl.style.setProperty("--canvas-tint-3", "rgba(228, 228, 231, 0.16)");
      stageEl.style.setProperty("--canvas-accent", "#7AB3E8");
      return;
    }
    stageEl.style.setProperty("--canvas-base", team.canvas_bg_soft || "#121216");
    stageEl.style.setProperty("--canvas-tint-1", hexToRgba(team.accent_hex, 0.26));
    stageEl.style.setProperty("--canvas-tint-2", hexToRgba(team.primary_hex, 0.34));
    stageEl.style.setProperty("--canvas-tint-3", hexToRgba(team.glow_hex, 0.18));
    stageEl.style.setProperty("--canvas-accent", team.glow_hex || team.accent_hex);
  }

  function buildRankings() {
    const d = getData();
    const teamsMeta = new Map((d?.teams || []).map((t) => [t.code, t]));
    const seasonTeams = d?.by_season?.[state.season]?.teams || {};

    const allPlayers = [];
    for (const [code, tData] of Object.entries(seasonTeams)) {
      const teamMeta = teamsMeta.get(code) || { code, name: code, primary_hex: "#1D5FB8", accent_hex: "#7AB3E8", glow_hex: "#7AB3E8" };
      for (const p of tData.players || []) {
        allPlayers.push({
          key: `${code}:${p.id}`,
          player: p,
          team: teamMeta,
          teamWins: tData.wins || 0,
        });
      }
    }

    const maxMins = Math.max(...allPlayers.map((x) => x.player.minutes || 0), 0);
    const minCutoff = Math.max(40, Math.round(maxMins * 0.25));
    const slotFloor = Math.max(40, Math.round(maxMins * 0.12));

    const kiwiFilter = (x) => !state.kiwiOnly || x.player.is_kiwi;
    const sorter = (a, b) => {
      if (state.sortBy === "ppg") {
        return (b.player.ppg - a.player.ppg) || (b.player.win_shares - a.player.win_shares);
      }
      if (state.sortBy === "game_score_pg") {
        return (b.player.game_score_pg - a.player.game_score_pg)
          || (b.player.win_shares - a.player.win_shares);
      }
      return (b.player.win_shares - a.player.win_shares) || (b.player.ppg - a.player.ppg);
    };

    const byPos = {};
    for (const pos of POSITIONS) {
      let candidates = allPlayers
        .filter((x) => kiwiFilter(x) && x.player.pos_slot === pos.code && (x.player.minutes || 0) >= minCutoff)
        .sort(sorter);
      if (candidates.length < 5 && !state.kiwiOnly) {
        candidates = allPlayers
          .filter((x) => x.player.pos_slot === pos.code && (x.player.minutes || 0) >= slotFloor)
          .sort(sorter);
      }
      byPos[pos.code] = candidates.slice(0, 5);
    }

    return { byPos, minCutoff };
  }

  function primaryMetricLabel(entry) {
    const p = entry.player;
    if (state.sortBy === "ppg") return `${p.ppg.toFixed(1)} PPG`;
    if (state.sortBy === "game_score_pg") return `${p.game_score_pg.toFixed(1)} GmSc`;
    return `${p.win_shares.toFixed(2)} Credit`;
  }

  function render() {
    const d = getData();
    if (!d) return;

    const seasons = d.meta?.seasons || [state.season];
    if (!seasons.includes(state.season)) state.season = seasons[seasons.length - 1];
    if (state.league !== "anbl") state.kiwiOnly = false;

    const { byPos, minCutoff } = buildRankings();
    const clubCount = Object.keys(d?.by_season?.[state.season]?.teams || {}).length;
    const isAnbl = state.league === "anbl";
    const leagueShort = state.league === "tauihi"
      ? "Tauihi"
      : state.league === "sals_nbl"
        ? "Sal's NBL"
        : "Australian NBL";
    const seasonNote = (isAnbl && state.season === "2026-27") ? `${state.season} (to 6 Dec 2026)` : state.season;

    eyebrowEl.textContent = state.league === "tauihi"
      ? `G.J. Gardner Homes Tauihi ${state.season} positional spotlight`
      : `${leagueShort} ${seasonNote} positional spotlight`;

    const activePosMeta = POSITIONS.find((p) => p.code === state.pos) || POSITIONS[0];
    const activeList = byPos[activePosMeta.code] || [];
    const activeEntry = activeList.find((x) => x.key === state.selectedPlayerKey) || activeList[0] || null;
    if (activeEntry) {
      state.selectedPlayerKey = activeEntry.key;
      setAtmosphere(activeEntry.team);
    } else {
      setAtmosphere(null);
    }

    const kiwiCount = activeList.filter((x) => x.player.is_kiwi).length;
    const rightMetaLabel = isAnbl
      ? `${activePosMeta.label} · ${kiwiCount} NZ Pathway in Top 5`
      : `${activePosMeta.label} · ${clubCount} NZ clubs`;

    hudEl.innerHTML = `
      <div class="watch-toolbar-row" style="width:100%;">
        <div>
          <p class="eyebrow" style="margin-bottom:0.2rem;">${escapeHtml(leagueShort)} · Min ${minCutoff}+ mins${isAnbl && state.season === "2026-27" ? " · to 6 Dec 2026" : ""}</p>
          <h3 style="margin:0;font-family:var(--font-display);font-size:1.25rem;font-weight:600;">Click a singlet slot to switch Top 5</h3>
        </div>
        <div class="hud-group">
          ${seasons.map((s) => `
            <button class="hud-btn ${s === state.season ? "is-active" : ""}" data-ow-season="${escapeHtml(s)}" type="button">${escapeHtml(s)}</button>
          `).join("")}
          ${isAnbl ? `<button class="hud-btn ${state.kiwiOnly ? "is-active" : ""}" id="ow-kiwi-btn" type="button">NZ Pathway</button>` : ""}
        </div>
      </div>
      <div class="watch-toolbar-row" style="width:100%;">
        <div class="hud-group" role="group" aria-label="Sort criterion">
          ${SORT_MODES.map((m) => `
            <button class="hud-btn ${m.id === state.sortBy ? "is-active" : ""}" data-ow-sort="${escapeHtml(m.id)}" type="button">${escapeHtml(m.label)}</button>
          `).join("")}
        </div>
        <span style="font-family:var(--font-mono);font-size:0.68rem;color:var(--silver-muted);">
          ${escapeHtml(rightMetaLabel)}
        </span>
      </div>
    `;

    hudEl.querySelectorAll("[data-ow-season]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.season = btn.dataset.owSeason;
        state.selectedPlayerKey = null;
        render();
      });
    });

    hudEl.querySelectorAll("[data-ow-sort]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sortBy = btn.dataset.owSort;
        state.selectedPlayerKey = null;
        render();
      });
    });

    hudEl.querySelector("#ow-kiwi-btn")?.addEventListener("click", () => {
      state.kiwiOnly = !state.kiwiOnly;
      state.selectedPlayerKey = null;
      render();
    });

    jerseysEl.innerHTML = POSITIONS.map((pos) => {
      const list = byPos[pos.code] || [];
      const leader = list[0];
      const isSelected = pos.code === state.pos;
      const featured = (isSelected && activeEntry) ? activeEntry : leader;
      const team = featured?.team;
      const glow = team?.glow_hex || team?.accent_hex || "#7AB3E8";
      const primary = team?.primary_hex || "#1D5FB8";
      const leaderLast = featured ? featured.player.short_name : "No qualifier";
      const leaderStat = featured ? `${featured.team.code} · ${primaryMetricLabel(featured)}` : "";

      return `
        <button
          class="jersey-slot ${isSelected ? "is-selected" : ""}"
          data-pos="${escapeHtml(pos.code)}"
          type="button"
          style="
            left:${pos.x}%;
            top:${pos.y}%;
            --slot-glow:${hexToRgba(glow, 0.42)};
            --slot-glow-soft:${hexToRgba(primary, 0.24)};
          "
          aria-pressed="${isSelected ? "true" : "false"}"
        >
          <div class="jersey-figure">
            ${jerseySvg(pos.code, featured?.player?.jersey, primary, glow)}
          </div>
          <div class="jersey-meta">
            <span class="jersey-leader-name">${escapeHtml(leaderLast)}</span>
            <span class="jersey-leader-stat">${escapeHtml(leaderStat)}</span>
          </div>
        </button>
      `;
    }).join("");

    jerseysEl.querySelectorAll(".jersey-slot").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.pos = btn.dataset.pos;
        state.selectedPlayerKey = null;
        render();
      });
    });

    inspectorEl.innerHTML = `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
          <p class="eyebrow">${escapeHtml(activePosMeta.code)} · ${escapeHtml(activePosMeta.label)}</p>
          <span class="tag tag-dark">${escapeHtml(state.season)}</span>
        </div>
        <h3 style="margin:0;font-family:var(--font-display);font-size:1.5rem;font-weight:600;letter-spacing:-0.015em;">
          Top 5 ${escapeHtml(activePosMeta.label)}s
        </h3>
        <p style="margin:0.2rem 0 0;font-size:0.8rem;color:var(--silver-muted);">
          ${escapeHtml(activePosMeta.role)}. Click any row to spotlight that club on court.
        </p>
      </div>

      <div class="watch-top5-list">
        ${activeList.length ? activeList.map((entry, idx) => {
          const p = entry.player;
          const isActive = activeEntry && entry.key === activeEntry.key;
          const teamColor = entry.team?.glow_hex || entry.team?.accent_hex || "#7AB3E8";
          return `
            <button
              class="watch-top5-row ${isActive ? "is-active" : ""}"
              data-watch-player="${escapeHtml(entry.key)}"
              type="button"
              style="--row-team:${escapeHtml(teamColor)};"
            >
              <div class="watch-row-top">
                <div class="watch-rank-wrap">
                  <span class="watch-rank-num">0${idx + 1}</span>
                  <span class="watch-player-name">${escapeHtml(p.name)}</span>
                  <span class="watch-team-pill">${escapeHtml(entry.team.code)} · ${p.games}G</span>
                </div>
                <span class="watch-primary-stat">${escapeHtml(primaryMetricLabel(entry))}</span>
              </div>
              <div class="watch-rate-line">
                <span>${p.ppg.toFixed(1)} pts / ${p.rpg.toFixed(1)} reb / ${p.apg.toFixed(1)} ast</span>
                <span>FG ${pctStr(p.fg_pct)} · 3P ${pctStr(p.fg3_pct)}</span>
                <span class="ws-tag" title="Wins Credit: team wins split by positive Hollinger Game Score share">Wins Credit ${p.win_shares.toFixed(2)}</span>
              </div>
              <p class="watch-blurb">${escapeHtml(buildScoutingBlurb(entry, isAnbl))}</p>
            </button>
          `;
        }).join("") : `<p style="color:var(--silver-muted);font-size:0.84rem;">No qualifying players at ${escapeHtml(activePosMeta.code)} for this filter.</p>`}
      </div>
    `;

    inspectorEl.querySelectorAll("[data-watch-player]").forEach((row) => {
      row.addEventListener("click", () => {
        state.selectedPlayerKey = row.dataset.watchPlayer;
        render();
      });
    });
  }

  container.querySelectorAll(".league-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.dataset.league;
      if (!leagueMap[next] || state.league === next) return;
      const prevSeason = state.season;
      state.league = next;
      state.season = mapSeasonAcrossLeagues(prevSeason, next, getData());
      state.selectedPlayerKey = null;
      container.querySelectorAll(".league-btn").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.league === state.league);
      });
      render();
    });
  });

  render();

  return {
    setVisible(isVisible) {
      if (isVisible) render();
    },
  };
}
