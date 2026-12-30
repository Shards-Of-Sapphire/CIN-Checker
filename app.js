/* ==========================================================
   1. THEME TOGGLE (light/dark, remembered in localStorage)
   ========================================================== */
const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
  );
}
applyTheme(root.dataset.theme);

themeToggle.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", next);
  applyTheme(next);
});

/* ==========================================================
   2. SMOOTH, EASED SCROLLING
   Wheel input is captured and eased toward a target position.
   Disabled when the user prefers reduced motion.
   ========================================================== */
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const EASE = 0.085;          // lower = smoother, slower
let target = window.scrollY;
let current = window.scrollY;
let animating = false;

function maxScroll() {
  return document.documentElement.scrollHeight - window.innerHeight;
}

function smoothLoop() {
  current += (target - current) * EASE;
  if (Math.abs(target - current) < 0.5) current = target;
  window.scrollTo(0, current);
  if (current !== target) {
    requestAnimationFrame(smoothLoop);
  } else {
    animating = false;
  }
}

function startSmooth() {
  if (!animating) {
    animating = true;
    requestAnimationFrame(smoothLoop);
  }
}

if (!reduceMotion && matchMedia("(pointer: fine)").matches) {
  window.addEventListener("wheel", (e) => {
    // Ignore pinch-zoom and horizontal scroll (e.g. the mobile sidebar)
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    target = Math.min(Math.max(target + e.deltaY, 0), maxScroll());
    startSmooth();
  }, { passive: false });

  // Keep the target in sync if the user scrolls by keyboard or scrollbar
  window.addEventListener("scroll", () => {
    if (!animating) {
      target = current = window.scrollY;
    }
  }, { passive: true });
}

// Eased jump for in-page links
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const id = link.getAttribute("href").slice(1);
    const el = id === "top" ? document.body : document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    target = id === "top" ? 0 : el.getBoundingClientRect().top + window.scrollY - 88;
    target = Math.min(Math.max(target, 0), maxScroll());
    if (reduceMotion) {
      window.scrollTo(0, target);
    } else {
      startSmooth();
    }
    history.replaceState(null, "", "#" + id);
  });
});

/* ==========================================================
   3. MOTION BLUR driven by scroll velocity
   ========================================================== */
let lastY = window.scrollY;
let velocity = 0;

function trackVelocity() {
  const y = window.scrollY;
  velocity = velocity * 0.85 + (y - lastY) * 0.15;   // smoothed speed
  lastY = y;
  // Convert speed to a blur radius, capped at 3px
  const blur = Math.min(Math.abs(velocity) * 0.06, 3);
  root.style.setProperty("--motion", blur.toFixed(2) + "px");
  requestAnimationFrame(trackVelocity);
}
if (!reduceMotion) requestAnimationFrame(trackVelocity);

/* ==========================================================
   4. REVEAL ON SCROLL (with blur-in)
   ========================================================== */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

/* ==========================================================
   5. DYNAMIC LIGHTING
   - Ambient glow follows the cursor and scroll progress.
   - Each card's spotlight follows the cursor over it.
   - Glow strength is lower on small screens.
   ========================================================== */
const ambient = document.querySelector(".ambient");
const isSmall = () => window.innerWidth < 900;

window.addEventListener("pointermove", (e) => {
  if (isSmall()) return;
  root.style.setProperty("--mx", e.clientX + "px");
  root.style.setProperty("--my", e.clientY + "px");
}, { passive: true });

window.addEventListener("scroll", () => {
  const progress = maxScroll() > 0 ? window.scrollY / maxScroll() : 0;
  root.style.setProperty("--scroll-y", (progress * 100).toFixed(1));
  ambient.style.opacity = isSmall() ? "0.5" : "1";
}, { passive: true });

document.querySelectorAll(".spotlight").forEach((card) => {
  card.addEventListener("pointermove", (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty("--cx", e.clientX - r.left + "px");
    card.style.setProperty("--cy", e.clientY - r.top + "px");
  });
});

/* ==========================================================
   6. COPY CIN BUTTON
   ========================================================== */
document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const original = btn.textContent;
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = "Copied";
    } catch {
      btn.textContent = "Copy failed";
    }
    setTimeout(() => (btn.textContent = original), 1600);
  });
});

/* ==========================================================
   7. SIDEBAR ACTIVE STATE (highlights the section in view)
   ========================================================== */
const sideLinks = document.querySelectorAll(".side-link");
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    sideLinks.forEach((l) =>
      l.classList.toggle("is-active", l.getAttribute("href") === "#" + entry.target.id)
    );
  });
}, { rootMargin: "-40% 0px -55% 0px" });

document.querySelectorAll("main section[id]").forEach((s) => sectionObserver.observe(s));
