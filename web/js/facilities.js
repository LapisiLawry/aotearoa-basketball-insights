import { mountTabScrolly } from "./scrolly.js";

function displayRegion(name) {
  if (name === "Gisborne Tairawhiti") return "Gisborne Tairāwhiti";
  if (name === "Manawatu") return "Manawatū";
  return name;
}

const REGIONAL_PROFILES = {
  "Auckland": {
    venues: "Spark Arena, Eventfinda Stadium, The Trusts Arena, Pulman Arena, ASB Stadium Auckland (NFS App. B)",
    associations: "Auckland, Harbour, Waitākere West, Counties Manukau, Franklin",
    quote: "Referees are such an important part of the game as the game cannot take place without them, so we are constantly developing new referees.",
    quoteBy: "Franklin Basketball (Officiating page)",
    reality: "Projects -117 FTE by 2038 (NFS p.37); p.20 prints 73 for Auckland (flagged for v1.1 reconciliation). Associations still have to ration evening slots, pushing junior and women's competitions late.",
    refs: "Franklin runs beginner Kiwi Hoops referee courses alongside BBNZ's zero-tolerance sideline stance (Basketball for All Action Plan, p.25) to keep student officials progressing.",
    actions: [
      "Target 2038 +117 FTE need with South and West Auckland multi-court hubs rather than single-court annexes.",
      "Unlock closed secondary school gyms (176 nationwide aren't open for community tip-offs).",
      "Match GameDay postcode demand to council Long-Term Plan growth corridors.",
    ],
  },
  "Waikato": {
    venues: "Claudelands Arena, Taupō Events Centre, The Peak (Rototuna), University of Waikato (NFS App. B)",
    associations: "Waikato Basketball, Thames Valley",
    quote: "Basketball in Aotearoa continues to grow faster than any other major sport, yet our access to quality, fit-for-purpose facilities has not kept pace.",
    quoteBy: "Belinda Edwards, BBNZ CEO (NFS v1.0, p.9)",
    reality: "Projected shortfall of 22 FTE courts by 2038 (NFS p.37) as winter indoor demand clashes across basketball, netball, and volleyball.",
    refs: "Under BBNZ's Basketball for All Action Plan (p.25), multi-sport venues benefit from clear referee recruitment and school-hub mentorship across weeknight grades.",
    actions: [
      "Expand shared-use agreements with large Hamilton secondary schools for weeknight leagues.",
      "Anchor Waikato Regional Active Spaces submissions around the -22 FTE indoor benchmark gap.",
      "Combine covered outdoor courts (3x3 / Hoops in Parks) to absorb casual daytime demand.",
    ],
  },
  "Bay of Plenty": {
    venues: "Mercury Baypark Arena, Haumaru Sport Centre (4 indoor courts), Rotorua Energy Events Centre, QE Youth Centre (NFS App. B)",
    associations: "Tauranga City Basketball, Rotorua, Whakatāne",
    quote: "Both our city's population and participation in indoor sports is on the rise, so Haumaru adds much-needed court space to the recreation network across Tauranga.",
    quoteBy: "Mahé Drysdale, Mayor of Tauranga (Tauranga City Council Newsbeat, 16 May 2025)",
    reality: "Projects -15 FTE by 2038 (NFS p.37). Haumaru Sport Centre opened 12 May 2025 (~$28M, 4 indoor courts, over 3,000 at open day), easing some Tauranga pressure while peak-hour waitlists remain.",
    refs: "High tournament and weeknight volume across Tauranga and Rotorua reinforces BBNZ's 876 referee development touchpoints (AR24) for local associations.",
    actions: [
      "Build out Tauranga and Rotorua shared court access around the -15 FTE 2038 gap.",
      "Formalise Whakatāne and Rotorua school-gym block bookings to protect U14/U16 tip times.",
      "Track participant retention after Haumaru's May 2025 opening using unified registration records.",
    ],
  },
  "Northland": {
    venues: "ASB Stadium Whangārei, Otangarei & Ahipara community courts (NFS App. B)",
    associations: "Northland Basketball (Whangārei & Far North)",
    quote: "Great basketball facilities are about more than courts and buildings. They're places where people connect, communities grow, and the game has the opportunity to thrive.",
    quoteBy: "BBNZ National Facilities Strategy v1.0, p.45",
    reality: "Small -5 FTE gap hides huge travel distances between Whangārei, Kerikeri, and Kaitāia, making local access just as critical as total court count.",
    refs: "Growing local marae, school, and outdoor hubs reduces travel strain on volunteer coaches and lets BBNZ beginner referee courses anchor closer to home.",
    actions: [
      "Back covered outdoor courts and marae-linked Hoops in Parks projects outside Whangārei.",
      "Use regional sporting facility rates and community trust funding to co-fund school access.",
      "Pair BBNZ Kiwi Hoops community activators with beginner Kiwi Hoops referee courses.",
    ],
  },
  "Gisborne Tairawhiti": {
    venues: "YMCA Gisborne, Waikanae Beach Hoops in Parks, school gyms & marae (NFS p.24)",
    associations: "Gisborne Basketball",
    quote: "Mā te mahi ngātahi, ka tutuki ai ngā wawata. (Through working together, our aspirations will be realised.)",
    quoteBy: "BBNZ National Facilities Strategy v1.0, p.34",
    reality: "A -2 FTE gap in a region of six benchmark courts means one closed or aging gym removes roughly a quarter of indoor capacity.",
    refs: "The Waikanae Beach Hoops in Parks Te Tiriti case study (NFS p.24) brought together BBNZ, Whiti Ora Tairāwhiti, and Gisborne District Council around shared community leadership.",
    actions: [
      "Extend the Waikanae Beach Hoops in Parks partnership model (BBNZ, Whiti Ora Tairāwhiti, GDC) to more covered courts.",
      "Protect YMCA and secondary school indoor floors through joint council maintenance grants.",
      "Track school-to-club transitions cleanly with Māori Data Sovereignty guardrails.",
    ],
  },
  "Hawke's Bay": {
    venues: "Pettigrew Green Arena, Hastings Sports Centre, Flaxmere Hoops in Parks (3 sites, NFS p.27)",
    associations: "Basketball Hawke's Bay",
    quote: "This project simply wouldn't have happened without collaboration from the outset - it's a true example of what's possible when we work together.",
    quoteBy: "Daniel Dawick, National Facilities and Special Projects Lead, BBNZ (NFS v1.0, p.27)",
    reality: "Sitting 1 FTE court short of 2038 demand (21 vs 22), Flaxmere placed 3 Hoops in Parks sites within a 15-minute walk so tamariki aren't locked out of casual courts (NFS p.27).",
    refs: "Pettigrew Green's national-tier hosting pairs with BBNZ beginner referee development pathways (AR24: 876 national ref dev actions) to support local association leagues.",
    actions: [
      "Scale the Flaxmere 3-site walkable Hoops in Parks model (NFS p.27) to underserved suburbs.",
      "Upgrade multi-court power, tech, and storage at Hastings and Napier hubs (NFS p.45).",
      "Pipeline teenage players from Kiwi Hoops intros into entry-level junior referee roles.",
    ],
  },
  "Wellington": {
    venues: "Ākau Tangi Sports Centre, TSB Arena, Walter Nash Centre, Te Rauparaha Arena (NFS App. B)",
    associations: "Wellington, Hutt Valley, Porirua, Kāpiti",
    quote: "Our mission in 2025 is clear: build more courts... Whether at schools or in council facilities, every court will make a difference.",
    quoteBy: "Jordan Mills, Wellington Saints CEO (Courts in Schools initiative, 2025)",
    reality: "Paper break-even (71 supply vs 71 demand) hides peak-hour bottlenecks across four urban associations; Wellington Saints' Courts in Schools initiative targets school access directly.",
    refs: "High multi-court throughput at Ākau Tangi relies on cross-association referee scheduling aligned with BBNZ's Basketball for All Action Plan (p.25).",
    actions: [
      "Look past the 0 FTE headline to measure 4pm-8pm weekday youth court congestion directly.",
      "Partner with Wellington Saints' Courts in Schools and council hubs across Wellington, Lower Hutt, and Porirua.",
      "Ensure capital upgrades target aging legacy suburban gyms (>25 yrs old).",
    ],
  },
  "Whanganui": {
    venues: "Whanganui Sports Centre, Jubilee Stadium, Springvale Stadium (NFS App. B)",
    associations: "Basketball Whanganui",
    quote: "Great basketball facilities are about more than courts and buildings. They're places where people connect, communities grow, and the game has the opportunity to thrive.",
    quoteBy: "BBNZ National Facilities Strategy v1.0, p.45",
    reality: "Exact 2038 break-even (9 vs 9 FTE), so the real priority is keeping older wooden and synthetic floors safe and fit-for-purpose rather than adding new halls.",
    refs: "BBNZ's Basketball for All Action Plan (p.25) highlights volunteer and officiating sustainability across smaller regional centres alongside zero-tolerance sideline standards.",
    actions: [
      "Ring-fence renewal budgets for Springvale and school court surfaces (>25 yrs stock is 68% nationally).",
      "Keep junior tip-off times family-friendly to stop volunteer and ref burnout.",
      "Use simple BBNZ toolkit audit templates for district council asset plans.",
    ],
  },
  "Manawatu": {
    venues: "Fly Palmy Arena (Palmerston North, NFS App. B)",
    associations: "Basketball Manawatū",
    quote: "Think about how the venue will operate on a busy competition night.",
    quoteBy: "BBNZ National Facilities Strategy v1.0, p.45",
    reality: "Slim +1 FTE buffer makes Palmerston North a natural central North Island tournament hub when Auckland and Waikato run out of weekends.",
    refs: "Heavy Zone 3 tournament traffic connects with BBNZ AGM 2026 workshop story prompts on retaining teenage players and developing community referees.",
    actions: [
      "Co-market Fly Palmy Arena multi-court capacity for Zone 3 and national age-group tournaments.",
      "Modernise scorer-bench, tech, and storage setup for multi-day championships.",
      "Connect tertiary and Massey student populations into senior club officiating.",
    ],
  },
  "Taranaki": {
    venues: "TSB Stadium (3 courts), Tūparikino Active Community Hub (6 planned courts, p.21), Consortium schools",
    associations: "Basketball Taranaki",
    quote: "The Taranaki Facilities Consortium was created to bring the right people around the table early, so that facility projects are well thought out, collaborative and genuinely meet community needs.",
    quoteBy: "Marina Healey, Sport Taranaki Spaces & Places Lead (NFS v1.0, p.31)",
    reality: "Even with a +2 FTE paper surplus, 11-year-olds still play 9pm weeknight tip-offs (p.21). Tūparikino Active Community Hub (6 new courts alongside TSB Stadium's 3) and the 10-organisation Taranaki Facilities Consortium (p.31) tackle that crunch.",
    refs: "Early alignment across the 10-organisation consortium protects volunteer coaches, officials, and whānau from late-night travel between New Plymouth and South Taranaki.",
    actions: [
      "Deliver Tūparikino Active Community Hub's 6 new courts alongside TSB Stadium's 3 courts (NFS p.21) to end 9pm tip-offs for 11-year-olds.",
      "Channel joint council and philanthropic planning through the 10-organisation Taranaki Facilities Consortium (p.31).",
      "Build south and coastal Taranaki school-gym partnerships to balance weeknight hours.",
    ],
  },
  "Tasman": {
    venues: "Saxton Stadium, Trafalgar Centre, Marlborough Lines Stadium 2000 (NFS App. B)",
    associations: "Nelson Basketball, Marlborough Basketball",
    quote: "Great basketball facilities are about more than courts and buildings. They're places where people connect, communities grow, and the game has the opportunity to thrive.",
    quoteBy: "BBNZ National Facilities Strategy v1.0, p.45",
    reality: "A +7 FTE surplus anchored by Saxton Stadium and Trafalgar Centre coexists with local community efforts to upgrade older district venues.",
    refs: "Aligned with BBNZ's Basketball for All Action Plan (p.25) and Kiwi Hoops starter officiating modules across separate Nelson and Blenheim league nights.",
    actions: [
      "Maintain Trafalgar Centre, historic community halls, and school gyms alongside Saxton Stadium.",
      "Host South Island regional age-group qualifiers to turn +7 FTE headroom into association revenue.",
      "Track referee progression across Tasman's dispersed sub-regions.",
    ],
  },
  "Canterbury/West Coast": {
    venues: "Wolfbrook Arena, Parakiore Showcourt, Cowles Stadium, MainPower Stadium, Selwyn Sports Centre (NFS App. B)",
    associations: "Canterbury, North Canterbury, Mid/South Canterbury, West Coast",
    quote: "Most of our referees started out as players.",
    quoteBy: "BBNZ AGM 2026 workshop story prompt (retention & officiating)",
    reality: "A +12 FTE regional surplus cannot fix North Island shortages, while outer Selwyn growth and West Coast travel demand smart sub-regional planning around Parakiore and MainPower.",
    refs: "Supports BBNZ's 876 national referee development touchpoints (AR24) and Basketball for All Action Plan (p.25) across Christchurch metro, Selwyn, and West Coast grades.",
    actions: [
      "Differentiate Christchurch metro hubs (Wolfbrook, Parakiore) from West Coast and rural Canterbury access needs.",
      "Keep floor renewals scheduled across older 1970s/80s suburban stadiums.",
      "Track beginner-to-senior referee retention across booming Selwyn and North Canterbury leagues.",
    ],
  },
  "Southland": {
    venues: "SBS Stadium Southland, The Y Southland (modernised courts, NFS App. B)",
    associations: "Southland Basketball",
    quote: "Referees and bench officials are essential... quite simply, without the officials, there is no game!",
    quoteBy: "Basketball Southland (Referees page)",
    reality: "A +12 FTE surplus built around SBS Stadium Southland and modernised Y Southland courts gives Invercargill multi-court national tournament capacity.",
    refs: "Basketball Southland explicitly centres referee and bench-official recruitment alongside school competition alignment in Invercargill and rural hubs.",
    actions: [
      "Anchor national championship and Zone 4 tournaments at SBS Stadium Southland.",
      "Link eastern and rural Southland school courts into GameDay scheduling cleanly.",
      "Pair court availability with youth retention tracking (teenage drop-off monitoring).",
    ],
  },
  "Otago": {
    venues: "Edgar Centre (Dunedin, NFS App. B)",
    associations: "Basketball Otago, Central Otago, North Otago",
    quote: "We're struggling to keep teenagers in the game once they hit high school.",
    quoteBy: "BBNZ AGM 2026 workshop story prompt (teenage retention)",
    reality: "Highest regional buffer at +13 FTE (46 supply vs 33 demand) thanks to the multi-court Edgar Centre, though Queenstown-Lakes/Central Otago growth needs satellite capacity.",
    refs: "BBNZ's Basketball for All Action Plan (p.25) pairs multi-court tournament capacity at Edgar Centre with entry-level referee development.",
    actions: [
      "Plan proactive capacity for fast-growing Queenstown-Lakes alongside Dunedin's Edgar Centre.",
      "Use surplus Dunedin court hours to test teenage Sample -> Explore -> Connect retention pilots.",
      "Maintain backboard/floor compliance standards across secondary rural halls.",
    ],
  },
};

function renderCoverageRingSvg(ratioPct, isDeficit) {
  const r = 48;
  const circ = +(2 * Math.PI * r).toFixed(1);
  const clamped = Math.max(0, Math.min(100, ratioPct));
  const dash = +(circ * (clamped / 100)).toFixed(1);
  const stroke = isDeficit ? "#c2410c" : "#1d5fb8";
  return `
    <svg viewBox="0 0 128 128" width="114" height="114" style="flex-shrink:0;" aria-label="2038 coverage ${ratioPct}%">
      <circle cx="64" cy="64" r="${r}" fill="none" stroke="#e2e6ee" stroke-width="9" />
      <circle cx="64" cy="64" r="${r}" fill="none" stroke="${stroke}" stroke-width="9"
              stroke-linecap="round" stroke-dasharray="${dash} ${circ}"
              transform="rotate(-90 64 64)" style="transition:stroke-dasharray 500ms ease;" />
      <text x="64" y="64" text-anchor="middle" font-family="var(--font-sans)" font-size="24" font-weight="800" fill="#090b0e">${ratioPct}%</text>
      <text x="64" y="81" text-anchor="middle" font-family="var(--font-sans)" font-size="9.5" font-weight="600" fill="#5a6270">Coverage</text>
    </svg>
  `;
}

export function initFacilities(container, insightsData) {
  if (!insightsData?.facilities) {
    container.innerHTML = `<div class="chapter-light"><div class="chapter-inner"><p>Facilities dataset unavailable.</p></div></div>`;
    return { refresh() {} };
  }

  const fac = insightsData.facilities;
  const h = fac.headline;
  const allRegions = fac.regions_p37.slice().sort((a, b) => a.gap - b.gap);
  let filterMode = "all";
  let selectedName = allRegions[0].region;
  let detailTab = "facilities";

  container.innerHTML = `
    <nav class="chapter-rail" aria-label="Chapter progress">
      <button class="chapter-dot is-active" data-target="fac-ch-1" title="National shortfall" type="button"></button>
      <button class="chapter-dot" data-target="fac-ch-2" title="14-region breakdown" type="button"></button>
      <button class="chapter-dot" data-target="fac-ch-3" title="Association reality" type="button"></button>
    </nav>

    <section id="fac-ch-1" class="story-chapter chapter-dark chapter-hero">
      <div class="chapter-inner">
        <div class="reveal">
          <p class="hero-kicker">2038 Court Supply &amp; Facilities · National Facilities Strategy v1.0</p>
          <h2 class="hero-display">
            <span class="hero-display-num is-ember">${h.gross_regional_deficit} FTE</span>
            <span>court shortfall by 2038.</span>
          </h2>
          <p class="hero-lead">
            The ${h.net_national_shortfall} national net makes things look softer than they are.
            Six regions face a combined -164 FTE shortfall (led by Auckland at -117), masked by +${h.gross_regional_surplus} FTE of surplus in lower North and South Island regions.
          </p>

          <div class="hero-stat-strip">
            <div>
              <div class="hero-kpi-label">Total indoor courts</div>
              <div class="hero-kpi-val is-ice" data-count-to="${h.total_indoor_courts}">${h.total_indoor_courts.toLocaleString()}</div>
              <div class="hero-kpi-note">${h.community_use_fte} Full-Time Equivalent (FTE) community-use courts across NZ</div>
            </div>
            <div>
              <div class="hero-kpi-label">School courts open</div>
              <div class="hero-kpi-val">${h.school_courts_community_access} / ${h.school_indoor_courts}</div>
              <div class="hero-kpi-note">176 indoor school courts aren't open for community games</div>
            </div>
            <div>
              <div class="hero-kpi-label">Courts over 25 years old</div>
              <div class="hero-kpi-val is-ember" data-count-to="${h.courts_over_25_yrs_pct}" data-suffix="%">${h.courts_over_25_yrs_pct}%</div>
              <div class="hero-kpi-note">One-third over 50 years · ${h.school_participants_2025.toLocaleString()} secondary school players</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="fac-ch-2" class="story-chapter chapter-light">
      <div class="chapter-inner">
        <div class="reveal" style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;">
          <div>
            <p class="eyebrow">Regional comparison</p>
            <h2 class="chapter-h2">Court gaps across all 14 regions (1 : 7,800 ratio)</h2>
            <p class="chapter-lead">
              Ember left of zero means a projected shortfall; blue right of zero means a surplus. Click any region for local venues, community quotes, officiating context, and regional discussion points.
            </p>
          </div>
          <div class="toggle-group">
            <button id="fac-filter-all" class="toggle-btn is-active" type="button">All 14 regions</button>
            <button id="fac-filter-def" class="toggle-btn" type="button">6 deficit regions</button>
          </div>
        </div>

        <div class="facilities-grid reveal">
          <div>
            <div id="fac-diverging-list" style="display:flex;flex-direction:column;gap:0.25rem;"></div>
            <p style="margin:0.85rem 0 0;font-size:0.78rem;color:var(--bbnz-muted);">
              Source: Sport NZ 2023 via BBNZ National Facilities Strategy v1.0 (Nov 2026) p.37 (indicative only); BBNZ NFS Appendix B venues; BBNZ Annual Report 2024; BBNZ May 2026 AGM workshop prompts; Tauranga City Council Newsbeat (16 May 2025); Wellington Saints (2025); Basketball Southland; Franklin Basketball.
            </p>
          </div>

          <div class="scrolly-sticky">
            <div id="fac-detail" class="sticky-frame"></div>
          </div>
        </div>
      </div>
    </section>

    <section id="fac-ch-3" class="story-chapter chapter-dark">
      <div class="chapter-inner">
        <div class="reveal">
          <p class="eyebrow">What associations are dealing with</p>
          <blockquote class="mega-quote">"${fac.taranaki_quote}"</blockquote>
          <p style="margin:0.85rem 0 0;font-size:0.84rem;font-weight:600;color:var(--bbnz-ice);">
            Basketball Taranaki · BBNZ National Facilities Strategy v1.0, p.21
          </p>
        </div>

        <div class="dark-split reveal" style="margin-top:2.5rem;">
          <div class="dark-plate">
            <p class="eyebrow">Grassroots context</p>
            <h3 style="margin:0.35rem 0 0.6rem;font-family:var(--font-display);font-size:1.5rem;font-weight:600;letter-spacing:-0.02em;">Courtside scoring to national planning</h3>
            <p style="margin:0;font-size:0.92rem;color:#cbd5e1;line-height:1.62;">
              I used to do the manual scoring at Selwyn College and Macleans College games, follow the NZ Breakers,
              and have family who repped Taranaki. Good data here isn't just reporting; it helps local associations win real court hours.
            </p>
          </div>

          <div class="dark-plate">
            <p class="eyebrow">Small fix for v1.1 of the PDF</p>
            <h3 style="margin:0.35rem 0 0.6rem;font-family:var(--font-display);font-size:1.5rem;font-weight:600;letter-spacing:-0.02em;">Note for the next strategy update</h3>
            <p style="margin:0;font-size:0.92rem;color:#cbd5e1;line-height:1.62;">${fac.v1_1_note}</p>
          </div>
        </div>
      </div>
    </section>
  `;

  const listEl = container.querySelector("#fac-diverging-list");
  const detailEl = container.querySelector("#fac-detail");
  const btnAll = container.querySelector("#fac-filter-all");
  const btnDef = container.querySelector("#fac-filter-def");

  function renderDetailCard() {
    const cur = allRegions.find((r) => r.region === selectedName) || allRegions[0];
    const ratioPct = Math.round((cur.supply_fte / Math.max(1, cur.demand_fte)) * 100);
    const label = displayRegion(cur.region);
    const prof = REGIONAL_PROFILES[cur.region] || {
      venues: "Regional indoor stadium network",
      associations: "Affiliated BBNZ regional association",
      quote: fac.taranaki_quote,
      quoteBy: "Basketball Taranaki (NFS v1.0, p.21)",
      reality: "Balanced planning across indoor access, maintenance, and junior pathways.",
      refs: "Officiating retention and beginner Kiwi Hoops referee courses underpin weekend leagues.",
      actions: ["Match GameDay registration demand with council indoor planning."],
    };

    const statusTag = cur.gap < 0
      ? `<span class="tag tag-amber">Deficit (${cur.gap} FTE)</span>`
      : cur.gap === 0
        ? `<span class="tag">Break-even (0 FTE)</span>`
        : `<span class="tag">Surplus (+${cur.gap} FTE)</span>`;

    let tabBody = "";
    if (detailTab === "facilities") {
      tabBody = `
        <p style="margin:0;font-size:0.88rem;line-height:1.56;color:var(--bbnz-ink);">${prof.reality}</p>
        <blockquote class="detail-quote">
          "${prof.quote}"
          <cite>${prof.quoteBy}</cite>
        </blockquote>
        <div class="detail-meta-row">
          <div><span>Key venues</span><strong>${prof.venues}</strong></div>
          <div><span>Local associations</span><strong>${prof.associations}</strong></div>
        </div>
      `;
    } else if (detailTab === "refs") {
      tabBody = `
        <p style="margin:0;font-size:0.88rem;line-height:1.56;color:var(--bbnz-ink);">${prof.refs}</p>
        <blockquote class="detail-quote">
          "Most of our referees started out as players."
          <cite>BBNZ May 2026 AGM workshop story prompt</cite>
        </blockquote>
        <blockquote class="detail-quote" style="margin-top:0.5rem;">
          "Referees and bench officials are essential... quite simply, without the officials, there is no game!"
          <cite>Basketball Southland, referees page</cite>
        </blockquote>
        <p style="margin:0.45rem 0 0;font-size:0.78rem;color:var(--bbnz-muted);">
          National benchmark: 876 referee development participants (BBNZ Annual Report 2024).
        </p>
      `;
    } else {
      tabBody = `
        <p style="margin:0 0 0.35rem;font-size:0.82rem;color:var(--bbnz-muted);">
          Key regional discussion points &amp; pain points (from BBNZ NFS v1.0):
        </p>
        <ul class="detail-bullets">
          ${prof.actions.map((a) => `<li>${a}</li>`).join("")}
        </ul>
      `;
    }

    const plainBrief = [
      `${label} (BBNZ 2038 Facilities Strategy p.37): ${cur.demand_fte} FTE demand vs ${cur.supply_fte} FTE current supply (${cur.gap > 0 ? `+${cur.gap}` : cur.gap} FTE balance, ${ratioPct}% coverage).`,
      `Venues: ${prof.venues} (${prof.associations}).`,
      `Context: ${prof.reality}`,
      `Community voice: "${prof.quote}" (${prof.quoteBy}).`,
      `Priorities: ${prof.actions.join(" ")}`,
    ].join(" ");

    detailEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.4rem;">
        <span class="tag">Regional summary</span>
        ${statusTag}
      </div>
      <h3 style="margin:0 0 0.75rem;font-family:var(--font-display);font-size:1.75rem;font-weight:600;letter-spacing:-0.02em;">${label}</h3>

      <div style="display:flex;align-items:center;gap:1.15rem;margin-bottom:0.95rem;">
        ${renderCoverageRingSvg(ratioPct, cur.gap < 0)}
        <div style="display:grid;grid-template-columns:1fr;gap:0.4rem;flex:1;">
          <div style="display:flex;justify-content:space-between;font-size:0.84rem;border-bottom:1px solid var(--bbnz-border-light);padding-bottom:0.32rem;">
            <span style="color:var(--bbnz-muted);">2038 demand</span>
            <strong style="font-variant-numeric:tabular-nums;">${cur.demand_fte} FTE</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.84rem;border-bottom:1px solid var(--bbnz-border-light);padding-bottom:0.32rem;">
            <span style="color:var(--bbnz-muted);">Current supply</span>
            <strong style="font-variant-numeric:tabular-nums;">${cur.supply_fte} FTE</strong>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.84rem;">
            <span style="color:var(--bbnz-muted);">Net balance</span>
            <strong style="font-variant-numeric:tabular-nums;color:${cur.gap < 0 ? "var(--signal-ember-text)" : "var(--bbnz-blue)"};">${cur.gap > 0 ? `+${cur.gap}` : cur.gap} FTE</strong>
          </div>
        </div>
      </div>

      <div class="detail-subtabs" role="tablist" aria-label="Regional breakdown">
        <button class="detail-subtab ${detailTab === "facilities" ? "is-active" : ""}" data-dtab="facilities" type="button">Facilities &amp; quotes</button>
        <button class="detail-subtab ${detailTab === "refs" ? "is-active" : ""}" data-dtab="refs" type="button">Refs &amp; community</button>
        <button class="detail-subtab ${detailTab === "bid" ? "is-active" : ""}" data-dtab="bid" type="button">Discussion points</button>
      </div>

      <div>${tabBody}</div>
      <button id="fac-copy-brief" class="copy-brief-btn" type="button">Copy summary</button>
    `;

    detailEl.querySelectorAll("[data-dtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        detailTab = btn.dataset.dtab;
        renderDetailCard();
      });
    });

    const copyBtn = detailEl.querySelector("#fac-copy-brief");
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(plainBrief);
        copyBtn.textContent = "Copied";
      } catch {
        copyBtn.textContent = "Summary ready";
      }
      window.getSelection()?.removeAllRanges();
      setTimeout(() => {
        copyBtn.textContent = "Copy summary";
      }, 1800);
    });
  }

  function renderRegions() {
    btnAll.classList.toggle("is-active", filterMode === "all");
    btnDef.classList.toggle("is-active", filterMode === "deficits");

    const shown = filterMode === "deficits" ? allRegions.filter((r) => r.gap < 0) : allRegions;
    if (!shown.some((r) => r.region === selectedName)) {
      selectedName = shown[0].region;
    }

    const maxNeg = 117;
    const maxPos = 20;
    const zeroX = filterMode === "deficits" ? 194 : 148;
    const negSpan = filterMode === "deficits" ? 186 : 140;

    listEl.innerHTML = shown.map((r) => {
      const leftPct = r.gap < 0 ? Math.min(1, Math.abs(r.gap) / maxNeg) : 0;
      const rightPct = r.gap > 0 ? Math.min(1, r.gap / maxPos) : 0;
      const barW = leftPct > 0 ? Math.max(4, Math.round(leftPct * negSpan)) : Math.max(4, Math.round(rightPct * 46));
      const gapText = r.gap > 0 ? `+${r.gap}` : `${r.gap}`;
      const gapCol = r.gap < 0 ? "var(--signal-ember-text)" : r.gap > 0 ? "var(--bbnz-blue)" : "var(--bbnz-ink)";
      const label = displayRegion(r.region);

      return `
        <button class="diverging-row ${r.region === selectedName ? "is-active" : ""}" data-region="${r.region}" type="button">
          <span style="font-weight:700;font-size:0.86rem;color:var(--bbnz-ink);">${label}</span>
          <svg viewBox="0 0 200 16" style="width:100%;height:16px;display:block;" aria-hidden="true">
            <line x1="${zeroX}" y1="0" x2="${zeroX}" y2="16" stroke="#090b0e" stroke-width="1.2" />
            ${r.gap < 0 ? `<rect x="${zeroX - barW}" y="3" width="${barW}" height="10" fill="#c2410c" rx="1" />` : ""}
            ${r.gap > 0 ? `<rect x="${zeroX}" y="3" width="${barW}" height="10" fill="#1d5fb8" rx="1" />` : ""}
          </svg>
          <strong style="text-align:right;font-size:0.84rem;font-variant-numeric:tabular-nums;color:${gapCol};">${gapText}</strong>
        </button>
      `;
    }).join("");

    listEl.querySelectorAll("[data-region]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedName = btn.dataset.region;
        renderRegions();
      });
    });

    renderDetailCard();
  }

  btnAll.addEventListener("click", () => {
    filterMode = "all";
    renderRegions();
  });
  btnDef.addEventListener("click", () => {
    filterMode = "deficits";
    renderRegions();
  });

  renderRegions();
  return mountTabScrolly(container);
}
