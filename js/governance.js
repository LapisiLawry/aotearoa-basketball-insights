import { mountTabScrolly } from "./scrolly.js";

const DATACLOUD_STEPS = [
  "Kick-off",
  "Set up tech",
  "Data access",
  "Move to Cloud (May 26)",
  "Understand (This role)",
  "Clean & organise (This role)",
  "Validate (This role)",
  "Dashboards",
  "Launch",
  "Adoption",
];

function renderRadialGaugeSvg(pct, label, accentColor) {
  const r = 64;
  const circ = +(2 * Math.PI * r).toFixed(1);
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  const dash = +(circ * (clamped / 100)).toFixed(1);
  return `
    <svg viewBox="0 0 170 170" width="170" height="170" style="display:block;margin:0 auto;" aria-label="${label} ${clamped}%">
      <circle cx="85" cy="85" r="${r}" fill="none" stroke="#e2e6ee" stroke-width="11" />
      <circle cx="85" cy="85" r="${r}" fill="none" stroke="${accentColor}" stroke-width="11"
              stroke-linecap="round" stroke-dasharray="${dash} ${circ}"
              transform="rotate(-90 85 85)" style="transition:stroke-dasharray 700ms cubic-bezier(0.22,1,0.36,1);" />
      <text x="85" y="83" text-anchor="middle" font-family="var(--font-sans)" font-size="32" font-weight="800" fill="#090b0e">${clamped}%</text>
      <text x="85" y="104" text-anchor="middle" font-family="var(--font-sans)" font-size="10.5" font-weight="600" fill="#5a6270">${label}</text>
    </svg>
  `;
}

function renderLadderSvg(ladder, stepId) {
  const focusMap = {
    "0": new Set([0]),
    "1": new Set([2, 3]),
    "2": new Set([1, 4, 5, 6]),
  };
  const focused = focusMap[stepId] || focusMap["0"];
  const maxVal = Math.max(...ladder.map((r) => r.value));
  const rowH = 38;
  const topPad = 12;
  const barX = 232;
  const maxBarW = 308;

  const rows = ladder.map((r, i) => {
    const y = topPad + i * rowH;
    const w = Math.max(8, Math.round((r.value / maxVal) * maxBarW));
    const active = focused.has(i);
    const isUnlabelled = r.label.includes("Chart Value");
    const fill = active ? (isUnlabelled && stepId === "2" ? "#c2410c" : "#1d5fb8") : "#dce2ec";
    const textFill = active ? "#090b0e" : "#8b93a1";
    const opacity = active ? "1" : "0.62";
    const shortSource = r.source.replace("Presentation", "Deck");
    return `
      <g style="transition:opacity 320ms ease;" opacity="${opacity}">
        <text x="0" y="${y + 13}" font-family="var(--font-sans)" font-size="11.5" font-weight="${active ? "700" : "500"}" fill="${textFill}">${r.label}</text>
        <text x="0" y="${y + 26}" font-family="var(--font-sans)" font-size="9.2" fill="#64748b">${shortSource}</text>
        <rect x="${barX}" y="${y + 5}" width="${maxBarW}" height="13" fill="#f1f4f9" rx="1.5" />
        <rect x="${barX}" y="${y + 5}" width="${w}" height="13" fill="${fill}" rx="1.5" style="transition:fill 300ms ease, width 600ms ease;" />
        <text x="${barX + maxBarW + 12}" y="${y + 15}" font-family="var(--font-sans)" font-size="11.5" font-weight="700" fill="${textFill}">${r.value.toLocaleString()}</text>
      </g>
    `;
  }).join("");

  return `
    <svg viewBox="0 0 620 ${topPad + ladder.length * rowH + 8}" style="width:100%;height:auto;display:block;" aria-label="BBNZ Participation Definition Scale">
      ${rows}
    </svg>
  `;
}

function renderRetentionSvg(stages) {
  const w = 520;
  const h = 215;
  const barW = 128;
  const gap = 36;
  const baseY = 165;
  const cols = stages.map((s, idx) => {
    const x = 32 + idx * (barW + gap);
    const barH = Math.round((s.retained_pct / 100) * 124);
    const y = baseY - barH;
    const fill = idx === 0 ? "#ffffff" : idx === 1 ? "#7ab3e8" : "#e86a33";
    return `
      <rect x="${x}" y="${y}" width="${barW}" height="${barH}" fill="${fill}" rx="1.5" />
      <text x="${x + barW / 2}" y="${y - 10}" text-anchor="middle" font-family="var(--font-sans)" font-size="19" font-weight="800" fill="#ffffff">${s.retained_pct}%</text>
      <text x="${x + barW / 2}" y="187" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="700" fill="#ffffff">${s.stage}</text>
      <text x="${x + barW / 2}" y="204" text-anchor="middle" font-family="var(--font-sans)" font-size="10.5" fill="#9ca3af">${s.players.toLocaleString()} (${s.drop_note})</text>
    `;
  }).join("");

  return `
    <svg class="draw-on-view" viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" aria-label="Sample Explore Connect Synthetic Retention Chart">
      <line x1="20" y1="${baseY}" x2="500" y2="${baseY}" stroke="#273040" stroke-width="1" />
      <path class="svg-path-draw" d="M 96 41 C 165 41, 195 86, 260 86 C 325 86, 360 114, 424 114"
            fill="none" stroke="rgba(122,179,232,0.55)" stroke-width="2" stroke-dasharray="4 4" />
      ${cols}
    </svg>
  `;
}

export function initGovernance(container, insightsData, courtflowBundles) {
  if (!insightsData?.governance) {
    container.innerHTML = `<div class="chapter-light"><div class="chapter-inner"><p>Governance dataset unavailable.</p></div></div>`;
    return { refresh() {} };
  }

  const bundles = (courtflowBundles && ("sals_nbl" in courtflowBundles || "anbl" in courtflowBundles))
    ? courtflowBundles
    : { sals_nbl: null, anbl: courtflowBundles };
  const gov = insightsData.governance;
  const nrf = gov.synthetic_nrf_audit;
  const roadmap = gov.datacloud_roadmap;
  const retention = gov.synthetic_retention;
  const principles = gov.data_principles;

  let activeDqMode = "nrf";
  let selectedRuleIdx = nrf.dimensions.length - 1;

  const roadmapHtml = DATACLOUD_STEPS.map((label, idx) => {
    const stepNum = idx + 1;
    const cls = stepNum <= 3
      ? "is-done"
      : stepNum === 4
        ? "is-now"
        : stepNum <= 7
          ? "is-role"
          : "";
    return `<div class="dc-node ${cls}"><span class="dc-num">Step ${stepNum}</span><strong>${label}</strong></div>`;
  }).join("");

  const contractHtml = `
    <div class="contract-grid">
      ${gov.canonical_metrics.map((m) => `
        <div class="contract-card">
          <code>${m.id}</code>
          <h4>${m.title}</h4>
          <p>${m.definition}</p>
          <span class="tag">${m.audience}</span>
        </div>
      `).join("")}
    </div>
  `;

  container.innerHTML = `
    <nav class="chapter-rail" aria-label="Chapter progress">
      <button class="chapter-dot is-active" data-target="gov-ch-1" title="DataCloud overview" type="button"></button>
      <button class="chapter-dot" data-target="gov-ch-2" title="Participation numbers" type="button"></button>
      <button class="chapter-dot" data-target="gov-ch-3" title="Data quality checks" type="button"></button>
      <button class="chapter-dot" data-target="gov-ch-4" title="Retention and privacy" type="button"></button>
    </nav>

    <section id="gov-ch-1" class="story-chapter chapter-dark chapter-hero">
      <div class="chapter-inner">
        <div class="reveal">
          <p class="hero-kicker">Participation &amp; DataCloud · May 2026 AGM</p>
          <h2 class="hero-display">
            <span class="hero-display-num" data-count-to="${roadmap.raw_gameday_records}">${roadmap.raw_gameday_records.toLocaleString()}</span>
            rows in the cloud. <span style="color:var(--bbnz-ice);">Now for the clean-up.</span>
          </h2>
          <p class="hero-lead">
            At the May 2026 AGM, BBNZ reported Step ${roadmap.current_step} of ${roadmap.total_steps} in DataCloud.
            Steps 5 to 7 (understanding, cleaning, and validating what's in there) are where a junior analyst can add immediate value.
          </p>

          <div class="hero-stat-strip">
            <div>
              <div class="hero-kpi-label">DataCloud phase 1</div>
              <div class="hero-kpi-val is-ice">Step ${roadmap.current_step} of ${roadmap.total_steps}</div>
              <div class="hero-kpi-note">Reported at May 2026 AGM; Steps 5 to 7 are where this role supports</div>
            </div>
            <div>
              <div class="hero-kpi-label">Raw GameDay rows</div>
              <div class="hero-kpi-val" data-count-to="${roadmap.raw_gameday_records}">${roadmap.raw_gameday_records.toLocaleString()}</div>
              <div class="hero-kpi-note">Multi-year registration rows (2005-2026), not unique people</div>
            </div>
            <div>
              <div class="hero-kpi-label">Email subscribers</div>
              <div class="hero-kpi-val" data-count-to="${roadmap.email_subscribers}">${roadmap.email_subscribers.toLocaleString()}</div>
              <div class="hero-kpi-note">Public AGM digital audience count</div>
            </div>
          </div>

          <div class="dc-timeline">${roadmapHtml}</div>
        </div>
      </div>
    </section>

    <section id="gov-ch-2" class="story-chapter chapter-light">
      <div class="chapter-inner" data-scrolly-group="govLadder">
        <div class="reveal">
          <p class="eyebrow">Participation definitions</p>
          <h2 class="chapter-h2">Five reports, five different participation numbers</h2>
          <p class="chapter-lead">${gov.audit_note}</p>
        </div>

        <div class="scrolly-grid">
          <div class="scrolly-steps">
            <article class="scrolly-step is-active" data-step="0">
              <span class="step-badge">1. Raw rows vs headcount</span>
              <h3>369,412 rows is history, not active players.</h3>
              <p>
                Every seasonal registration, transfer, coach, and referee entry since 2005 sits inside GameDay.
                Treating raw cloud rows as active participants inflates the real number more than six times over.
              </p>
            </article>

            <article class="scrolly-step" data-step="1">
              <span class="step-badge">2. Different cuts</span>
              <h3>90,171 and 85,583 are different slices, not a funnel.</h3>
              <p>
                The 2024 Annual Report lists 85,583 registered GameDay roles, while press reporting in 2026 cited a 90,171 footprint.
                Without shared definitions, Board packs end up comparing apples with oranges.
              </p>
            </article>

            <article class="scrolly-step is-alert-step" data-step="2">
              <span class="step-badge">3. Audit gaps</span>
              <h3>60,000 online players, a 100,000 target, and unlabelled bars.</h3>
              <p>
                Auditors noted a few 2024 Statement of Service Performance (SSP) numbers couldn't be reproduced,
                and the 2025 Annual Report (AR25) printed two unlabelled chart bars (58,669 and 53,490). Tight definitions close that gap.
              </p>
            </article>

            <article class="scrolly-step" data-step="3">
              <span class="step-badge">4. The fix</span>
              <h3>Four clear definitions so everyone quotes the same number.</h3>
              <p>
                Lock four agreed cuts during DataCloud's clean-and-validate stages: Unique Active Players, Gross GameDay
                Registrations, Levy-Eligible Players, and Grassroots Programme Reach.
              </p>
            </article>
          </div>

          <div class="scrolly-sticky">
            <div class="sticky-frame reveal">
              <div class="step-pills">
                <button class="step-pill is-active" data-step-jump="0" type="button">1. Raw rows</button>
                <button class="step-pill" data-step-jump="1" type="button">2. Different cuts</button>
                <button class="step-pill" data-step-jump="2" type="button">3. Audit gaps</button>
                <button class="step-pill" data-step-jump="3" type="button">4. Four definitions</button>
              </div>
              <div id="gov-sticky-canvas"></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="gov-ch-3" class="story-chapter chapter-tint">
      <div class="chapter-inner">
        <div class="reveal" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;">
          <div>
            <p class="eyebrow">Automated health checks</p>
            <h2 class="chapter-h2">Data quality checks (demo + live feeds)</h2>
            <p class="chapter-lead">
              Testing 12,000 synthetic GameDay National Registration Form (NRF) rows against eight standard quality rules, alongside live checksums on Sal's NBL, Tauihi, and Australian NBL match files.
            </p>
          </div>
          <div class="toggle-group">
            <button id="dq-mode-nrf" class="toggle-btn is-active" type="button">GameDay Registration (NRF)</button>
            <button id="dq-mode-sals" class="toggle-btn" type="button">Sal's NBL (Men)</button>
            <button id="dq-mode-tauihi" class="toggle-btn" type="button">Tauihi (Women)</button>
            <button id="dq-mode-anbl" class="toggle-btn" type="button">Australian NBL</button>
          </div>
        </div>

        <div id="dq-health-body" class="reveal"></div>
      </div>
    </section>

    <section id="gov-ch-4" class="story-chapter chapter-dark">
      <div class="chapter-inner">
        <div class="reveal">
          <p class="eyebrow">Retention &amp; cultural care</p>
          <h2 class="chapter-h2">Player retention and Māori data care</h2>
          <p class="chapter-lead">
            Retention came up more than any other missing view in BBNZ's AGM feedback. Any cohort work still sits inside strict privacy and data sovereignty rules.
          </p>
        </div>

        <div class="dark-split reveal">
          <div class="dark-plate">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.5rem;">
              <span class="eyebrow">Sample -&gt; Explore -&gt; Connect proxy</span>
              <span class="tag tag-dark">Synthetic demo</span>
            </div>
            <p style="margin:0 0 1rem;font-size:0.86rem;color:#9ca3af;">${retention.note}</p>
            ${renderRetentionSvg(retention.stages)}
          </div>

          <div class="dark-plate" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <p class="eyebrow">Māori Data Sovereignty (BBNZ AGM)</p>
              <div class="sovereignty-pillars">${principles.maori_data_sovereignty.join(". ")}.</div>
            </div>
            <div>
              <p class="eyebrow" style="margin-bottom:0.6rem;">Simple privacy rules I work by</p>
              <ul class="privacy-list">
                ${principles.privacy_rules.map((r) => `<li>${r}</li>`).join("")}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  const stickyCanvas = container.querySelector("#gov-sticky-canvas");
  function renderStickyBeat(stepId) {
    if (stepId === "3") {
      stickyCanvas.innerHTML = `
        <div style="margin-bottom:0.6rem;">
          <span class="tag">Governance proposal</span>
          <h3 style="margin:0.35rem 0 0.15rem;font-family:var(--font-display);font-size:1.45rem;font-weight:600;letter-spacing:-0.02em;">Four agreed participation metrics</h3>
        </div>
        ${contractHtml}
      `;
      return;
    }

    const titles = {
      "0": "Raw GameDay rows (369,412) vs active player counts",
      "1": "2024 AR registered roles vs 2025 community reporting",
      "2": "2025 SSP numbers, unlabelled bars, and 2028 target",
    };
    stickyCanvas.innerHTML = `
      <div style="margin-bottom:0.45rem;">
        <span class="tag">Public BBNZ figures</span>
        <h3 style="margin:0.35rem 0 0.1rem;font-family:var(--font-display);font-size:1.35rem;font-weight:600;letter-spacing:-0.02em;">${titles[stepId] || titles["0"]}</h3>
      </div>
      ${renderLadderSvg(gov.participation_ladder, stepId)}
    `;
  }

  const healthBody = container.querySelector("#dq-health-body");
  const btnNrf = container.querySelector("#dq-mode-nrf");
  const btnSals = container.querySelector("#dq-mode-sals");
  const btnTauihi = container.querySelector("#dq-mode-tauihi");
  const btnAnbl = container.querySelector("#dq-mode-anbl");

  function renderHealthGate() {
    btnNrf.classList.toggle("is-active", activeDqMode === "nrf");
    btnSals.classList.toggle("is-active", activeDqMode === "sals");
    btnTauihi.classList.toggle("is-active", activeDqMode === "tauihi");
    btnAnbl.classList.toggle("is-active", activeDqMode === "anbl");

    if (activeDqMode === "nrf") {
      const composite = nrf.dimensions.find((d) => d.dimension === "Accuracy") || nrf.dimensions[nrf.dimensions.length - 1];
      const selected = nrf.dimensions[selectedRuleIdx] || composite;
      const barsHtml = nrf.dimensions.map((d, idx) => {
        const isWarn = d.pass_rate_pct < 98;
        return `
          <button class="dq-rule-row ${idx === selectedRuleIdx ? "is-selected" : ""}" data-rule-idx="${idx}" type="button">
            <span style="font-weight:700;font-size:0.84rem;color:var(--bbnz-ink);">${d.dimension}</span>
            <div class="dq-track">
              <div class="dq-fill ${isWarn ? "is-warn" : ""}" style="width:${d.pass_rate_pct}%;"></div>
            </div>
            <strong style="text-align:right;font-size:0.8rem;font-variant-numeric:tabular-nums;color:${isWarn ? "var(--signal-ember-text)" : "var(--bbnz-ink)"};">${d.pass_rate_pct}%</strong>
          </button>
        `;
      }).join("");

      const fullTableRows = nrf.dimensions.map((d) => `
        <tr>
          <td><b>${d.dimension}</b></td>
          <td>${d.metric}</td>
          <td class="num">${d.pass_rate_pct}%</td>
          <td class="num">${d.failing_rows.toLocaleString()}</td>
        </tr>
      `).join("");

      healthBody.innerHTML = `
        <div class="health-layout">
          <div class="health-gauge-card">
            <span class="tag tag-amber" style="margin-bottom:0.85rem;">Synthetic registration demo (NRF)</span>
            ${renderRadialGaugeSvg(composite.pass_rate_pct, "Clean across all 8", "#1d5fb8")}
            <div style="margin-top:0.85rem;padding-top:0.85rem;border-top:1px solid var(--bbnz-border-light);text-align:left;">
              <div style="font-size:0.74rem;color:var(--bbnz-blue);font-weight:700;">${selected.dimension} rule</div>
              <p style="margin:0.2rem 0 0.35rem;font-size:0.84rem;color:var(--bbnz-ink);">${selected.metric}</p>
              <div style="font-size:0.78rem;color:var(--signal-ember-text);font-weight:600;font-variant-numeric:tabular-nums;">${selected.failing_rows.toLocaleString()} of 12,000 rows flagged · $${nrf.levy_leakage_nzd.toLocaleString()} levy gap</div>
            </div>
          </div>

          <div class="health-bars">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.35rem;">
              <span style="font-size:0.76rem;color:var(--bbnz-muted);">Click any rule to see what failed</span>
              <span style="font-size:0.76rem;color:var(--bbnz-ink);font-weight:600;font-variant-numeric:tabular-nums;">12,000 rows -&gt; ${nrf.unique_participants.toLocaleString()} people</span>
            </div>
            ${barsHtml}
          </div>
        </div>

        <details class="audit-drawer">
          <summary>View full 8-rule table (synthetic demo)</summary>
          <div class="audit-drawer-body">
            <div class="table-scroll">
              <table class="paper-table">
                <thead><tr><th>Dimension</th><th>Rule</th><th class="num">Pass %</th><th class="num">Flagged rows</th></tr></thead>
                <tbody>${fullTableRows}</tbody>
              </table>
            </div>
          </div>
        </details>
      `;

      healthBody.querySelectorAll("[data-rule-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedRuleIdx = Number(btn.dataset.ruleIdx);
          renderHealthGate();
        });
      });
      return;
    }

    const isSals = activeDqMode === "sals";
    const isTauihi = activeDqMode === "tauihi";
    const ds = isSals ? bundles.sals_nbl : isTauihi ? bundles.tauihi : bundles.anbl;
    const feedTitle = isSals ? "Sal's NBL (Men)" : isTauihi ? "Tauihi (Women's NBL)" : "Australian NBL";
    const gaugeLabel = isSals ? "Sal's NBL linkage" : isTauihi ? "Tauihi linkage" : "Australian NBL avg linkage";
    const feedSourceLabel = (isSals || isTauihi)
      ? `${feedTitle} public match play-by-play linkage checksums`
      : "Australian NBL ESPN + Rosetta play-by-play checksums";
    const seasons = ds?.meta?.data_quality?.by_season || [];
    const dqMeta = ds?.meta?.data_quality || {};
    const failed = (dqMeta.checksums_run || 0) - (dqMeta.checksums_passed || 0);
    const avgLink = seasons.length
      ? +(seasons.reduce((acc, s) => acc + s.assist_linkage_pct, 0) / seasons.length).toFixed(1)
      : 100;

    const seasonBars = seasons.map((s) => `
      <div class="dq-rule-row is-selected" style="cursor:default;">
        <span style="font-weight:700;font-size:0.84rem;color:var(--bbnz-ink);">${s.season} (${s.games}g)</span>
        <div class="dq-track">
          <div class="dq-fill" style="width:${s.assist_linkage_pct}%;"></div>
        </div>
        <strong style="text-align:right;font-size:0.8rem;font-variant-numeric:tabular-nums;color:var(--bbnz-blue);">${s.assist_linkage_pct}%</strong>
      </div>
    `).join("");

    const rows = seasons.map((s) => `
      <tr>
        <td><b>${s.season}</b> (${s.source})</td>
        <td class="num">${s.games}</td>
        <td class="num">${s.events.toLocaleString()}</td>
        <td class="num">${s.assist_linkage_pct}%</td>
        <td class="num">${s.box_assist_coverage_pct ?? s.assist_linkage_pct}%</td>
        <td class="num">${s.checksums_passed ?? s.games}/${s.checksums_run ?? s.games}</td>
      </tr>
    `).join("");

    healthBody.innerHTML = `
      <div class="health-layout">
        <div class="health-gauge-card">
          <span class="tag" style="margin-bottom:0.85rem;">Live public feed</span>
          ${renderRadialGaugeSvg(avgLink, gaugeLabel, "#1d5fb8")}
          <p style="margin:0.85rem 0 0;font-size:0.84rem;color:var(--bbnz-muted);">
            ${dqMeta.checksums_passed || 0} of ${dqMeta.checksums_run || 0} box-score checksums passed (${failed} upstream score mismatch caught).
          </p>
        </div>
        <div class="health-bars">
          <div style="font-size:0.78rem;color:var(--bbnz-muted);margin-bottom:0.25rem;">
            ${feedSourceLabel}
          </div>
          ${seasonBars}
        </div>
      </div>

      <details class="audit-drawer" open>
        <summary>Season-by-season checksums (${feedTitle})</summary>
        <div class="audit-drawer-body">
          <div class="table-scroll">
            <table class="paper-table">
              <thead><tr><th>Season</th><th class="num">Games</th><th class="num">Events</th><th class="num">FG link %</th><th class="num">Box AST %</th><th class="num">Checks</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      </details>
    `;
  }

  btnNrf.addEventListener("click", () => {
    activeDqMode = "nrf";
    renderHealthGate();
  });
  btnSals.addEventListener("click", () => {
    activeDqMode = "sals";
    renderHealthGate();
  });
  btnTauihi.addEventListener("click", () => {
    activeDqMode = "tauihi";
    renderHealthGate();
  });
  btnAnbl.addEventListener("click", () => {
    activeDqMode = "anbl";
    renderHealthGate();
  });

  renderStickyBeat("0");
  renderHealthGate();
  return mountTabScrolly(container, { govLadder: renderStickyBeat });
}
