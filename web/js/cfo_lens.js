import { mountTabScrolly } from "./scrolly.js";

function renderRevenueCompositionSvg(lines, stepId) {
  const maxRev = Math.max(...lines.map((r) => r.y2025));
  const rowH = 29;
  const topPad = 10;
  const barX = 198;
  const maxBarW = 295;

  const isTopTwo = (r) => r.line.includes("Betting") || r.line.includes("Sponsorship");
  const isDrops = (r) => r.yoy_pct !== null && r.yoy_pct < 0;

  const rows = lines.map((r, i) => {
    const y = topPad + i * rowH;
    const w = Math.max(6, Math.round((r.y2025 / maxRev) * maxBarW));
    const yoy = r.yoy_pct === null ? "new" : `${r.yoy_pct > 0 ? "+" : ""}${r.yoy_pct}%`;

    let active = true;
    let fill = "#1d5fb8";
    let deltaColor = "#5a6270";

    if (stepId === "0") {
      active = isTopTwo(r);
      fill = active ? "#1d5fb8" : "#dce2ec";
      deltaColor = active ? "#1d5fb8" : "#94a3b8";
    } else if (stepId === "1") {
      active = isDrops(r);
      fill = active ? "#c2410c" : "#dce2ec";
      deltaColor = active ? "#c2410c" : "#94a3b8";
    } else {
      active = !isDrops(r);
      fill = isDrops(r) ? "#e86a33" : "#1d5fb8";
      deltaColor = isDrops(r) ? "#c2410c" : "#090b0e";
    }

    const op = active ? "1" : "0.52";
    const textCol = active ? "#090b0e" : "#8b93a1";

    return `
      <g opacity="${op}" style="transition:opacity 300ms ease;">
        <text x="0" y="${y + 14}" font-family="var(--font-sans)" font-size="11.5" font-weight="${active ? "700" : "500"}" fill="${textCol}">${r.line}</text>
        <rect x="${barX}" y="${y + 4}" width="${maxBarW}" height="13" fill="#f1f4f9" rx="1.5" />
        <rect x="${barX}" y="${y + 4}" width="${w}" height="13" fill="${fill}" rx="1.5" style="transition:fill 300ms ease;" />
        <text x="${barX + maxBarW + 10}" y="${y + 14}" font-family="var(--font-sans)" font-size="11" font-weight="700" fill="${deltaColor}">$${(r.y2025 / 1e6).toFixed(2)}M (${yoy})</text>
      </g>
    `;
  }).join("");

  return `
    <svg viewBox="0 0 640 ${topPad + lines.length * rowH + 6}" style="width:100%;height:auto;display:block;" aria-label="FY25 Audited Revenue Composition">
      ${rows}
    </svg>
  `;
}

function renderTrajectorySvg(summary3yr, selectedYear) {
  const w = 680;
  const h = 260;
  const padL = 62;
  const padR = 46;
  const padT = 26;
  const padB = 40;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxVal = 20e6;
  const xPos = summary3yr.map((_, idx) => Math.round(padL + (idx / (summary3yr.length - 1)) * plotW));
  const yVal = (v) => Math.round(padT + plotH - (v / maxVal) * plotH);

  const revPts = summary3yr.map((y, i) => `${xPos[i]},${yVal(y.revenue)}`).join(" ");
  const expPts = summary3yr.map((y, i) => `${xPos[i]},${yVal(y.expenses)}`).join(" ");
  const netPts = summary3yr.map((y, i) => `${xPos[i]},${yVal(y.net_assets)}`).join(" ");

  const areaPath = `M ${xPos[0]},${yVal(summary3yr[0].revenue)} L ${xPos[1]},${yVal(summary3yr[1].revenue)} L ${xPos[2]},${yVal(summary3yr[2].revenue)} L ${xPos[2]},${padT + plotH} L ${xPos[0]},${padT + plotH} Z`;

  const gridLines = [5e6, 10e6, 15e6, 20e6].map((v) => {
    const yy = yVal(v);
    return `
      <line x1="${padL}" y1="${yy}" x2="${w - padR}" y2="${yy}" stroke="#e2e6ee" stroke-width="1" />
      <text x="${padL - 10}" y="${yy + 4}" text-anchor="end" font-family="var(--font-sans)" font-size="10.5" fill="#5a6270">$${Math.round(v / 1e6)}M</text>
    `;
  }).join("");

  const dots = summary3yr.map((y, i) => {
    const isSel = y.year === selectedYear;
    const x = xPos[i];
    return `
      <line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="${isSel ? "#1d5fb8" : "#e2e6ee"}" stroke-width="${isSel ? "1.5" : "1"}" stroke-dasharray="${isSel ? "" : "3 3"}" />
      <circle cx="${x}" cy="${yVal(y.revenue)}" r="${isSel ? 6.5 : 4.5}" fill="#1d5fb8" stroke="#ffffff" stroke-width="2" />
      <circle cx="${x}" cy="${yVal(y.expenses)}" r="${isSel ? 6 : 4}" fill="#5a6270" stroke="#ffffff" stroke-width="1.5" />
      <circle cx="${x}" cy="${yVal(y.net_assets)}" r="${isSel ? 6 : 4}" fill="#090b0e" stroke="#ffffff" stroke-width="1.5" />
      <text x="${x}" y="${h - 14}" text-anchor="middle" font-family="var(--font-sans)" font-size="13.5" font-weight="700" fill="${isSel ? "#1d5fb8" : "#090b0e"}">FY${y.year}</text>
      <text x="${x}" y="${yVal(y.revenue) - 11}" text-anchor="middle" font-family="var(--font-sans)" font-size="11" font-weight="700" fill="#1d5fb8">$${(y.revenue / 1e6).toFixed(2)}M</text>
    `;
  }).join("");

  return `
    <svg class="draw-on-view" viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" aria-label="FY23 to FY25 Consolidated Revenue, Expenses and Net Assets">
      <defs>
        <linearGradient id="cfoRevGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1d5fb8" stop-opacity="0.18" />
          <stop offset="100%" stop-color="#1d5fb8" stop-opacity="0.01" />
        </linearGradient>
      </defs>
      ${gridLines}
      <path d="${areaPath}" fill="url(#cfoRevGrad)" />
      <polyline points="${revPts}" fill="none" stroke="#1d5fb8" stroke-width="3" stroke-linecap="round" />
      <polyline points="${expPts}" fill="none" stroke="#5a6270" stroke-width="2.2" stroke-dasharray="5 4" />
      <polyline points="${netPts}" fill="none" stroke="#090b0e" stroke-width="2.4" />
      ${dots}
    </svg>
  `;
}

function renderLevyWaterfallSvg(expectedGross, captured, uncollected) {
  const maxVal = Math.max(100000, expectedGross);
  const scale = (v) => Math.max(8, Math.round((v / maxVal) * 130));
  const hExp = scale(expectedGross);
  const hCap = scale(captured);
  const hGap = Math.max(4, hExp - hCap);
  const base = 160;

  return `
    <svg viewBox="0 0 480 205" style="width:100%;height:auto;display:block;" aria-label="Development Levy Waterfall">
      <line x1="22" y1="${base}" x2="458" y2="${base}" stroke="#1f242e" stroke-width="1" />
      <rect x="44" y="${base - hExp}" width="98" height="${hExp}" fill="#7ab3e8" rx="1.5" />
      <text x="93" y="${base - hExp - 10}" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="700" fill="#7ab3e8">$${expectedGross.toLocaleString()}</text>
      <text x="93" y="180" text-anchor="middle" font-family="var(--font-sans)" font-size="11.5" font-weight="700" fill="#ffffff">Expected gross</text>
      <text x="93" y="195" text-anchor="middle" font-family="var(--font-sans)" font-size="10" fill="#9ca3af">GameDay model</text>

      <line x1="142" y1="${base - hExp}" x2="190" y2="${base - hExp}" stroke="#475569" stroke-dasharray="3 3" />
      <rect x="190" y="${base - hExp}" width="98" height="${hGap}" fill="#e86a33" rx="1.5" />
      <text x="239" y="${base - hExp - 10}" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="700" fill="#e86a33">-$${uncollected.toLocaleString()}</text>
      <text x="239" y="180" text-anchor="middle" font-family="var(--font-sans)" font-size="11.5" font-weight="700" fill="#ffffff">Uncollected</text>
      <text x="239" y="195" text-anchor="middle" font-family="var(--font-sans)" font-size="10" fill="#e86a33">Capture gap</text>

      <line x1="288" y1="${base - hCap}" x2="336" y2="${base - hCap}" stroke="#475569" stroke-dasharray="3 3" />
      <rect x="336" y="${base - hCap}" width="98" height="${hCap}" fill="#ffffff" rx="1.5" />
      <text x="385" y="${base - hCap - 10}" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="700" fill="#ffffff">$${captured.toLocaleString()}</text>
      <text x="385" y="180" text-anchor="middle" font-family="var(--font-sans)" font-size="11.5" font-weight="700" fill="#ffffff">Cash received</text>
      <text x="385" y="195" text-anchor="middle" font-family="var(--font-sans)" font-size="10" fill="#9ca3af">GL yield</text>
    </svg>
  `;
}

export function initCfoLens(container, insightsData) {
  if (!insightsData?.financials) {
    container.innerHTML = `<div class="chapter-light"><div class="chapter-inner"><p>Financials dataset unavailable.</p></div></div>`;
    return { refresh() {} };
  }

  const fin = insightsData.financials;
  let selectedYear = 2025;
  const levyState = {
    players: 60000,
    u14Pct: 40,
    teenPct: 35,
    capturePct: 82,
  };

  const threeYrRows = fin.summary_3yr.map((y) => `
    <tr>
      <td><b>FY${y.year}</b><br /><span style="font-size:0.74rem;color:var(--bbnz-muted);">${y.basis}</span></td>
      <td class="num">$${y.revenue.toLocaleString()}</td>
      <td class="num">$${y.expenses.toLocaleString()}</td>
      <td class="num">$${y.surplus.toLocaleString()} (${y.margin_pct}%)</td>
      <td class="num">$${y.net_assets.toLocaleString()}</td>
    </tr>
  `).join("");

  container.innerHTML = `
    <nav class="chapter-rail" aria-label="Chapter progress">
      <button class="chapter-dot is-active" data-target="cfo-ch-1" title="Headline financials" type="button"></button>
      <button class="chapter-dot" data-target="cfo-ch-2" title="Revenue breakdown" type="button"></button>
      <button class="chapter-dot" data-target="cfo-ch-3" title="Three-year trend" type="button"></button>
      <button class="chapter-dot" data-target="cfo-ch-4" title="Levy calculator" type="button"></button>
    </nav>

    <section id="cfo-ch-1" class="story-chapter chapter-dark chapter-hero">
      <div class="chapter-inner">
        <div class="reveal">
          <p class="hero-kicker">BBNZ Financials (FY23 to FY25) · Audited Annual Reports</p>
          <h2 class="hero-display">
            <span class="hero-display-num" data-count-to="18.31" data-prefix="$" data-suffix="M" data-decimals="2">$18.31M</span>
            <span style="color:var(--bbnz-ice);">revenue in FY25 (+10.2%).</span>
          </h2>
          <p class="hero-lead">
            Audited numbers from BBNZ's 2024 and 2025 Annual Reports ($18,308,610 exact in FY25),
            paired with a 6-sheet Excel reconciliation workbook and a quick levy calculator.
          </p>

          <div class="hero-actions">
            <a class="bbnz-cta" href="downloads/BBNZ_CFO_Reconciliation_Pack.xlsx" download>
              Download 6-sheet financial workbook (.xlsx)
            </a>
            <span style="font-size:0.84rem;color:#9ca3af;">
              9 live formula checks · Non-Exchange / Exchange split · No macros
            </span>
          </div>

          <div class="hero-stat-strip">
            <div>
              <div class="hero-kpi-label">FY25 surplus</div>
              <div class="hero-kpi-val is-ice" data-count-to="1.31" data-prefix="$" data-suffix="M" data-decimals="2">$1.31M</div>
              <div class="hero-kpi-note">${fin.surplus_margin_pct}% margin · $${(fin.net_assets_2025 / 1e6).toFixed(2)}M net assets (+85.7% since FY23)</div>
            </div>
            <div>
              <div class="hero-kpi-label">Sport NZ grant</div>
              <div class="hero-kpi-val is-ember">-33.3%</div>
              <div class="hero-kpi-note">Down from $2.30M to $1.53M YoY; Gaming Trusts also down -33.0%</div>
            </div>
            <div>
              <div class="hero-kpi-label">Data &amp; Digital spend</div>
              <div class="hero-kpi-val" data-count-to="${fin.data_digital_strategy_cost_2025}" data-prefix="$">$${fin.data_digital_strategy_cost_2025.toLocaleString()}</div>
              <div class="hero-kpi-note">New line item in FY25 (+$${fin.expected_credit_loss_2025.toLocaleString()} expected credit loss)</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="cfo-ch-2" class="story-chapter chapter-light">
      <div class="chapter-inner" data-scrolly-group="cfoRevenue">
        <div class="reveal">
          <p class="eyebrow">Revenue mix</p>
          <h2 class="chapter-h2">Where the money comes from, and what moved</h2>
          <p class="chapter-lead">
            Top-line income grew 10.2%, though the mix shifted away from traditional grants toward commercial and statutory lines.
          </p>
        </div>

        <div class="scrolly-grid">
          <div class="scrolly-steps">
            <article class="scrolly-step is-active" data-step="0">
              <span class="step-badge">1. Concentration</span>
              <h3>Two lines bring in 60.8% of total revenue.</h3>
              <p>
                Sports Betting Commission ($5.62M, +25.5%) and Sponsorship incl. in-kind ($5.51M, +5.8%) make up
                $11.13M of the $18.31M total. Services revenue also jumped +21.5% to $3.13M.
              </p>
            </article>

            <article class="scrolly-step is-alert-step" data-step="1">
              <span class="step-badge">2. Grant drops</span>
              <h3>Sport NZ and Gaming Trusts both fell a third.</h3>
              <p>
                Sport NZ funding dropped -33.3% (-$767k) and Gaming Trust funding fell -33.0% (-$243k) in one year,
                over a $1.01M swing. That puts real pressure on clean league and levy cash tracking.
              </p>
            </article>

            <article class="scrolly-step" data-step="2">
              <span class="step-badge">3. Audited split</span>
              <h3>Exchange vs Non-Exchange, plus the FY24 re-class.</h3>
              <p>
                The 2025 Annual Report (AR25) splits Public Benefit Entity (PBE) income into Non-Exchange ($8,867,430, 48.4%) and Exchange ($9,441,179 line sum vs $9,441,180
                printed $1 rounding), and re-classed FY24 comparatives ($668,079 moved from Offshore Wagering to Services).
              </p>
            </article>
          </div>

          <div class="scrolly-sticky">
            <div class="sticky-frame reveal">
              <div class="step-pills">
                <button class="step-pill is-active" data-step-jump="0" type="button">1. Top 60.8%</button>
                <button class="step-pill" data-step-jump="1" type="button">2. -33% grants</button>
                <button class="step-pill" data-step-jump="2" type="button">3. Audited split</button>
              </div>
              <div id="cfo-sticky-canvas"></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="cfo-ch-3" class="story-chapter chapter-tint">
      <div class="chapter-inner">
        <div class="reveal" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;">
          <div>
            <p class="eyebrow">Three-year numbers</p>
            <h2 class="chapter-h2">Revenue, expenses &amp; net assets (FY23 to FY25)</h2>
            <p class="chapter-lead">
              Click any financial year to see the exact numbers and net-asset roll-forward, or open the full table underneath.
            </p>
          </div>
          <div class="toggle-group">
            <button class="toggle-btn" data-yr="2023" type="button">FY2023</button>
            <button class="toggle-btn" data-yr="2024" type="button">FY2024</button>
            <button class="toggle-btn is-active" data-yr="2025" type="button">FY2025</button>
          </div>
        </div>

        <div id="cfo-trajectory-wrap" class="reveal" style="margin-top:1.75rem;"></div>

        <details class="audit-drawer reveal">
          <summary>View full 3-year audited table &amp; first-90-day questions</summary>
          <div class="audit-drawer-body">
            <div class="table-scroll" style="margin-top:0.85rem;">
              <table class="paper-table">
                <thead>
                  <tr><th>Financial year</th><th class="num">Revenue</th><th class="num">Expenses</th><th class="num">Surplus (margin)</th><th class="num">Net assets</th></tr>
                </thead>
                <tbody>
                  ${threeYrRows}
                  <tr class="subtotal-row"><td>FY25 Non-Exchange subtotal (AR25)</td><td class="num">$8,867,430</td><td class="num">-</td><td class="num">48.4%</td><td class="num">Audited</td></tr>
                  <tr class="subtotal-row"><td>FY25 Exchange subtotal (AR25)</td><td class="num">$9,441,179*</td><td class="num">-</td><td class="num">51.6%</td><td class="num">Printed $9,441,180</td></tr>
                </tbody>
              </table>
            </div>
            <p style="margin:0.75rem 0;font-size:0.84rem;color:var(--bbnz-muted);">${fin.re_presentation_note}</p>
            <p class="eyebrow" style="margin-top:0.9rem;">Three questions I'd look at in the first 90 days</p>
            <ul style="margin:0.4rem 0 0;padding-left:1.15rem;font-size:0.88rem;color:var(--bbnz-ink);">
              ${fin.cfo_questions.map((q) => `<li style="margin-bottom:0.25rem;">${q}</li>`).join("")}
            </ul>
          </div>
        </details>
      </div>
    </section>

    <section id="cfo-ch-4" class="story-chapter chapter-dark">
      <div class="chapter-inner">
        <div class="reveal" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;">
          <div>
            <p class="eyebrow">Levy reconciliation</p>
            <h2 class="chapter-h2">Development Levy calculator ($5 / $10 / $15)</h2>
            <p class="chapter-lead">
              Brought in on 1 Jan 2025 ($5 U14 / $10 15-19 / $15 20+). Audited Membership Fees went up +$94,764 in FY25 ($213,900 to $308,664). Adjust the sliders below to see how capture rate drives expected cash.
            </p>
          </div>
          <span class="tag tag-dark">Assumptions model</span>
        </div>

        <div class="studio-grid reveal">
          <div class="dark-plate">
            <div style="display:flex;flex-direction:column;gap:1.1rem;">
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:0.3rem;">
                  <span>Registered GameDay players</span>
                  <strong id="levy-players-val" style="color:var(--bbnz-ice);font-variant-numeric:tabular-nums;">60,000</strong>
                </div>
                <input id="levy-players-input" class="studio-range" type="range" min="35000" max="95000" step="1000" value="60000" />
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:0.3rem;">
                  <span>Association collection rate</span>
                  <strong id="levy-capture-val" style="color:var(--bbnz-ice);font-variant-numeric:tabular-nums;">82%</strong>
                </div>
                <input id="levy-capture-input" class="studio-range" type="range" min="55" max="100" step="1" value="82" />
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:0.3rem;">
                  <span>U14 share ($5 levy)</span>
                  <strong id="levy-u14-val" style="color:#ffffff;font-variant-numeric:tabular-nums;">40%</strong>
                </div>
                <input id="levy-u14-input" class="studio-range" type="range" min="20" max="60" step="5" value="40" />
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:0.3rem;">
                  <span>15-19 share ($10 levy)</span>
                  <strong id="levy-teen-val" style="color:#ffffff;font-variant-numeric:tabular-nums;">35%</strong>
                </div>
                <input id="levy-teen-input" class="studio-range" type="range" min="15" max="50" step="5" value="35" />
              </div>

              <div id="levy-adult-note" style="font-size:0.82rem;color:#9ca3af;font-variant-numeric:tabular-nums;"></div>

              <div style="padding-top:0.5rem;border-top:1px solid var(--bbnz-border-dark);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;">
                <span style="font-size:0.82rem;color:#9ca3af;">Full sensitivity grid is in the Excel pack.</span>
                <a class="bbnz-cta bbnz-cta-secondary" href="downloads/BBNZ_CFO_Reconciliation_Pack.xlsx" download style="padding:0.5rem 0.9rem;font-size:0.86rem;">
                  Download workbook (.xlsx)
                </a>
              </div>
            </div>
          </div>

          <div class="dark-plate">
            <div class="studio-kpis">
              <div class="studio-kpi"><span>Expected gross</span><strong id="levy-expected-out" style="color:var(--bbnz-ice);">-</strong></div>
              <div class="studio-kpi"><span>Uncollected</span><strong id="levy-gap-out" style="color:var(--signal-ember);">-</strong></div>
              <div class="studio-kpi"><span>Cash received</span><strong id="levy-remitted-out">-</strong></div>
            </div>
            <div id="levy-waterfall-box"></div>
          </div>
        </div>
      </div>
    </section>
  `;

  const stickyCanvas = container.querySelector("#cfo-sticky-canvas");
  function renderRevenueBeat(stepId) {
    const headings = {
      "0": "Top two lines carry 60.8% ($11.13M / $18.31M)",
      "1": "Sport NZ (-33.3%) and Gaming Trusts (-33.0%) fell sharply",
      "2": "AR25 split: Non-Exchange ($8.87M) vs Exchange ($9.44M)",
    };
    const footerHtml = stepId === "2"
      ? `<div style="margin-top:0.6rem;padding:0.6rem 0.8rem;background:var(--bbnz-platinum);border-left:3px solid var(--bbnz-blue);font-size:0.78rem;line-height:1.45;color:var(--bbnz-ink);">
           <b>AR25 note:</b> ${fin.re_presentation_note}
         </div>`
      : "";
    stickyCanvas.innerHTML = `
      <div style="margin-bottom:0.45rem;">
        <span class="tag">Audited FY25 lines</span>
        <h3 style="margin:0.3rem 0 0.1rem;font-family:var(--font-display);font-size:1.3rem;font-weight:600;letter-spacing:-0.02em;">${headings[stepId] || headings["0"]}</h3>
      </div>
      ${renderRevenueCompositionSvg(fin.revenue_lines, stepId)}
      ${footerHtml}
    `;
  }

  const trajWrap = container.querySelector("#cfo-trajectory-wrap");
  function renderTrajectoryCard() {
    const yr = fin.summary_3yr.find((y) => y.year === selectedYear) || fin.summary_3yr[2];
    container.querySelectorAll("[data-yr]").forEach((btn) => {
      btn.classList.toggle("is-active", Number(btn.dataset.yr) === selectedYear);
    });
    trajWrap.innerHTML = `
      <div class="sticky-frame">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1rem;padding-bottom:0.9rem;margin-bottom:0.9rem;border-bottom:1px solid var(--bbnz-border-light);">
          <div>
            <span class="tag">FY${yr.year}</span>
            <span style="margin-left:0.5rem;font-size:0.84rem;color:var(--bbnz-muted);">${yr.basis}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:1.35rem;font-size:0.84rem;font-variant-numeric:tabular-nums;">
            <span>Revenue: <b style="color:var(--bbnz-blue);">$${yr.revenue.toLocaleString()}</b></span>
            <span>Surplus: <b>$${yr.surplus.toLocaleString()} (${yr.margin_pct}%)</b></span>
            <span>Net assets: <b>$${yr.net_assets.toLocaleString()}</b></span>
          </div>
        </div>
        ${renderTrajectorySvg(fin.summary_3yr, selectedYear)}
      </div>
    `;
  }

  container.querySelectorAll("[data-yr]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedYear = Number(btn.dataset.yr);
      renderTrajectoryCard();
    });
  });

  function updateLevyModel() {
    const adultPct = Math.max(0, 100 - levyState.u14Pct - levyState.teenPct);
    const u14Players = Math.round(levyState.players * (levyState.u14Pct / 100));
    const teenPlayers = Math.round(levyState.players * (levyState.teenPct / 100));
    const adultPlayers = Math.max(0, levyState.players - u14Players - teenPlayers);

    const expectedGross = u14Players * 5 + teenPlayers * 10 + adultPlayers * 15;
    const captured = Math.round(expectedGross * (levyState.capturePct / 100));
    const uncollected = expectedGross - captured;

    container.querySelector("#levy-players-val").textContent = levyState.players.toLocaleString();
    container.querySelector("#levy-capture-val").textContent = `${levyState.capturePct}%`;
    container.querySelector("#levy-u14-val").textContent = `${levyState.u14Pct}%`;
    container.querySelector("#levy-teen-val").textContent = `${levyState.teenPct}%`;
    container.querySelector("#levy-adult-note").textContent =
      `Remaining 20+ Senior share ($15): ${adultPct}% (${adultPlayers.toLocaleString()} players)`;

    container.querySelector("#levy-expected-out").textContent = `$${expectedGross.toLocaleString()}`;
    container.querySelector("#levy-gap-out").textContent = `-$${uncollected.toLocaleString()}`;
    container.querySelector("#levy-remitted-out").textContent = `$${captured.toLocaleString()}`;
    container.querySelector("#levy-waterfall-box").innerHTML = renderLevyWaterfallSvg(expectedGross, captured, uncollected);
  }

  container.querySelector("#levy-players-input").addEventListener("input", (e) => {
    levyState.players = Number(e.target.value);
    updateLevyModel();
  });
  container.querySelector("#levy-capture-input").addEventListener("input", (e) => {
    levyState.capturePct = Number(e.target.value);
    updateLevyModel();
  });
  container.querySelector("#levy-u14-input").addEventListener("input", (e) => {
    levyState.u14Pct = Math.min(80, Number(e.target.value));
    if (levyState.u14Pct + levyState.teenPct > 95) {
      levyState.teenPct = 95 - levyState.u14Pct;
      container.querySelector("#levy-teen-input").value = String(levyState.teenPct);
    }
    updateLevyModel();
  });
  container.querySelector("#levy-teen-input").addEventListener("input", (e) => {
    levyState.teenPct = Math.min(95 - levyState.u14Pct, Number(e.target.value));
    e.target.value = String(levyState.teenPct);
    updateLevyModel();
  });

  renderRevenueBeat("0");
  renderTrajectoryCard();
  updateLevyModel();
  return mountTabScrolly(container, { cfoRevenue: renderRevenueBeat });
}
