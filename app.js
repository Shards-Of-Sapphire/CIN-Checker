/* CIN & LLPIN checker + UI. Client-side only.
 * MAINTENANCE: edit STATE_CODES / OWNERSHIP_CODES below. Unknown codes are flagged invalid.
 * These lists should be re-checked against current MCA master data before compliance use. */

const MAX_LINES = 5000, CHUNK_SIZE = 200, CIN_LENGTH = 21, MIN_YEAR = 1850;

const STATE_CODES = {
  AN:"Andaman and Nicobar Islands", AP:"Andhra Pradesh", AR:"Arunachal Pradesh", AS:"Assam", BR:"Bihar",
  CH:"Chandigarh", CT:"Chhattisgarh", DN:"Dadra and Nagar Haveli", DD:"Daman and Diu", DL:"Delhi",
  DC:"Delhi (Registrar Delhi-II)", GA:"Goa", GJ:"Gujarat", HR:"Haryana", HP:"Himachal Pradesh",
  JK:"Jammu and Kashmir", JH:"Jharkhand", KA:"Karnataka", KL:"Kerala", LH:"Ladakh", LD:"Lakshadweep",
  MP:"Madhya Pradesh", MH:"Maharashtra", MR:"Maharashtra (Registrar Mumbai-II)", ME:"Maharashtra (Registrar Nagpur)",
  PN:"Maharashtra (Registrar Pune)", MN:"Manipur", ML:"Meghalaya", MZ:"Mizoram", NL:"Nagaland", OR:"Odisha",
  PY:"Puducherry", PB:"Punjab", RJ:"Rajasthan", SK:"Sikkim", TN:"Tamil Nadu", TZ:"Tamil Nadu (Registrar Coimbatore)",
  TS:"Telangana", TR:"Tripura", UP:"Uttar Pradesh", UW:"Uttar Pradesh (Registrar Uttar Pradesh-II)",
  UT:"Uttarakhand", WB:"West Bengal", WR:"West Bengal (Registrar Kolkata-II)"
};
const STATE_LEGACY = {
  CG:"Chhattisgarh", OD:"Odisha", LA:"Ladakh", UK:"Uttarakhand", UR:"Uttarakhand", TG:"Telangana", PD:"Pondicherry"
};
const OWNERSHIP_CODES = {
  PLC:"Public limited company", PTC:"Private limited company", FTC:"Foreign company",
  GOI:"Government company", NPL:"Company limited by guarantee (non-profit)", ULT:"Unlimited company",
  GAP:"Guarantee company (not for profit)", OPC:"One Person Company", NPC:"Non-profit company", SGC:"Section 8 company"
};
const OWNERSHIP_LEGACY = {
  PTL:"Private limited company", ULC:"Unlimited company", ULP:"Unlimited public company",
  NGC:"Non-government company", GOC:"Government company"
};

/* ---------- Validation (positions are 1-based, as in MCA documents) ---------- */
function validateCIN(cin) {
  const errors = [], f = {};
  if (cin.length !== CIN_LENGTH) {
    return { valid:false, fields:f, errors:[`Wrong length: a CIN has ${CIN_LENGTH} characters; this has ${cin.length}.`] };
  }
  if (cin[0] === "L" || cin[0] === "U") f.listing = cin[0] === "L" ? "Listed" : "Unlisted";
  else errors.push(`Position 1 must be "L" (listed) or "U" (unlisted); found "${cin[0]}".`);

  const ind = cin.slice(1, 6);
  if (/^\d{5}$/.test(ind)) f.industry = ind;
  else errors.push(`Positions 2-6 (industry code) must be 5 digits; found "${ind}".`);

  const st = cin.slice(6, 8);
  if (!/^[A-Z]{2}$/.test(st)) errors.push(`Positions 7-8 (state code) must be 2 letters; found "${st}".`);
  else if (STATE_CODES[st]) f.state = `${STATE_CODES[st]} (${st})`;
  else if (STATE_LEGACY[st]) f.state = `${STATE_LEGACY[st]} (${st}, legacy code)`;
  else errors.push(`Unknown state code "${st}" at positions 7-8.`);

  const ys = cin.slice(8, 12), max = new Date().getFullYear();
  if (!/^\d{4}$/.test(ys)) errors.push(`Positions 9-12 (year) must be 4 digits; found "${ys}".`);
  else if (+ys < MIN_YEAR || +ys > max) errors.push(`Year ${ys} is out of range (${MIN_YEAR} to ${max}).`);
  else f.year = ys;

  const ow = cin.slice(12, 15);
  if (!/^[A-Z]{3}$/.test(ow)) errors.push(`Positions 13-15 (company type) must be 3 letters; found "${ow}".`);
  else if (OWNERSHIP_CODES[ow]) f.companyType = `${OWNERSHIP_CODES[ow]} (${ow})`;
  else if (OWNERSHIP_LEGACY[ow]) f.companyType = `${OWNERSHIP_LEGACY[ow]} (${ow}, legacy code)`;
  else errors.push(`Unrecognised ownership code "${ow}" at positions 13-15.`);

  const reg = cin.slice(15);
  if (/^\d{6}$/.test(reg)) f.registration = reg;
  else errors.push(`Positions 16-21 (registration number) must be 6 digits; found "${reg}".`);

  return { valid: errors.length === 0, errors, fields: f };
}

function validateLLPIN(v) {
  const errors = [];
  if (v.length !== 8) return { valid:false, fields:{}, errors:[`Wrong length: an LLPIN has 8 characters (AAA-1234); this has ${v.length}.`] };
  if (!/^[A-Z]{3}$/.test(v.slice(0, 3))) errors.push(`Positions 1-3 must be letters A-Z; found "${v.slice(0, 3)}".`);
  if (v[3] !== "-") errors.push(`Position 4 must be a hyphen; found "${v[3]}".`);
  if (!/^\d{4}$/.test(v.slice(4))) errors.push(`Positions 5-8 must be 4 digits; found "${v.slice(4)}".`);
  return { valid: errors.length === 0, errors, fields: {} };
}

function checkEntry(raw) {
  const value = raw.toUpperCase();
  if (value.includes("-")) return { value, type: "LLP (LLPIN)", ...validateLLPIN(value) };
  if (value.length === CIN_LENGTH) return { value, type: "Company (CIN)", ...validateCIN(value) };
  return { value, type: "Unknown", valid: false, fields: {},
    errors: [`Matches neither format. A CIN has ${CIN_LENGTH} characters; an LLPIN is AAA-1234. This has ${value.length} characters and no hyphen.`] };
}

/* ---------- Rendering ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const ROWS = [["listing","Listing"],["state","State"],["year","Year of incorporation"],
  ["companyType","Company type"],["industry","Industry code (NIC)"],["registration","Registration number"]];

function renderCard(e) {
  const meta = [`<dt>Type</dt><dd>${esc(e.type)}</dd>`]
    .concat(ROWS.filter(([k]) => e.fields[k]).map(([k, l]) => `<dt>${l}</dt><dd>${esc(e.fields[k])}</dd>`)).join("");
  const errs = e.errors.length ? `<ul class="error-list">${e.errors.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  return `<article class="result-card ${e.valid ? "is-valid" : "is-invalid"}">
    <div class="result-head"><p class="result-input">${esc(e.value)}</p>
    <span class="status ${e.valid ? "valid" : "invalid"}">${e.valid ? "✔ Valid" : "✖ Invalid"}</span></div>
    <dl class="result-meta">${meta}</dl>${errs}</article>`;
}

const $ = id => document.getElementById(id);
const inputEl = $("input"), summaryEl = $("summary"), resultsEl = $("results");
$("max-lines").textContent = MAX_LINES;

const SAMPLE = ["L17110MH1973PLC019786","u74999dl2019ptc123456","AAA-1234","L17110XX1973PLC019786",
  "U12345MH2099PTC000001","U12345MH2019XYZ000001","ABC12-345","","U1234MH2019PTC000001",
  "U72900CT2025OPC000012","AAB-5678"].join("\n");

function showEmpty() {
  summaryEl.hidden = true;
  resultsEl.innerHTML = `<div class="empty-state"><p><strong>Nothing to check yet.</strong></p>
    <p>Paste one CIN or LLPIN per line, then press “Check numbers”, or press “Load sample”.</p></div>`;
}

let runId = 0;
function runChecks() {
  const lines = inputEl.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.length) return showEmpty();
  const entries = lines.slice(0, MAX_LINES), me = ++runId;
  resultsEl.innerHTML = "";
  let ok = 0, bad = 0, i = 0;
  (function chunk() {
    if (me !== runId) return;
    let html = "";
    for (const end = Math.min(i + CHUNK_SIZE, entries.length); i < end; i++) {
      const r = checkEntry(entries[i]);
      r.valid ? ok++ : bad++;
      html += renderCard(r);
    }
    resultsEl.insertAdjacentHTML("beforeend", html);
    if (i < entries.length) return requestAnimationFrame(chunk);
    summaryEl.hidden = false;
    summaryEl.innerHTML = `${entries.length} ${entries.length === 1 ? "entry" : "entries"}: ` +
      `<span class="counts-valid">${ok} valid</span>, <span class="counts-invalid">${bad} invalid</span>`;
    if (lines.length > MAX_LINES) resultsEl.insertAdjacentHTML("afterbegin",
      `<p class="empty-state">⚠ Only the first ${MAX_LINES} of ${lines.length} lines were checked.</p>`);
  })();
}

$("check-btn").addEventListener("click", runChecks);
$("sample-btn").addEventListener("click", () => { inputEl.value = SAMPLE; runChecks(); });
$("clear-btn").addEventListener("click", () => { runId++; inputEl.value = ""; showEmpty(); inputEl.focus(); });
showEmpty();

/* ---------- Theme toggle (remembered) ---------- */
const root = document.documentElement, toggle = $("theme-toggle");
function applyTheme(t, animate) {
  if (animate) { root.classList.add("theme-fade"); setTimeout(() => root.classList.remove("theme-fade"), 450); }
  root.dataset.theme = t;
  toggle.setAttribute("aria-pressed", String(t === "dark"));
  toggle.setAttribute("aria-label", t === "dark" ? "Switch to light mode" : "Switch to dark mode");
}
applyTheme(root.dataset.theme, false);
toggle.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", next); } catch (e) {}
  applyTheme(next, true);
});

/* ---------- Free Tools dropdown ---------- */
document.querySelectorAll(".dropdown").forEach(d => {
  const btn = d.querySelector(".nav-btn"), menu = d.querySelector(".menu");
  const open = () => { btn.setAttribute("aria-expanded", "true"); menu.hidden = false; };
  const close = () => { btn.setAttribute("aria-expanded", "false"); menu.hidden = true; };
  btn.addEventListener("click", () => (menu.hidden ? open() : close()));
  if (matchMedia("(hover: hover) and (min-width: 641px)").matches) {
    d.addEventListener("mouseenter", open); d.addEventListener("mouseleave", close);
  }
  menu.addEventListener("click", e => { if (e.target.closest("a")) close(); });
  d.addEventListener("keydown", e => {
    const items = [...menu.querySelectorAll("a")], i = items.indexOf(document.activeElement);
    if (e.key === "Escape") { close(); btn.focus(); }
    if (e.key === "ArrowDown") { e.preventDefault(); if (menu.hidden) open(); items[(i + 1) % items.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  document.addEventListener("click", e => { if (!d.contains(e.target)) close(); });
});

/* ---------- Smooth scrolling, motion blur, lighting ---------- */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
let target = scrollY, current = scrollY, animating = false;

function loop() {
  current += (target - current) * 0.1;
  if (Math.abs(target - current) < 0.5) current = target;
  scrollTo(0, current);
  if (current !== target) requestAnimationFrame(loop); else animating = false;
}
function glideTo(y) { target = Math.min(Math.max(y, 0), maxScroll()); if (!animating) { animating = true; requestAnimationFrame(loop); } }

if (!reduce) {
  if (matchMedia("(pointer: fine)").matches) {
    addEventListener("wheel", e => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault(); glideTo(target + e.deltaY);
    }, { passive: false });
    addEventListener("scroll", () => { if (!animating) target = current = scrollY; }, { passive: true });
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const el = document.getElementById(a.getAttribute("href").slice(1));
    if (!el) return;
    e.preventDefault(); current = scrollY; glideTo(el.getBoundingClientRect().top + scrollY - 80);
  }));

  let last = scrollY, vel = 0;
  (function track() {
    vel = vel * 0.85 + (scrollY - last) * 0.15; last = scrollY;
    root.style.setProperty("--motion", Math.min(Math.abs(vel) * 0.05, 2.5).toFixed(2) + "px");
    requestAnimationFrame(track);
  })();
}

addEventListener("pointermove", e => {
  if (innerWidth < 900) return;
  root.style.setProperty("--mx", e.clientX + "px"); root.style.setProperty("--my", e.clientY + "px");
}, { passive: true });
addEventListener("scroll", () => {
  root.style.setProperty("--scroll-y", (maxScroll() > 0 ? scrollY / maxScroll() * 100 : 0).toFixed(1));
}, { passive: true });
document.querySelectorAll(".spotlight").forEach(c => c.addEventListener("pointermove", e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty("--cx", e.clientX - r.left + "px"); c.style.setProperty("--cy", e.clientY - r.top + "px");
}));
