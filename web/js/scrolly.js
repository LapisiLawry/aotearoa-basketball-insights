const REDUCED_MOTION = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function formatAnimatedValue(val, decimals, prefix, suffix) {
  const fixed = decimals > 0 ? val.toFixed(decimals) : Math.round(val).toString();
  const [whole, frac] = fixed.split(".");
  const sign = whole.startsWith("-") ? "-" : "";
  const digits = whole.replace("-", "");
  const formatted = Number(digits).toLocaleString();
  return `${prefix}${sign}${formatted}${frac ? `.${frac}` : ""}${suffix}`;
}

export function animateCounter(el) {
  if (!el || el.dataset.counted === "1") return;
  const rawTarget = Number(el.dataset.countTo);
  if (!Number.isFinite(rawTarget)) return;

  const decimals = Number(el.dataset.decimals || 0);
  const prefix = el.dataset.prefix || "";
  const suffix = el.dataset.suffix || "";
  el.dataset.counted = "1";

  if (REDUCED_MOTION()) {
    el.textContent = formatAnimatedValue(rawTarget, decimals, prefix, suffix);
    return;
  }

  const durationMs = 820;
  const start = performance.now();
  const frame = (now) => {
    const t = Math.min(1, (now - start) / durationMs);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = formatAnimatedValue(rawTarget * eased, decimals, prefix, suffix);
    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      el.textContent = formatAnimatedValue(rawTarget, decimals, prefix, suffix);
    }
  };
  requestAnimationFrame(frame);
}

export function syncMastheadHeight(headerEl) {
  if (!headerEl) return;
  const apply = () => {
    const h = Math.ceil(headerEl.getBoundingClientRect().height || 64);
    document.documentElement.style.setProperty("--masthead-h", `${h}px`);
  };
  apply();
  if ("ResizeObserver" in window) {
    new ResizeObserver(apply).observe(headerEl);
  }
  window.addEventListener("resize", apply, { passive: true });
}

export function initScrollProgress(barEl) {
  if (!barEl) return;
  let scheduled = false;

  const update = () => {
    scheduled = false;
    const isEditorial = document.body.dataset.surface === "editorial";
    if (!isEditorial) {
      barEl.style.transform = "scaleX(0)";
      barEl.style.opacity = "0";
      return;
    }
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    barEl.style.opacity = "1";
    barEl.style.transform = `scaleX(${pct.toFixed(4)})`;
  };

  const onScroll = () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(update);
    }
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();

  return { refresh: update };
}

export function mountTabScrolly(panelEl, stepCallbacks = {}) {
  if (!panelEl) return { refresh() {} };

  const revealEls = Array.from(panelEl.querySelectorAll(".reveal"));
  const chapters = Array.from(panelEl.querySelectorAll(".story-chapter[id]"));
  const railLinks = Array.from(panelEl.querySelectorAll(".chapter-dot[data-target]"));

  function triggerVisible(el) {
    el.classList.add("is-visible");
    el.querySelectorAll("[data-count-to]").forEach(animateCounter);
    el.querySelectorAll(".draw-on-view").forEach((svg) => svg.classList.add("is-drawn"));
  }

  let revealObserver = null;
  if ("IntersectionObserver" in window && !REDUCED_MOTION()) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            triggerVisible(entry.target);
            entry.target.classList.remove("is-dimmed-past");
          } else if (entry.target.classList.contains("reveal-fade") && entry.target.classList.contains("is-visible")) {
            const passedAbove = entry.boundingClientRect.bottom < 80;
            entry.target.classList.toggle("is-dimmed-past", passedAbove);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach(triggerVisible);
  }

  const scrollyGroups = Array.from(panelEl.querySelectorAll("[data-scrolly-group]"));
  const stepObservers = [];

  scrollyGroups.forEach((groupEl) => {
    const groupKey = groupEl.dataset.scrollyGroup;
    const steps = Array.from(groupEl.querySelectorAll(".scrolly-step[data-step]"));
    const onStep = stepCallbacks[groupKey];

    const activateStep = (stepId) => {
      steps.forEach((s) => s.classList.toggle("is-active", s.dataset.step === stepId));
      groupEl.querySelectorAll("[data-step-jump]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.stepJump === stepId);
      });
      if (typeof onStep === "function") onStep(stepId);
    };

    groupEl.querySelectorAll("[data-step-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.dataset.stepJump;
        activateStep(sid);
      });
    });

    steps.forEach((s) => {
      s.addEventListener("click", () => activateStep(s.dataset.step));
    });

    if (steps.length) activateStep(steps[0].dataset.step);

    if ("IntersectionObserver" in window && steps.length) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              activateStep(entry.target.dataset.step);
            }
          });
        },
        { rootMargin: "-35% 0px -35% 0px", threshold: 0.01 }
      );
      steps.forEach((s) => obs.observe(s));
      stepObservers.push(obs);
    }
  });

  if (chapters.length && railLinks.length && "IntersectionObserver" in window) {
    railLinks.forEach((dot) => {
      dot.addEventListener("click", () => {
        const target = panelEl.querySelector(`#${dot.dataset.target}`);
        if (target) target.scrollIntoView({ behavior: REDUCED_MOTION() ? "auto" : "smooth", block: "start" });
      });
    });

    const chapterObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            railLinks.forEach((dot) => dot.classList.toggle("is-active", dot.dataset.target === id));
          }
        });
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.01 }
    );
    chapters.forEach((ch) => chapterObs.observe(ch));
  }

  function refresh() {
    const vh = window.innerHeight || 900;
    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.94 && rect.bottom > 0) {
        triggerVisible(el);
        el.classList.remove("is-dimmed-past");
      }
    });
    if (railLinks.length) {
      const activeExists = railLinks.some((d) => d.classList.contains("is-active"));
      if (!activeExists) railLinks[0].classList.add("is-active");
    }
  }

  refresh();
  return { refresh };
}
