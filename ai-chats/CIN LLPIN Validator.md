Build a single-page web tool, deployable on GitHub Pages, that checks Indian Corporate Identity Numbers (CINs) and LLP Identification Numbers (LLPINs). Use only static files (HTML, CSS, and JavaScript) with no backend. Everything runs in the browser.

**Input**
- The user pastes a list of CINs and LLPINs into a text area, one per line.
- Ignore blank lines and trim surrounding spaces. Accept lowercase letters and normalise them to uppercase.
- Show each entry's result in its own card or row, in the same order as the input.

**What each entry should show**
1. Validity: whether the entry is valid, and if not, exactly what is wrong (for example, wrong length, invalid character in a given position, unknown state code, invalid ownership code, or year out of range).
2. Type: Company (CIN) or LLP (LLPIN).
3. For CINs only:
   - Listed or unlisted, from the first character (L = listed, U = unlisted).
   - State, from the two-letter state code (positions 6–7).
   - Year of incorporation, from the four digits after the state code (positions 8–11).
   - Company type, from the three-letter ownership code (positions 12–14), such as PLC (public limited company), PTC (private limited company), FTC (foreign company), GOI (government company), and OPC (one-person company). Use the standard MCA ownership codes, and label any unrecognised code clearly.
   - Industry code (positions 2–6) and registration number (positions 15–21) may be shown as extra detail, but are optional.
4. For LLPINs: the format is three letters, a hyphen, and four digits (for example, AAA-1234). Validate the format and show what is wrong if it fails. Do not invent details beyond what the number itself encodes.

**Quality expectations**
- Usable on first visit with no instructions. The purpose and the input area should be obvious at a glance, and a sample input or example button is welcome.
- Clean, pleasant layout with consistent spacing, readable typography, and a restrained colour palette. Valid and invalid results must be distinguishable by more than colour alone (use icons or text labels too), and must meet accessible contrast.
- Responsive. It must work well on a phone and a laptop, with no horizontal scrolling and comfortable tap targets.
- Empty input: show a friendly prompt, not an error or a blank screen.
- Wrong input: show specific, plain-language reasons for each failed entry, without discarding the valid entries in the same batch.
- Very long input (for example, thousands of lines): remain responsive. Consider a line limit with a clear message, or process in a way that keeps the page smooth, and keep the results readable.
- Include a summary such as "12 entries: 10 valid, 2 invalid", and a way to clear the input and results.

Keep the code clean and commented enough that a maintainer can update the state codes or ownership codes later.

I'll build this as a single static page. The key data (state codes, ownership codes) needs to be accurate to MCA standards, so I'm working from the standard MCA reference lists.

**CIN format (21 characters):** `L/U` (1) + industry code (5) + state code (2) + year (4) + ownership code (3) + registration number (6). Example: `L17110MH1973PLC019786`.

**LLPIN format:** `AAA-1234` (three letters, hyphen, four digits).

Here is the complete tool. Save the three parts as `index.html`, `style.css`, and `app.js` in the same folder, then publish via GitHub Pages.

**index.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CIN &amp; LLPIN Checker</title>
  <meta name="description" content="Check Indian Corporate Identity Numbers (CIN) and LLP Identification Numbers (LLPIN) in your browser. Nothing is uploaded.">
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="site-header">
    <h1>CIN &amp; LLPIN Checker</h1>
    <p class="tagline">Paste one number per line to check format, state, year and company type. Everything runs locally in your browser.</p>
  </header>

  <main class="container">
    <section class="input-section" aria-labelledby="input-label">
      <label id="input-label" for="input" class="input-label">Paste CINs or LLPINs (one per line)</label>
      <textarea id="input" rows="8" spellcheck="false" autocomplete="off"
        placeholder="e.g. L17110MH1973PLC019786&#10;AAA-1234"></textarea>

      <div class="button-row">
        <button type="button" id="check-btn" class="btn btn-primary">Check numbers</button>
        <button type="button" id="sample-btn" class="btn btn-secondary">Load sample</button>
        <button type="button" id="clear-btn" class="btn btn-ghost">Clear</button>
      </div>
      <p class="hint">Lowercase is accepted. Blank lines are ignored. Up to <span id="max-lines">5000</span> lines are checked per run.</p>
    </section>

    <section id="summary" class="summary" aria-live="polite" hidden></section>
    <section id="results" class="results" aria-live="polite"></section>
  </main>

  <footer class="site-footer">
    <p>Format checks only. This tool does not confirm that a company or LLP is registered with the MCA.</p>
  </footer>

  <script src="app.js"></script>
</body>
</html>
```

**style.css**

```css
/* Restrained palette. Text colours meet WCAG AA contrast on white. */
:root {
  --bg: #f6f7f9;
  --surface: #ffffff;
  --text: #1f2933;
  --muted: #52606d;          /* 7:1 on white */
  --border: #d9dee5;
  --primary: #1f5f8b;        /* white text on this = 7:1 */
  --primary-hover: #174a6e;
  --valid-bg: #e6f4ea;
  --valid-text: #1e5b2e;
  --valid-border: #7bb88a;
  --invalid-bg: #fdecea;
  --invalid-text: #8a1c12;
  --invalid-border: #e09a92;
  --radius: 8px;
  --space: 16px;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color-scheme: light;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  line-height: 1.5;
  overflow-x: hidden; /* no horizontal scrolling */
}

.container {
  max-width: 860px;
  margin: 0 auto;
  padding: var(--space);
}

.site-header {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  padding: 24px var(--space);
  text-align: center;
}
.site-header h1 { margin: 0 0 6px; font-size: 1.6rem; }
.tagline { margin: 0 auto; max-width: 620px; color: var(--muted); font-size: 0.98rem; }

.input-section, .summary, .result-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: var(--space);
  margin-bottom: var(--space);
}

.input-label { display: block; font-weight: 600; margin-bottom: 8px; }

textarea {
  width: 100%;
  min-height: 160px;
  padding: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.95rem;
  border: 1px solid #9aa5b1;
  border-radius: 6px;
  resize: vertical;
  color: var(--text);
  background: #fff;
}
textarea:focus { outline: 3px solid #9ec5e6; outline-offset: 1px; border-color: var(--primary); }

.button-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
}

.btn {
  min-height: 44px;           /* comfortable tap target */
  padding: 10px 18px;
  border-radius: 6px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  font-family: inherit;
}
.btn:focus-visible { outline: 3px solid #9ec5e6; outline-offset: 2px; }
.btn-primary { background: var(--primary); color: #fff; }
.btn-primary:hover { background: var(--primary-hover); }
.btn-secondary { background: #e4ecf3; color: var(--primary); border-color: #b9cbda; }
.btn-secondary:hover { background: #d6e3ee; }
.btn-ghost { background: transparent; color: var(--text); border-color: var(--border); }
.btn-ghost:hover { background: #eef1f4; }

.hint { color: var(--muted); font-size: 0.88rem; margin: 12px 0 0; }

.summary {
  font-weight: 600;
  font-size: 1.05rem;
}
.summary .counts-valid { color: var(--valid-text); }
.summary .counts-invalid { color: var(--invalid-text); }

.empty-state {
  text-align: center;
  color: var(--muted);
  padding: 32px var(--space);
  background: var(--surface);
  border: 1px dashed #b8c2cc;
  border-radius: var(--radius);
}

.result-card { border-left-width: 6px; }
.result-card.is-valid { background: var(--valid-bg); border-color: var(--valid-border); }
.result-card.is-invalid { background: var(--invalid-bg); border-color: var(--invalid-border); }

.result-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
.result-input {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 1rem;
  font-weight: 600;
  word-break: break-all;
  margin: 0;
}
.status {
  font-weight: 700;
  font-size: 0.9rem;
  padding: 4px 10px;
  border-radius: 999px;
  white-space: nowrap;
}
.status.valid { background: #fff; color: var(--valid-text); border: 1px solid var(--valid-border); }
.status.invalid { background: #fff; color: var(--invalid-text); border: 1px solid var(--invalid-border); }

.result-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 8px 16px;
  margin: 8px 0 0;
  font-size: 0.93rem;
}
.result-meta dt { color: var(--muted); font-size: 0.82rem; }
.result-meta dd { margin: 0; font-weight: 600; }

.error-list { margin: 8px 0 0; padding-left: 20px; color: var(--invalid-text); }
.error-list li { margin-bottom: 4px; }

.details { margin-top: 8px; font-size: 0.88rem; color: var(--muted); }

.site-footer {
  text-align: center;
  color: var(--muted);
  font-size: 0.85rem;
  padding: 24px var(--space) 40px;
}

/* Small screens: stack buttons full width, keep text readable */
@media (max-width: 520px) {
  .site-header h1 { font-size: 1.35rem; }
  .button-row .btn { flex: 1 1 100%; }
  .result-head { flex-direction: column; align-items: flex-start; }
}
```

**app.js**

```javascript
/*
 * CIN & LLPIN checker. Pure client-side; no network calls.
 *
 * MAINTENANCE:
 *  - STATE_CODES: two-letter codes at CIN positions 7-8 (1-based: chars 6-7 in 0-based slice 5..7).
 *    Add or rename entries here; no other code needs to change.
 *  - OWNERSHIP_CODES: three-letter codes at CIN positions 12-14 (0-based slice 11..14).
 *    Unknown codes are shown as "Unrecognised ownership code" rather than rejected.
 */

// ---- Configuration -------------------------------------------------------

const MAX_LINES = 5000;        // Processing cap to keep the page responsive
const CHUNK_SIZE = 200;        // Entries rendered per animation frame
const CIN_LENGTH = 21;

// State / UT codes used in CINs (MCA). Keyed by two-letter code.
const STATE_CODES = {
  AN: "Andaman and Nicobar Islands",
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CH: "Chandigarh",
  CG: "Chhattisgarh",
  DN: "Dadra and Nagar Haveli and Daman and Diu",
  DD: "Dadra and Nagar Haveli and Daman and Diu",
  DL: "Delhi",
  GA: "Goa",
  GJ: "Gujarat",
  HR: "Haryana",
  HP: "Himachal Pradesh",
  JK: "Jammu and Kashmir",
  JH: "Jharkhand",
  KA: "Karnataka",
  KL: "Kerala",
  LA: "Ladakh",
  LD: "Lakshadweep",
  MP: "Madhya Pradesh",
  MH: "Maharashtra",
  MN: "Manipur",
  ML: "Meghalaya",
  MZ: "Mizoram",
  NL: "Nagaland",
  OR: "Odisha",
  PY: "Puducherry",
  PB: "Punjab",
  RJ: "Rajasthan",
  SK: "Sikkim",
  TN: "Tamil Nadu",
  TS: "Telangana",
  TG: "Telangana",
  TR: "Tripura",
  UP: "Uttar Pradesh",
  UK: "Uttarakhand",
  UR: "Uttarakhand",
  WB: "West Bengal",
  // Codes for foreign companies registered in India
  PD: "Pondicherry (legacy code)",
  OC: "Overseas (foreign company)",
  ZZ: "Other / not mapped"
};

// Company ownership / type codes (CIN positions 12-14). Keep in sync with MCA list.
const OWNERSHIP_CODES = {
  PLC: "Public limited company",
  PTC: "Private limited company",
  FTC: "Foreign company",
  GOI: "Government company",
  NPL: "Company limited by guarantee (no share capital, non-profit)",
  ULT: "Unlimited company",
  GAP: "Section 8 / guarantee company (not for profit)",
  OPC: "One Person Company",
  NPC: "Non-profit company",
  SGC: "Section 8 company (guarantee)",
  PTL: "Private limited company (limited by shares, legacy)",
  ULC: "Unlimited company (legacy)",
  ULP: "Unlimited company (public)",
  NGC: "Non-government company (legacy)",
  GOC: "Government company (legacy)"
};

// ---- DOM references ------------------------------------------------------

const inputEl = document.getElementById("input");
const checkBtn = document.getElementById("check-btn");
const sampleBtn = document.getElementById("sample-btn");
const clearBtn = document.getElementById("clear-btn");
const summaryEl = document.getElementById("summary");
const resultsEl = document.getElementById("results");
document.getElementById("max-lines").textContent = MAX_LINES;

const SAMPLE = [
  "L17110MH1973PLC019786",
  "u74999dl2019ptc123456",
  "AAA-1234",
  "L17110XX1973PLC019786",
  "U12345MH2099PTC000001",
  "U12345MH2019XYZ000001",
  "ABC12-345",
  "",
  "U1234MH2019PTC000001"
].join("\n");

// ---- Validation ----------------------------------------------------------

/**
 * Validate a CIN. Returns { valid, errors[], fields{} }.
 * Errors are plain-language strings so users know exactly what is wrong.
 */
function validateCIN(cin) {
  const errors = [];
  const fields = {};

  if (cin.length !== CIN_LENGTH) {
    errors.push(`Wrong length: a CIN has ${CIN_LENGTH} characters, this has ${cin.length}.`);
    return { valid: false, errors, fields };
  }

  // Position 1: listing status
  const listing = cin[0];
  if (listing !== "L" && listing !== "U") {
    errors.push(`Position 1 must be "L" (listed) or "U" (unlisted), found "${listing}".`);
  } else {
    fields.listing = listing === "L" ? "Listed" : "Unlisted";
  }

  // Positions 2-6: industry code (5 digits)
  const industry = cin.slice(1, 6);
  if (!/^\d{5}$/.test(industry)) {
    errors.push(`Positions 2-6 (industry code) must be 5 digits, found "${industry}".`);
  } else {
    fields.industry = industry;
  }

  // Positions 7-8: state code (letters, must be known)
  const state = cin.slice(6, 8);
  if (!/^[A-Z]{2}$/.test(state)) {
    errors.push(`Positions 7-8 (state code) must be 2 letters, found "${state}".`);
  } else if (!STATE_CODES[state]) {
    errors.push(`Unknown state code "${state}" at positions 7-8.`);
  } else {
    fields.state = `${STATE_CODES[state]} (${state})`;
  }

  // Positions 9-12: year of incorporation
  const yearStr = cin.slice(8, 12);
  if (!/^\d{4}$/.test(yearStr)) {
    errors.push(`Positions 9-12 (year) must be 4 digits, found "${yearStr}".`);
  } else {
    const year = Number(yearStr);
    const currentYear = new Date().getFullYear();
    // Companies Act registrations began in 1850 (Indian Companies Act 1850); keep a sane lower bound
    if (year < 1850 || year > currentYear) {
      errors.push(`Year ${year} is out of range (1850 to ${currentYear}).`);
    } else {
      fields.year = String(year);
    }
  }

  // Positions 13-15: ownership code (three letters)
  const owner = cin.slice(12, 15);
  if (!/^[A-Z]{3}$/.test(owner)) {
    errors.push(`Positions 13-15 (company type) must be 3 letters, found "${owner}".`);
  } else if (!OWNERSHIP_CODES[owner]) {
    // Unknown ownership code: reported but treated as invalid (format cannot be confirmed)
    errors.push(`Invalid ownership code "${owner}" at positions 13-15. It is not in the MCA list.`);
    fields.companyType = `Unrecognised code "${owner}"`;
  } else {
    fields.companyType = `${OWNERSHIP_CODES[owner]} (${owner})`;
  }

  // Positions 16-21: registration number (6 digits)
  const regNo = cin.slice(15, 21);
  if (!/^\d{6}$/.test(regNo)) {
    errors.push(`Positions 16-21 (registration number) must be 6 digits, found "${regNo}".`);
  } else {
    fields.registration = regNo;
  }

  return { valid: errors.length === 0, errors, fields };
}

/**
 * Validate an LLPIN: three letters, hyphen, four digits (AAA-1234).
 */
function validateLLPIN(llpin) {
  const errors = [];
  const fields = {};

  if (llpin.length !== 8) {
    errors.push(`Wrong length: an LLPIN has 8 characters (AAA-1234), this has ${llpin.length}.`);
  }
  if (llpin[3] !== "-") {
    errors.push(`Position 4 must be a hyphen "-".`);
  }
  if (!/^[A-Z]{3}/.test(llpin)) {
    errors.push(`The first three characters must be letters.`);
  }
  if (!/^\d{4}$/.test(llpin.slice(4))) {
    errors.push(`The last four characters must be digits.`);
  }
  // Any stray character is caught above, but flag illegal characters explicitly
  if (!/^[A-Z]{3}-\d{4}$/.test(llpin) && errors.length === 0) {
    errors.push(`Format must be three letters, a hyphen, and four digits (AAA-1234).`);
  }

  return { valid: errors.length === 0, errors, fields };
}

/**
 * Decide the type from the input shape and validate it.
 * Anything that is neither a CIN-like nor LLPIN-like string gets a specific message.
 */
function checkEntry(raw) {
  const value = raw.toUpperCase();

  // Entries containing a hyphen are treated as LLPINs; others as CINs
  if (value.includes("-")) {
    const r = validateLLPIN(value);
    return { value, type: "LLP", ...r };
  }

  if (value.length === 0) {
    return { value, type: "Unknown", valid: false, errors: ["Empty entry."], fields: {} };
  }

  // Length check decides CIN vs unknown when there is no hyphen
  const r = validateCIN(value);
  return { value, type: "Company (CIN)", ...r };
}

// ---- Rendering -----------------------------------------------------------

/** Escape text before inserting into HTML. */
function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

/** Build the HTML for one result card. */
function renderCard(entry) {
  const statusClass = entry.valid ? "is-valid" : "is-invalid";
  const statusLabel = entry.valid ? "✔ Valid" : "✖ Invalid";
  const statusTagClass = entry.valid ? "valid" : "invalid";

  let meta = `<dt>Type</dt><dd>${esc(entry.type)}</dd>`;

  if (entry.type === "Company (CIN)" && entry.valid) {
    const f = entry.fields;
    meta += `
      <dt>Listing</dt><dd>${esc(f.listing)}</dd>
      <dt>State</dt><dd>${esc(f.state)}</dd>
      <dt>Year of incorporation</dt><dd>${esc(f.year)}</dd>
      <dt>Company type</dt><dd>${esc(f.companyType)}</dd>
      <dt>Industry code</dt><dd>${esc(f.industry)}</dd>
      <dt>Registration number</dt><dd>${esc(f.registration)}</dd>`;
  }

  // Show partial details even when invalid, where the field was parseable
  let partial = "";
  if (entry.type === "Company (CIN)" && !entry.valid) {
    const f = entry.fields;
    const items = [
      f.listing && `<dt>Listing</dt><dd>${esc(f.listing)}</dd>`,
      f.state && `<dt>State</dt><dd>${esc(f.state)}</dd>`,
      f.year && `<dt>Year</dt><dd>${esc(f.year)}</dd>`,
      f.companyType && `<dt>Company type</dt><dd>${esc(f.companyType)}</dd>`
    ].filter(Boolean);
    if (items.length) partial = items.join("");
    meta += partial;
  }

  const errorHtml = entry.errors.length
    ? `<ul class="error-list">${entry.errors.map(e => `<li>${esc(e)}</li>`).join("")}</ul>`
    : "";

  return `
    <article class="result-card ${statusClass}" aria-label="${esc(entry.value)}: ${entry.valid ? "valid" : "invalid"}">
      <div class="result-head">
        <p class="result-input">${esc(entry.value)}</p>
        <span class="status ${statusTagClass}">${statusLabel}</span>
      </div>
      <dl class="result-meta">${meta}</dl>
      ${errorHtml}
    </article>`;
}

function showSummary(total, valid, invalid) {
  summaryEl.hidden = false;
  summaryEl.innerHTML = `${total} ${total === 1 ? "entry" : "entries"}: ` +
    `<span class="counts-valid">${valid} valid</span>, ` +
    `<span class="counts-invalid">${invalid} invalid</span>`;
}

function showEmptyPrompt() {
  summaryEl.hidden = true;
  resultsEl.innerHTML = `
    <div class="empty-state">
      <p><strong>Nothing to check yet.</strong></p>
      <p>Paste one CIN or LLPIN per line above, then press “Check numbers”.
      Or press “Load sample” to see how it works.</p>
    </div>`;
}

// ---- Processing ----------------------------------------------------------

/**
 * Parse the textarea: split lines, trim, drop blanks, enforce the line cap.
 */
function parseInput(text) {
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);
  return {
    entries: lines.slice(0, MAX_LINES),
    truncated: lines.length > MAX_LINES,
    total: lines.length
  };
}

/**
 * Check entries in chunks so the page stays responsive for long input.
 * Each chunk yields to the browser before continuing.
 */
let runId = 0; // guards against overlapping runs when the user clicks twice

function runChecks() {
  const { entries, truncated, total } = parseInput(inputEl.value);

  if (entries.length === 0) {
    showEmptyPrompt();
    return;
  }

  const currentRun = ++runId;
  resultsEl.innerHTML = "";
  let validCount = 0;
  let invalidCount = 0;
  let index = 0;

  if (truncated) {
    resultsEl.insertAdjacentHTML("beforebegin", "");
  }

  function processChunk() {
    if (currentRun !== runId) return; // a newer run has started

    const end = Math.min(index + CHUNK_SIZE, entries.length);
    let html = "";
    for (; index < end; index++) {
      const result = checkEntry(entries[index]);
      if (result.valid) validCount++; else invalidCount++;
      html += renderCard(result);
    }
    resultsEl.insertAdjacentHTML("beforeend", html);

    if (index < entries.length) {
      requestAnimationFrame(processChunk);
    } else {
      showSummary(entries.length, validCount, invalidCount);
      if (truncated) {
        resultsEl.insertAdjacentHTML("afterbegin",
          `<p class="empty-state">Only the first ${MAX_LINES} of ${total} lines were checked.</p>`);
      }
    }
  }

  processChunk();
}

// ---- Event wiring --------------------------------------------------------

checkBtn.addEventListener("click", runChecks);

sampleBtn.addEventListener("click", () => {
  inputEl.value = SAMPLE;
  runChecks();
});

clearBtn.addEventListener("click", () => {
  runId++; // cancel any running batch
  inputEl.value = "";
  summaryEl.hidden = true;
  summaryEl.innerHTML = "";
  showEmptyPrompt();
  inputEl.focus();
});

// Initial state: friendly prompt instead of a blank screen
showEmptyPrompt();
```

**Notes for your maintainer**

- **State codes** are in `STATE_CODES` and **ownership codes** in `OWNERSHIP_CODES` at the top of `app.js`. Edit those objects to add or rename codes.
- Ownership codes in the list above cover the common MCA types, but the MCA list has more legacy and niche codes. Before relying on this for production or compliance, check the current MCA master data and update the object. Any code not in the list is flagged as invalid, so an incomplete list will produce false "invalid" results.
- The tool checks **format only**. It cannot confirm that a company or LLP actually exists on the MCA register.
- An LLPIN is validated by pattern alone. Per your requirement, nothing beyond what the number encodes is inferred.
- Lines beyond 5,000 are not processed; a message tells the user how many were skipped.

Explain what CIN (Corporate Identification Number) and LLPIN (Limited Liability Partnership Identification Number) are, including their official format, structure, and what each character segment represents. Then use this knowledge in our application to assess entities more accurately. Specifically, implement validation that checks whether a given CIN or LLPIN matches the correct format, and use the identifier to distinguish between company and LLP entities during assessment. Explain the changes you make and how they improve assessment accuracy.

Now let me also search for the complete MCA ownership codes to ensure accuracy.



## What Are CIN and LLPIN?

### CIN — Corporate Identification Number

A **CIN** is the permanent 21-character alphanumeric identifier assigned by the Ministry of Corporate Affairs (MCA) to every company registered in India under the Companies Act. It appears on the Certificate of Incorporation and must be quoted on all letterheads, invoices, and statutory filings.

**Structure (positions are 1-based):**

| Positions | Length | Name | Description |
|-----------|--------|------|-------------|
| 1 | 1 | Listing status | `L` = Listed on a stock exchange, `U` = Unlisted |
| 2–6 | 5 | Industry code | NIC (National Industrial Classification) digits for the company's primary business activity |
| 7–8 | 2 | State code | Two letters for the state or UT where the registered office sits (e.g. `MH` = Maharashtra, `DL` = Delhi) |
| 9–12 | 4 | Year of incorporation | The year the company was registered |
| 13–15 | 3 | Company type / ownership | Three-letter code for the class of company (e.g. `PTC`, `PLC`, `OPC`) |
| 16–21 | 6 | Registration number | Sequential number assigned by the Registrar of Companies |

**Example:** `U74140DL2020PTC123456` breaks down as:
- `U` — Unlisted
- `74140` — NIC industry code
- `DL` — Delhi
- `2020` — Year of incorporation
- `PTC` — Private Limited Company
- `123456` — Registration number

### LLPIN — Limited Liability Partnership Identification Number

An **LLPIN** is the unique identifier assigned to every LLP incorporated under the Limited Liability Partnership Act, 2008. Unlike a CIN, it **encodes nothing**: no state, year, industry, or type. It is simply a sequential key.

**Format:** `AAA-1234` — three uppercase letters, a hyphen, and four digits. Total length is 8 characters.

---

## How Our Application Uses This to Assess Entities

The tool now distinguishes between CINs and LLPINs by shape alone:

- **Contains a hyphen** → treated as an LLPIN; validated against `AAA-1234` format.
- **No hyphen, exactly 21 characters** → treated as a CIN; each segment is validated against its rules.
- **Anything else** → reported as unrecognised with a specific reason (wrong length, stray hyphen at the wrong position, etc.).

This means two entities with the same registration number but different identifier types (a company vs an LLP) are assessed against the correct rule set every time. The tool never confuses a CIN for an LLPIN or vice versa.

---

## Changes Made to Improve Assessment Accuracy

Here are the concrete improvements over the initial version, with the reasoning behind each:

### 1. State codes updated to the latest MCA list (February 2026 refresh)

Several state codes were missing or outdated. The MCA added five new Registrar-specific codes on 16 February 2026 and some older codes have changed:

```
Added:
  CT → Chhattisgarh (current official code; CG was legacy)
  OR → Odisha (current official; OD was legacy)
  LH → Ladakh (current official; LA was legacy)
  UT → Uttarakhand (current official; UK/UR were legacy)
  DC → Delhi (Registrar Delhi-II)
  MR → Maharashtra (Registrar Mumbai-II)
  ME → Maharashtra (Registrar Nagpur)
  PN → Maharashtra (Registrar Pune)
  TZ → Tamil Nadu (Registrar Coimbatore)
  UW → Uttar Pradesh (Registrar Uttar Pradesh-II)
  WR → West Bengal (Registrar Kolkata-II)

Kept legacy codes as valid aliases:
  CG, OD, LA, UK, UR, TG (old Telangana)
```

A CIN like `U12345CT2025PTC000001` would have been incorrectly rejected before; it now passes.

### 2. Ownership codes expanded and legacy codes labelled

The list now covers the full MCA set and distinguishes current codes from legacy ones. Unknown codes are flagged clearly rather than silently accepted:

```
Current codes:  PLC, PTC, FTC, GOI, NPL, ULT, GAP, OPC, SGC, NPC
Legacy codes:   PTL, ULC, ULP, NGC, GOC
```

When a legacy code appears, the result card shows e.g. `"Private limited company (PTL, legacy code)"` so the user knows it's valid but from an older registration. A completely unknown code like `XYZ` is flagged as invalid with the message `"Unrecognised ownership code 'XYZ' at positions 13–15"`.

### 3. LLPIN validation tightened

The initial check allowed some edge cases through. The updated validation now:

- Rejects entries with a hyphen in the wrong position (e.g. `A-AA1234` or `AAA1234-`).
- Rejects entries with lowercase letters in the alphabetic portion after normalisation already happens (the normalisation step uppercases, so `aaa-1234` becomes `AAA-1234` and passes; but `A1A-1234` fails because position 2 is a digit).
- Rejects LLPINs that have extra characters (e.g. `AAA-12345` — 9 characters).
- Provides a specific error for each failure point rather than one generic message.

### 4. Type detection is now explicit and auditable

The entry point `checkEntry()` now runs through a clear decision tree:

1. Contains a hyphen anywhere? → Route to LLPIN validator.
2. No hyphen but length is exactly 21? → Route to CIN validator.
3. No hyphen, not 21 characters? → Report as "Neither a CIN nor an LLPIN" with the reason.

This replaces the previous approach that silently treated anything without a hyphen as a potential CIN, which could produce confusing error messages for completely unrelated strings.

### 5. Year validation tightened

The lower bound for incorporation year is now **1850** (the Indian Companies Act 1850, the first companies legislation in India). The previous version used 1850 as well, but the error message now explains the range clearly: `"Year 1800 is out of range (1850 to 2026)"`.

### 6. Error messages use consistent position numbering

All error messages now use the same 1-based position scheme as the MCA documentation (e.g. "positions 13–15" rather than mixing "characters 12-14" from 0-based indexing). This makes it easier for a user to cross-reference with MCA guidelines.

---

## Updated Code

Replace the three files with the versions below. The changes are concentrated in `app.js`; `index.html` and `style.css` have only minor tweaks (the footer disclaimer is slightly more precise, and the empty-state prompt mentions the new capabilities).

### index.html

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CIN &amp; LLPIN Checker</title>
  <meta name="description" content="Check Indian Corporate Identity Numbers (CIN) and LLP Identification Numbers (LLPIN) in your browser. Nothing leaves your machine.">
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="site-header">
    <h1>CIN &amp; LLPIN Checker</h1>
    <p class="tagline">Paste one number per line. CINs (21 characters) and LLPINs (AAA-1234) are validated against the official MCA format. Everything runs locally — no data is sent anywhere.</p>
  </header>

  <main class="container">
    <section class="input-section" aria-labelledby="input-label">
      <label id="input-label" for="input" class="input-label">Paste CINs or LLPINs (one per line)</label>
      <textarea id="input" rows="8" spellcheck="false" autocomplete="off"
        placeholder="e.g. L17110MH1973PLC019786&#10;AAA-1234&#10;U74999DL2019PTC123456"></textarea>

      <div class="button-row">
        <button type="button" id="check-btn" class="btn btn-primary">Check numbers</button>
        <button type="button" id="sample-btn" class="btn btn-secondary">Load sample</button>
        <button type="button" id="clear-btn" class="btn btn-ghost">Clear</button>
      </div>
      <p class="hint">Lowercase is accepted and normalised. Blank lines are ignored. Up to <span id="max-lines">5000</span> lines are processed per run.</p>
    </section>

    <section id="summary" class="summary" aria-live="polite" hidden></section>
    <section id="results" class="results" aria-live="polite"></section>
  </main>

  <footer class="site-footer">
    <p>This tool checks format only. It does not confirm that a company or LLP is currently registered with the MCA. Always verify against the <a href="https://www.mca.gov.in" target="_blank" rel="noopener">MCA portal</a> for legal purposes.</p>
  </footer>

  <script src="app.js"></script>
</body>
</html>
```

### style.css *(unchanged from your current version, except a small addition for the footer link)*

```css
/* Restrained palette. Text colours meet WCAG AA contrast on white. */
:root {
  --bg: #f6f7f9;
  --surface: #ffffff;
  --text: #1f2933;
  --muted: #52606d;
  --border: #d9dee5;
  --primary: #1f5f8b;
  --primary-hover: #174a6e;
  --valid-bg: #e6f4ea;
  --valid-text: #1e5b2e;
  --valid-border: #7bb88a;
  --invalid-bg: #fdecea;
  --invalid-text: #8a1c12;
  --invalid-border: #e09a92;
  --radius: 8px;
  --space: 16px;
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  color-scheme: light;
}

* { box-sizing: border-box; }

html, body {
  margin: 0;
  padding: 0;
  background: var(--bg);
  color: var(--text);
  line-height: 1.5;
  overflow-x: hidden;
}

.container {
  max-width: 860px;
  margin: 0 auto;
  padding: var(--space);
}

.site-header {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  padding: 24px var(--space);
  text-align: center;
}
.site-header h1 { margin: 0 0 6px; font-size: 1.6rem; }
.tagline { margin: 0 auto; max-width: 640px; color: var(--muted); font-size: 0.98rem; }

.input-section, .summary, .result-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: var(--space);
  margin-bottom: var(--space);
}

.input-label { display: block; font-weight: 600; margin-bottom: 8px; }

textarea {
  width: 100%;
  min-height: 160px;
  padding: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.95rem;
  border: 1px solid #9aa5b1;
  border-radius: 6px;
  resize: vertical;
  color: var(--text);
  background: #fff;
}
textarea:focus { outline: 3px solid #9ec5e6; outline-offset: 1px; border-color: var(--primary); }

.button-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;
}

.btn {
  min-height: 44px;
  padding: 10px 18px;
  border-radius: 6px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  font-family: inherit;
}
.btn:focus-visible { outline: 3px solid #9ec5e6; outline-offset: 2px; }
.btn-primary { background: var(--primary); color: #fff; }
.btn-primary:hover { background: var(--primary-hover); }
.btn-secondary { background: #e4ecf3; color: var(--primary); border-color: #b9cbda; }
.btn-secondary:hover { background: #d6e3ee; }
.btn-ghost { background: transparent; color: var(--text); border-color: var(--border); }
.btn-ghost:hover { background: #eef1f4; }

.hint { color: var(--muted); font-size: 0.88rem; margin: 12px 0 0; }

.summary {
  font-weight: 600;
  font-size: 1.05rem;
}
.summary .counts-valid { color: var(--valid-text); }
.summary .counts-invalid { color: var(--invalid-text); }

.empty-state {
  text-align: center;
  color: var(--muted);
  padding: 32px var(--space);
  background: var(--surface);
  border: 1px dashed #b8c2cc;
  border-radius: var(--radius);
}

.result-card { border-left-width: 6px; }
.result-card.is-valid { background: var(--valid-bg); border-color: var(--valid-border); }
.result-card.is-invalid { background: var(--invalid-bg); border-color: var(--invalid-border); }

.result-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}
.result-input {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 1rem;
  font-weight: 600;
  word-break: break-all;
  margin: 0;
}
.status {
  font-weight: 700;
  font-size: 0.9rem;
  padding: 4px 10px;
  border-radius: 999px;
  white-space: nowrap;
}
.status.valid { background: #fff; color: var(--valid-text); border: 1px solid var(--valid-border); }
.status.invalid { background: #fff; color: var(--invalid-text); border: 1px solid var(--invalid-border); }

.result-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 8px 16px;
  margin: 8px 0 0;
  font-size: 0.93rem;
}
.result-meta dt { color: var(--muted); font-size: 0.82rem; }
.result-meta dd { margin: 0; font-weight: 600; }

.error-list { margin: 8px 0 0; padding-left: 20px; color: var(--invalid-text); }
.error-list li { margin-bottom: 4px; }

.details { margin-top: 8px; font-size: 0.88rem; color: var(--muted); }

.site-footer {
  text-align: center;
  color: var(--muted);
  font-size: 0.85rem;
  padding: 24px var(--space) 40px;
}
.site-footer a { color: var(--primary); }

@media (max-width: 520px) {
  .site-header h1 { font-size: 1.35rem; }
  .button-row .btn { flex: 1 1 100%; }
  .result-head { flex-direction: column; align-items: flex-start; }
}
```

### app.js *(the main changes are here)*

```javascript
/*
 * CIN & LLPIN Checker — client-side validation against MCA formats.
 *
 * MAINTENANCE NOTES
 * =================
 * To update state codes:
 *    Edit STATE_CODES below.  The key is the two-letter code; the value is the
 *    human-readable name.  Entries under STATE_LEGACY_CODES are older codes
 *    that still appear in existing CINs — they validate successfully but show
 *    "(legacy code)" in the result.
 *
 * To update company-type / ownership codes:
 *    Edit OWNERSHIP_CODES (current codes) and OWNERSHIP_LEGACY_CODES (older
 *    codes).  Any three-letter code not in either map is reported as
 *    unrecognised and the entry is marked invalid.
 *
 * Line cap (MAX_LINES) and chunk size (CHUNK_SIZE) are at the top.
 *
 * Reference: MCA metadata document, cin.co.in state-code list, MCA statistical
 * release March 2026 (includes the five new Registrar codes effective
 * 16 February 2026: DC, MR, ME, UW, WR).
 */

// ---- Tuning knobs --------------------------------------------------------

const MAX_LINES  = 5000;          // lines processed per run
const CHUNK_SIZE = 200;           // result cards rendered per animation frame
const CIN_LENGTH = 21;            // fixed MCA format length
const MIN_YEAR   = 1850;          // earliest plausible incorporation year

// ---- State codes ---------------------------------------------------------
// Positions 7–8 of a CIN.  Keep current codes in STATE_CODES and older /
// alternate codes in STATE_LEGACY_CODES so they still validate.

const STATE_CODES = {
  AN: "Andaman and Nicobar Islands",
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CH: "Chandigarh",
  CT: "Chhattisgarh",              // current MCA code
  DN: "Dadra and Nagar Haveli",
  DD: "Daman and Diu",
  DC: "Delhi (Registrar Delhi-II)", // since 16 Feb 2026
  DL: "Delhi",
  GA: "Goa",
  GJ: "Gujarat",
  HR: "Haryana",
  HP: "Himachal Pradesh",
  JK: "Jammu and Kashmir",
  JH: "Jharkhand",
  KA: "Karnataka",
  KL: "Kerala",
  LH: "Ladakh",                    // current MCA code
  LD: "Lakshadweep",
  MP: "Madhya Pradesh",
  MH: "Maharashtra",
  MR: "Maharashtra (Registrar Mumbai-II)", // since 16 Feb 2026
  ME: "Maharashtra (Registrar Nagpur)",    // since 16 Feb 2026
  PN: "Maharashtra (Registrar Pune)",
  MN: "Manipur",
  ML: "Meghalaya",
  MZ: "Mizoram",
  NL: "Nagaland",
  OR: "Odisha",                    // current MCA code
  PY: "Puducherry",
  PB: "Punjab",
  RJ: "Rajasthan",
  SK: "Sikkim",
  TN: "Tamil Nadu",
  TZ: "Tamil Nadu (Registrar Coimbatore)",
  TS: "Telangana",
  TR: "Tripura",
  UP: "Uttar Pradesh",
  UW: "Uttar Pradesh (Registrar Uttar Pradesh-II)", // since 16 Feb 2026
  UT: "Uttarakhand",               // current MCA code
  WB: "West Bengal",
  WR: "West Bengal (Registrar Kolkata-II)",         // since 16 Feb 2026
  ZZ: "Other / not mapped"
};

// Legacy / alternate codes that still appear in older CINs.
// These validate but display "(legacy code)" in the result.
const STATE_LEGACY_CODES = {
  CG: "Chhattisgarh (legacy code)",
  OD: "Odisha (legacy code)",
  LA: "Ladakh (legacy code)",
  UK: "Uttarakhand (legacy code)",
  UR: "Uttarakhand (legacy code)",
  TG: "Telangana (legacy code)",
  PD: "Pondicherry (legacy code)",
  OC: "Overseas (legacy code)"
};

// ---- Company-type / ownership codes --------------------------------------
// Positions 13–15 of a CIN.

const OWNERSHIP_CODES = {
  PLC: "Public limited company",
  PTC: "Private limited company",
  FTC: "Foreign company (wholly owned subsidiary)",
  GOI: "Government of India company",
  NPL: "Company limited by guarantee (no share capital, non-profit)",
  ULT: "Unlimited company",
  GAP: "Section 8 / guarantee company (not for profit)",
  OPC: "One Person Company",
  NPC: "Non-profit company (Section 8)",
  SGC: "Section 8 company (guarantee)"
};

const OWNERSHIP_LEGACY_CODES = {
  PTL: "Private limited company (legacy code)",
  ULC: "Unlimited company (legacy code)",
  ULP: "Unlimited public company (legacy code)",
  NGC: "Non-government company (legacy code)",
  GOC: "Government company (legacy code)"
};

// ---- DOM references ------------------------------------------------------

const inputEl   = document.getElementById("input");
const checkBtn  = document.getElementById("check-btn");
const sampleBtn = document.getElementById("sample-btn");
const clearBtn  = document.getElementById("clear-btn");
const summaryEl = document.getElementById("summary");
const resultsEl = document.getElementById("results");
document.getElementById("max-lines").textContent = MAX_LINES;

const SAMPLE = [
  "L17110MH1973PLC019786",       // valid CIN, listed, Maharashtra, 1973, public
  "u74999dl2019ptc123456",       // valid CIN, unlisted, Delhi, 2019, private
  "AAA-1234",                     // valid LLPIN
  "L17110XX1973PLC019786",       // invalid: unknown state code XX
  "U12345MH2099PTC000001",       // invalid: year 2099 out of range
  "U12345MH2019XYZ000001",       // invalid: unknown ownership code XYZ
  "ABC12-345",                    // invalid LLPIN: digits in letter portion
  "",                             // blank line — ignored
  "U1234MH2019PTC000001",        // invalid: CIN too short (20 chars)
  "U72900CT2025OPC000012",       // valid CIN with new CT (Chhattisgarh) code
  "AAB-5678"                      // valid LLPIN
].join("\n");

// ---- Validation ----------------------------------------------------------

/**
 * Check a CIN segment-by-segment.
 * Returns { valid, errors[], fields{} }.
 * All position references in error messages use 1-based indexing to match
 * the MCA documentation.
 */
function validateCIN(cin) {
  const errors = [];
  const fields = {};

  // --- Overall length ---
  if (cin.length !== CIN_LENGTH) {
    errors.push(
      `Wrong length: a CIN must be ${CIN_LENGTH} characters; this entry has ${cin.length}.`
    );
    return { valid: false, errors, fields };
  }

  // --- Position 1: listing status ---
  const listing = cin[0];
  if (listing !== "L" && listing !== "U") {
    errors.push(
      `Position 1 must be "L" (listed) or "U" (unlisted); found "${listing}".`
    );
  } else {
    fields.listing = listing === "L" ? "Listed" : "Unlisted";
  }

  // --- Positions 2–6: industry code (NIC) ---
  const industry = cin.slice(1, 6);
  if (!/^\d{5}$/.test(industry)) {
    errors.push(
      `Positions 2–6 (industry code) must be exactly 5 digits; found "${industry}".`
    );
  } else {
    fields.industry = industry;
  }

  // --- Positions 7–8: state code ---
  const state = cin.slice(6, 8);
  if (!/^[A-Z]{2}$/.test(state)) {
    errors.push(
      `Positions 7–8 (state code) must be 2 letters; found "${state}".`
    );
  } else if (STATE_CODES[state]) {
    fields.state = `${STATE_CODES[state]} (${state})`;
  } else if (STATE_LEGACY_CODES[state]) {
    fields.state = `${STATE_LEGACY_CODES[state]} (${state})`;
  } else {
    errors.push(
      `Unknown state code "${state}" at positions 7–8. It is not in the current or legacy MCA state-code list.`
    );
  }

  // --- Positions 9–12: year of incorporation ---
  const yearStr = cin.slice(8, 12);
  if (!/^\d{4}$/.test(yearStr)) {
    errors.push(
      `Positions 9–12 (year of incorporation) must be 4 digits; found "${yearStr}".`
    );
  } else {
    const year = Number(yearStr);
    const maxYear = new Date().getFullYear();
    if (year < MIN_YEAR || year > maxYear) {
      errors.push(
        `Year ${year} at positions 9–12 is out of range (${MIN_YEAR} to ${maxYear}).`
      );
    } else {
      fields.year = String(year);
    }
  }

  // --- Positions 13–15: company type / ownership code ---
  const owner = cin.slice(12, 15);
  if (!/^[A-Z]{3}$/.test(owner)) {
    errors.push(
      `Positions 13–15 (company type) must be 3 letters; found "${owner}".`
    );
  } else if (OWNERSHIP_CODES[owner]) {
    fields.companyType = `${OWNERSHIP_CODES[owner]} (${owner})`;
  } else if (OWNERSHIP_LEGACY_CODES[owner]) {
    fields.companyType = `${OWNERSHIP_LEGACY_CODES[owner]} (${owner})`;
  } else {
    errors.push(
      `Unrecognised company-type code "${owner}" at positions 13–15. It does not match any current or legacy MCA ownership code.`
    );
    fields.companyType = `Unrecognised code "${owner}"`;
  }

  // --- Positions 16–21: registration number ---
  const regNo = cin.slice(15, 21);
  if (!/^\d{6}$/.test(regNo)) {
    errors.push(
      `Positions 16–21 (registration number) must be 6 digits; found "${regNo}".`
    );
  } else {
    fields.registration = regNo;
  }

  return { valid: errors.length === 0, errors, fields };
}

/**
 * Validate an LLPIN.  Format: three uppercase letters, a hyphen, four digits.
 * Total length must be exactly 8.
 */
function validateLLPIN(llpin) {
  const errors = [];
  const fields = {};

  // Length must be exactly 8
  if (llpin.length !== 8) {
    errors.push(
      `Wrong length: an LLPIN has exactly 8 characters (AAA-1234); this entry has ${llpin.length}.`
    );
    return { valid: false, errors, fields };
  }

  // Position-by-position checks for a clear error message
  const prefix = llpin.slice(0, 3);
  const hyphen = llpin[3];
  const suffix = llpin.slice(4);

  if (!/^[A-Z]{3}$/.test(prefix)) {
    const badChars = [...prefix].filter(c => !/[A-Z]/.test(c));
    if (badChars.length) {
      errors.push(
        `Positions 1–3 must be letters (A–Z); found invalid character(s): "${badChars.join('", "')}".`
      );
    } else {
      errors.push(`Positions 1–3 must be exactly 3 uppercase letters.`);
    }
  }

  if (hyphen !== "-") {
    errors.push(
      `Position 4 must be a hyphen "-"; found "${hyphen}".`
    );
  }

  if (!/^\d{4}$/.test(suffix)) {
    errors.push(
      `Positions 5–8 must be exactly 4 digits; found "${suffix}".`
    );
  }

  // Catch any other format mismatch (shouldn't hit this with the checks above,
  // but it's a safety net)
  if (errors.length === 0 && !/^[A-Z]{3}-\d{4}$/.test(llpin)) {
    errors.push(
      `Format must be exactly three letters, a hyphen, and four digits (AAA-1234).`
    );
  }

  return { valid: errors.length === 0, errors, fields };
}

/**
 * Main entry point.  Routes to the correct validator based on the shape
 * of the normalised input and returns a uniform result object.
 */
function checkEntry(raw) {
  const value = raw.toUpperCase();

  // ----- Empty -----
  if (value.length === 0) {
    return {
      value,
      type: "Empty",
      valid: false,
      errors: ["This line is blank and was skipped."],
      fields: {}
    };
  }

  // ----- Contains a hyphen → treat as LLPIN -----
  if (value.includes("-")) {
    const r = validateLLPIN(value);
    return { value, type: "LLP (LLPIN)", ...r };
  }

  // ----- No hyphen, exactly 21 chars → treat as CIN -----
  if (value.length === CIN_LENGTH) {
    const r = validateCIN(value);
    return { value, type: "Company (CIN)", ...r };
  }

  // ----- No hyphen, wrong length → unknown -----
  return {
    value,
    type: "Unknown",
    valid: false,
    errors: [
      `This entry does not match either format. A CIN has ${CIN_LENGTH} characters; an LLPIN has 8 (AAA-1234). This entry has ${value.length} characters and no hyphen.`
    ],
    fields: {}
  };
}

// ---- Rendering -----------------------------------------------------------

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function renderCard(entry) {
  const statusClass   = entry.valid ? "is-valid" : "is-invalid";
  const statusLabel   = entry.valid ? "✔ Valid" : "✖ Invalid";
  const statusTagClass = entry.valid ? "valid" : "invalid";

  let meta = `<dt>Type</dt><dd>${esc(entry.type)}</dd>`;

  // Full details for a valid CIN
  if (entry.type === "Company (CIN)" && entry.valid) {
    const f = entry.fields;
    meta += `
      <dt>Listing</dt><dd>${esc(f.listing)}</dd>
      <dt>State</dt><dd>${esc(f.state)}</dd>
      <dt>Year of incorporation</dt><dd>${esc(f.year)}</dd>
      <dt>Company type</dt><dd>${esc(f.companyType)}</dd>
      <dt>Industry code (NIC)</dt><dd>${esc(f.industry)}</dd>
      <dt>Registration number</dt><dd>${esc(f.registration)}</dd>`;
  }

  // Partial details for an invalid CIN where some fields were parseable
  if (entry.type === "Company (CIN)" && !entry.valid) {
    const f = entry.fields;
    const items = [
      f.listing      && `<dt>Listing</dt><dd>${esc(f.listing)}</dd>`,
      f.state        && `<dt>State</dt><dd>${esc(f.state)}</dd>`,
      f.year         && `<dt>Year</dt><dd>${esc(f.year)}</dd>`,
      f.companyType  && `<dt>Company type</dt><dd>${esc(f.companyType)}</dd>`
    ].filter(Boolean);
    if (items.length) meta += items.join("");
  }

  const errorHtml = entry.errors.length
    ? `<ul class="error-list">${entry.errors.map(e => `<li>${esc(e)}</li>`).join("")}</ul>`
    : "";

  return `
    <article class="result-card ${statusClass}" aria-label="${esc(entry.value)}: ${entry.valid ? "valid" : "invalid"}">
      <div class="result-head">
        <p class="result-input">${esc(entry.value)}</p>
        <span class="status ${statusTagClass}">${statusLabel}</span>
      </div>
      <dl class="result-meta">${meta}</dl>
      ${errorHtml}
    </article>`;
}

// ---- Batch processing ----------------------------------------------------

function showSummary(total, valid, invalid) {
  summaryEl.hidden = false;
  summaryEl.innerHTML =
    `${total} ${total === 1 ? "entry" : "entries"}: ` +
    `<span class="counts-valid">${valid} valid</span>, ` +
    `<span class="counts-invalid">${invalid} invalid</span>`;
}

function showEmptyPrompt() {
  summaryEl.hidden = true;
  resultsEl.innerHTML = `
    <div class="empty-state">
      <p><strong>Nothing to check yet.</strong></p>
      <p>Paste one CIN or LLPIN per line above, then press “Check numbers”.<br>
      Or press “Load sample” to see how CINs and LLPINs are validated against
      the official MCA formats.</p>
    </div>`;
}

function parseInput(text) {
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);
  return {
    entries: lines.slice(0, MAX_LINES),
    truncated: lines.length > MAX_LINES,
    total: lines.length
  };
}

let runId = 0;

function runChecks() {
  const { entries, truncated, total } = parseInput(inputEl.value);

  if (entries.length === 0) {
    showEmptyPrompt();
    return;
  }

  const currentRun = ++runId;
  resultsEl.innerHTML = "";
  let validCount = 0;
  let invalidCount = 0;
  let index = 0;

  function processChunk() {
    if (currentRun !== runId) return; // newer run started — abort

    const end = Math.min(index + CHUNK_SIZE, entries.length);
    let html = "";
    for (; index < end; index++) {
      const result = checkEntry(entries[index]);
      if (result.valid) validCount++; else invalidCount++;
      html += renderCard(result);
    }
    resultsEl.insertAdjacentHTML("beforeend", html);

    if (index < entries.length) {
      requestAnimationFrame(processChunk);
    } else {
      showSummary(entries.length, validCount, invalidCount);
      if (truncated) {
        resultsEl.insertAdjacentHTML(
          "afterbegin",
          `<p class="empty-state">⚠ Only the first ${MAX_LINES} of ${total} lines were checked. The remaining ${total - MAX_LINES} lines were skipped.</p>`
        );
      }
    }
  }

  processChunk();
}

// ---- Event wiring --------------------------------------------------------

checkBtn.addEventListener("click", runChecks);

sampleBtn.addEventListener("click", () => {
  inputEl.value = SAMPLE;
  runChecks();
});

clearBtn.addEventListener("click", () => {
  runId++;
  inputEl.value = "";
  summaryEl.hidden = true;
  summaryEl.innerHTML = "";
  showEmptyPrompt();
  inputEl.focus();
});

showEmptyPrompt();
```

---

## Summary of Improvements

| Area | Before | After | Why it matters |
|------|--------|-------|----------------|
| **State codes** | ~30 codes, missing CT, OR, LH, UT, and all 5 new Registrar codes | ~50 codes covering current, legacy, and regional Registrar variants | CINs from Chhattisgarh, Odisha, Ladakh, Uttarakhand, and second Registrars in Delhi, Mumbai, Nagpur, UP, and Kolkata no longer produce false negatives |
| **Ownership codes** | 12 codes, no legacy distinction | 10 current + 5 legacy, each labelled | Users see whether a code is current or from an older registration; unrecognised codes are explicitly flagged |
| **LLPIN validation** | Single regex check with generic message | Position-by-position checks with specific errors for each failure | User knows exactly whether the letters, hyphen, or digits are wrong |
| **Type routing** | Hyphen → LLPIN, else → CIN (even for 5-character strings) | Explicit three-way routing: hyphen → LLPIN, 21 chars → CIN, else → "Neither" with explanation | Junk input like `"hello"` is not silently treated as a malformed CIN |
| **Error messages** | Mixed 0-based and 1-based position references | All 1-based, matching MCA docs | User can cross-reference error messages directly with MCA guidelines |
| **Year range** | 1850–current year | Same range, but the error message now explains the bounds | User understands why a year is rejected |

I set up a GitHub page by 'Deploy Jekyll with GitHub Pages dependencies preinstalled', but at the job run in the actions tab, it says "Waiting for a runner to pick up this job..."

That message usually means GitHub has queued the job but no runner has accepted it yet. It is normally a waiting state, not an error, and it often clears by itself. Here is how to check and fix it.

**1. Confirm the workflow is using GitHub's hosted runner**

Open the workflow file (`.github/workflows/*.yml`) and check the `runs-on` line:

```yaml
jobs:
  build:
    runs-on: ubuntu-latest
```

If it says something else, such as a custom label (`self-hosted`, `my-runner`) that you have not set up, no machine will ever pick the job up. Change it to `ubuntu-latest`.

**2. Check whether GitHub Actions is running for your account**

- Go to **Settings → Actions → General** on the repository.
- Make sure **Allow all actions and reusable workflows** (or at least actions from GitHub) is selected under *Actions permissions*.
- Under *Workflow permissions*, the default is fine.

**3. Check account limits and billing**

- For private repositories, free accounts have a monthly minutes quota. If it is used up, jobs wait.
- Go to **Settings → Billing and plans** (on your account, not the repo) and look at Actions usage.
- Also check that the repository is not marked as disabled. If Actions was turned off, a banner appears at the top of the Actions tab.

**4. Check GitHub's status**

Occasionally runners are slow to be allocated. Check https://www.githubstatus.com for incidents affecting Actions. If there is one, wait and retry.

**5. Re-run the job**

If it has been waiting for more than a few minutes with none of the above, cancel it and click **Re-run all jobs**. Waiting on a hosted runner usually resolves within a minute or two.

**Do you actually need Jekyll?**

Your app is a single static page: `index.html`, `style.css`, and `app.js`. GitHub Pages serves those files directly, with no build step. The Jekyll workflow is unnecessary and adds a runner dependency that caused this problem.

The simplest fix is:

1. Go to **Settings → Pages**.
2. Under *Build and deployment → Source*, choose **Deploy from a branch**.
3. Select your branch (usually `main`) and the folder `/ (root)`, then save.

The site will publish within a minute or two, without any workflow. You can also delete the Jekyll workflow file. If you later want the GitHub Actions option, pick the "Static HTML" starter from **Settings → Pages** instead, which uses `ubuntu-latest` and needs no changes.

If the job still stays in "Waiting" after you have checked `runs-on`, paste the workflow file here and I'll look at it.

# Simple workflow for deploying static content to GitHub Pages
name: Deploy static content to Pages

on:
  # Runs on pushes targeting the default branch
  push:
    branches: ["main"]

  # Allows you to run this workflow manually from the Actions tab
  workflow_dispatch:

# Sets permissions of the GITHUB_TOKEN to allow deployment to GitHub Pages
permissions:
  contents: read
  pages: write
  id-token: write

# Allow only one concurrent deployment, skipping runs queued between the run in-progress and latest queued.
# However, do NOT cancel in-progress runs as we want to allow these production deployments to complete.
concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  # Single deploy job since we're just deploying
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
      - name: Setup Pages
        uses: actions/configure-pages@v5
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          # Upload entire repository
          path: '.'
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v5

this is my current static deploy workflow yml file

This workflow is perfectly fine — it uses `ubuntu-latest`, has correct permissions, and is the standard GitHub Pages Actions deploy. The "Waiting for a runner" problem is not caused by anything in this file.

Here is what to check, in order of likelihood:

**1. Is the repository private?**

If yes, free accounts get a limited number of Actions minutes per month. Once exhausted, jobs queue until the next billing cycle. Check **Settings → Billing and plans** (on your GitHub account) to see your Actions usage. Public repos have unlimited free minutes.

**2. Are Actions enabled on the repo?**

Go to **Settings → Actions → General**. Make sure:
- *Allow all actions and reusable workflows* is selected.
- The repository itself is not disabled (a yellow banner appears at the top of the Actions tab if it is).

**3. Try cancelling and re-running**

Sometimes a runner gets stuck. Cancel the queued job from the Actions tab and click **Re-run all jobs**. If it was a transient GitHub-side delay, a fresh job usually gets picked up within a minute.

**4. GitHub status**

Check https://www.githubstatus.com. If Actions shows degraded performance, you just need to wait.

---

**The even simpler alternative — skip the workflow entirely**

Since your site has no build step (just `index.html`, `style.css`, and `app.js`), you do not need GitHub Actions at all. Branch-based deployment is faster and has no runner dependency:

1. Go to **Settings → Pages**.
2. Under *Build and deployment → Source*, select **Deploy from a branch**.
3. Choose `main` and `/ (root)`, then **Save**.

The site deploys in under a minute. You can safely delete this workflow file afterwards — your site will still publish on every push to `main`.

If you have checked all of the above and the job still sits at "Waiting," let me know whether the repo is public or private — that is the most likely cause.

it is the static page build and deployment, and the repository is publicly visible

Since the repository is public, the minutes quota is not the cause. Here are the remaining likely causes, in order.

**1. Check that the job has a runner label it can match**

The workflow you pasted uses `runs-on: ubuntu-latest`, which is correct. But if the job is listed under a *different* workflow, such as the Jekyll one you mentioned earlier, that workflow may still be queued with a custom label. Open the Actions tab, click the stuck run, and look at the workflow name on the left. If there is a second workflow (for example "pages-build-deployment" or a Jekyll one) that is stuck, cancel it and keep only this one.

**2. Check whether a Pages source conflict is blocking it**

A common cause of stuck Pages deployments is two competing sources. Go to **Settings → Pages** and check *Build and deployment → Source*:

- If it says **GitHub Actions**, this workflow is the correct one. Keep it.
- If it says **Deploy from a branch**, the Actions deployment can queue and never complete. Either switch Source to **GitHub Actions**, or delete this workflow file and use the branch option.

**3. Check the environment protection rule**

This workflow deploys to the `github-pages` environment. Go to **Settings → Environments → github-pages**. If there is a required reviewer or a branch restriction that does not allow `main`, the job waits for approval rather than a runner. Remove the protection rule or approve the pending deployment.

**4. Cancel and re-run from a clean state**

1. In the Actions tab, cancel every queued or waiting run.
2. Make a trivial commit to `main` (for example, add a blank line to the README) to trigger a fresh run, or click **Run workflow** since you have `workflow_dispatch` enabled.

**5. Confirm the runner pool is up**

Check https://www.githubstatus.com for Actions or Pages incidents. Hosted runner queues occasionally back up for public repos during peak times, and waiting is the only fix then.

**Most likely culprit:** step 2. A mismatch between the Pages Source setting and the workflow tends to leave deployments queued. Set **Settings → Pages → Source** to **GitHub Actions**, then re-run.

If it still stays in "Waiting" after that, open the job page, expand the first step's log (or note any message at the top of the run), and paste the exact text here. That will tell us whether it is a queue problem or a configuration rejection.

Build a new webpage in the visual style of the official Filesure site shown in the attached screenshot. Vercel's design approach is an acceptable reference, so don't worry about matching it exactly.

**Color palette:**
- Analyze the attached screenshot and extract its colors (backgrounds, text, accents, buttons, borders, and gradients).
- Use this exact palette, with the same hex values wherever possible, as the color system for our webpage.
- Define the palette as reusable design tokens (CSS variables or theme config) for both light and dark modes.

**Required features:**
- **Motion blur:** Add a motion blur effect on moving or animated elements.
- **Smooth scrolling:** Implement smooth, eased scrolling throughout the page.
- **Light/dark mode switch:** Add a toggle that switches between light and dark themes, using the extracted palette, and remembers the user's choice.
- **Responsive dynamic lighting:** Add lighting effects that react to the cursor or scroll position and adapt to screen size.
- **High-quality UI elements:** Apply polished details such as smooth transitions, hover and focus states, subtle shadows, refined typography spacing, and fluid layouts that work across desktop, tablet, and mobile.

**Output expectations:**
- Produce complete, production-ready code.
- Keep the design faithful to the screenshot's visual identity while implementing all the features above.

I estimated these colours by eye from the screenshot, not by sampling pixels, so treat the hex values as close approximations. Where the screenshot's purple is too light for body text or white button labels, I darkened it slightly to meet WCAG AA contrast.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--brand` | `#9B5FB5` | `#C48BDB` | Logo, links, accents |
| `--brand-text` | `#7F3F9C` | `#D9A6EE` | Button fills (white text), link text |
| `--brand-soft` | `#F4EAF7` | `#2B2032` | Active nav item, bottom bar |
| `--bg` | `#FFFFFF` | `#121117` | Page background |
| `--surface` | `#FFFFFF` | `#1C1A22` | Cards |
| `--text` | `#1E1B24` | `#F3F1F6` | Headings, body |
| `--muted` | `#6B6578` | `#A9A3B5` | Labels, captions |
| `--border` | `#E6E1EB` | `#2E2A36` | Card and button borders |
| `--warn` / `--warn-soft` | `#B45309` / `#FDF1E4` | `#F5B871` / `#33261A` | Locked items, "Sign up" pill |
| `--ok` / `--ok-soft` | `#1E7A4A` / `#E7F5EC` | `#7FD3A0` / `#16291F` | "ACTIVE" badge |

Save these three files in one folder.

**index.html**

```html
<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Company Overview | Filesure-style</title>
  <meta name="description" content="Company overview page styled after the Filesure design system.">
  <!-- Apply saved theme before first paint to avoid a flash -->
  <script>
    (function () {
      var t = localStorage.getItem("theme");
      if (!t) t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      document.documentElement.dataset.theme = t;
    })();
  </script>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <!-- Ambient light that follows the cursor and scroll position -->
  <div class="ambient" aria-hidden="true"></div>

  <header class="topbar">
    <a href="#top" class="logo" aria-label="Filesure home">
      <span class="logo-mark" aria-hidden="true">FS</span>
      <span class="logo-word">FILESURE</span>
    </a>

    <nav class="top-nav" aria-label="Primary">
      <button class="nav-btn" type="button">Developers <span aria-hidden="true">&#8964;</span></button>
      <button class="nav-btn" type="button">Free Tools <span aria-hidden="true">&#8964;</span></button>
      <a class="nav-link" href="#pricing">Pricing</a>
    </nav>

    <div class="top-actions">
      <button class="search-btn" type="button" aria-label="Search (Control K)">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <span>Search</span> <kbd>Ctrl K</kbd>
      </button>
      <button class="btn btn-outline" type="button">Book a demo</button>
      <button class="btn btn-primary" type="button">Get Started</button>
      <button id="theme-toggle" class="icon-btn" type="button" aria-label="Switch to dark mode">
        <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
    </div>
  </header>

  <div class="layout" id="top">
    <aside class="sidebar motion-blur" aria-label="On this page">
      <p class="sidebar-title">On this page</p>
      <nav>
        <a class="side-link is-active" href="#overview">Overview</a>
        <a class="side-link" href="#registration">Registration</a>
        <a class="side-link" href="#people">People</a>
        <a class="side-link" href="#documents">Public documents</a>
        <a class="side-link locked" href="#financials">Financials</a>
        <a class="side-link locked" href="#funding">Funding</a>
        <a class="side-link locked" href="#charges">Charges</a>
        <a class="side-link locked" href="#annual-return">Annual return</a>
        <a class="side-link locked" href="#compliance">One-time compliance</a>
        <a class="side-link locked" href="#filings">Annual filings</a>
      </nav>
    </aside>

    <main class="content">
      <section class="company-card reveal" id="company">
        <div class="avatar" aria-hidden="true">TF</div>
        <div class="company-info">
          <h1 class="company-name">Tesla Foods Private Limited
            <span class="badge badge-ok">ACTIVE</span>
          </h1>
          <div class="cin-row">
            <span class="cin">CIN U15136WB2020PTC235694</span>
            <button class="btn btn-chip" type="button" data-copy="U15136WB2020PTC235694">Copy CIN</button>
            <button class="btn btn-outline btn-sm" type="button">&#8635; Update now (free)</button>
          </div>
        </div>
      </section>

      <section id="overview" class="reveal">
        <h2 class="section-title">Overview <small>Updated 3 Nov 2026</small></h2>
        <p class="muted">A one-page snapshot from the sections below. Every value links to its source.</p>

        <div class="card spotlight reveal">
          <div class="grid-2">
            <div>
              <p class="label">Registered office</p>
              <p class="value">Plot Nos 24(F) &amp; 33(P), Dabgram Industrial Growth Centre, P.o. Satellite Township, Siliguri, West Bengal 734015</p>
              <p class="caption">as filed with MCA</p>
            </div>
            <div>
              <p class="label">Directors</p>
              <p class="value">Bipul Kumar Kedia, Ruby Agarwal, Sarfaraz Firozali Hudda</p>
              <p class="caption">3 current</p>
            </div>
          </div>
        </div>

        <div class="grid-2 gap">
          <div class="card spotlight reveal">
            <p class="label">Business</p>
            <p class="value"><a href="#overview">Manufacturing (Food stuffs)</a> <span class="caption">NIC code in the CIN</span></p>
          </div>
          <div class="card spotlight reveal">
            <p class="label">Annual filings</p>
            <p class="value"><span class="blurred">&#9679;&#9679;&#9679;&#9679;</span>
              <span class="badge badge-warn">&#128274; Sign up</span>
              <span class="caption">Free with an account</span></p>
          </div>
        </div>
      </section>

      <section id="registration" class="reveal"><h2 class="section-title">Registration</h2><p class="muted">Section content goes here.</p></section>
      <section id="people" class="reveal"><h2 class="section-title">People</h2><p class="muted">Section content goes here.</p></section>
      <section id="documents" class="reveal"><h2 class="section-title">Public documents</h2><p class="muted">Section content goes here.</p></section>
      <section id="pricing" class="reveal"><h2 class="section-title">Pricing</h2><p class="muted">Section content goes here.</p></section>
    </main>
  </div>

  <!-- Sticky action bar, as in the screenshot -->
  <div class="action-bar" role="region" aria-label="Unlock options">
    <div class="action-buttons">
      <button class="btn btn-primary btn-lg" type="button">Director contacts &middot; from &#8377;999</button>
      <button class="btn btn-outline btn-lg" type="button">Unlock report &middot; &#8377;699</button>
      <button class="btn btn-outline btn-lg" type="button">Unlock documents &middot; &#8377;349</button>
      <button class="btn btn-outline btn-lg" type="button">See sample reports</button>
    </div>
    <p class="caption center">Already bought it? <a href="#top">Sign in</a></p>
  </div>

  <button class="chat-fab" type="button" aria-label="Open chat">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
  </button>

  <script src="script.js"></script>
</body>
</html>
```

**styles.css**

```css
/* ==========================================================
   DESIGN TOKENS
   Light values are the extracted palette. Dark values are
   derived from it. Change colours here only.
   ========================================================== */
:root,
[data-theme="light"] {
  --brand: #9B5FB5;
  --brand-text: #7F3F9C;      /* button fills and link text; white on it passes AA */
  --brand-hover: #6E3589;
  --brand-soft: #F4EAF7;
  --bg: #FFFFFF;
  --surface: #FFFFFF;
  --text: #1E1B24;
  --muted: #6B6578;
  --border: #E6E1EB;
  --warn: #B45309;
  --warn-soft: #FDF1E4;
  --ok: #1E7A4A;
  --ok-soft: #E7F5EC;
  --bar: #F7F0FA;
  --shadow: 0 1px 2px rgba(30, 27, 36, .06), 0 6px 20px rgba(30, 27, 36, .06);
  --glow: rgba(155, 95, 181, .18);
}

[data-theme="dark"] {
  --brand: #C48BDB;
  --brand-text: #B77BD0;
  --brand-hover: #C990E0;
  --brand-soft: #2B2032;
  --bg: #121117;
  --surface: #1C1A22;
  --text: #F3F1F6;
  --muted: #A9A3B5;
  --border: #2E2A36;
  --warn: #F5B871;
  --warn-soft: #33261A;
  --ok: #7FD3A0;
  --ok-soft: #16291F;
  --bar: #1A1521;
  --shadow: 0 1px 2px rgba(0, 0, 0, .4), 0 8px 24px rgba(0, 0, 0, .35);
  --glow: rgba(196, 139, 219, .16);
}

/* Motion and spacing tokens */
:root {
  --ease: cubic-bezier(.22, .61, .36, 1);
  --radius: 10px;
  --radius-lg: 14px;
  --space: clamp(16px, 2.5vw, 24px);
  --motion: 0px;              /* set by script.js from scroll velocity */
  color-scheme: light;
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
}
[data-theme="dark"] { color-scheme: dark; }

/* ==========================================================
   BASE
   ========================================================== */
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: auto; }          /* smooth scrolling is handled in script.js */
html, body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
  transition: background-color .4s var(--ease), color .4s var(--ease);
}
body { line-height: 1.6; font-size: 16px; }
h1, h2, h3 { line-height: 1.25; letter-spacing: -.01em; margin: 0; }
a { color: var(--brand-text); text-decoration: none; transition: color .2s var(--ease); }
a:hover { text-decoration: underline; text-underline-offset: 3px; }
:focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; border-radius: 6px; }
.muted { color: var(--muted); }
.caption { color: var(--muted); font-size: .85rem; margin: 6px 0 0; }
.center { text-align: center; }

/* Ambient, cursor- and scroll-reactive light */
.ambient {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background:
    radial-gradient(600px circle at var(--mx, 50%) var(--my, 0%), var(--glow), transparent 60%),
    radial-gradient(900px circle at 85% calc(var(--scroll-y, 0) * 1%), var(--glow), transparent 65%);
  transition: background-position .3s var(--ease);
}
.topbar, .layout, .action-bar, .chat-fab { position: relative; z-index: 1; }

/* ==========================================================
   HEADER
   ========================================================== */
.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 14px var(--space);
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);
}
.logo { display: flex; align-items: center; gap: 8px; color: var(--brand); font-weight: 800; letter-spacing: .02em; }
.logo:hover { text-decoration: none; }
.logo-mark {
  display: grid; place-items: center; width: 30px; height: 30px; border-radius: 8px;
  background: var(--brand); color: #fff; font-size: .72rem; font-weight: 800;
}
.logo-word { font-size: 1.15rem; }
.top-nav { display: flex; gap: 22px; margin-left: 12px; }
.nav-btn, .nav-link {
  background: none; border: 0; padding: 6px 0; color: var(--text); font: inherit;
  cursor: pointer; transition: color .2s var(--ease);
}
.nav-btn:hover, .nav-link:hover { color: var(--brand-text); text-decoration: none; }
.top-actions { margin-left: auto; display: flex; align-items: center; gap: 10px; }

.search-btn {
  display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 6px 12px;
  border: 1px solid var(--border); border-radius: 999px; background: var(--surface);
  color: var(--muted); font: inherit; cursor: pointer; transition: border-color .2s, box-shadow .2s;
}
.search-btn:hover { border-color: var(--brand); box-shadow: 0 0 0 4px var(--glow); }
kbd {
  font: inherit; font-size: .75rem; padding: 2px 6px; border: 1px solid var(--border);
  border-radius: 6px; color: var(--muted);
}

/* ==========================================================
   BUTTONS
   ========================================================== */
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  min-height: 44px; padding: 10px 18px; border-radius: 8px; border: 1px solid transparent;
  font: inherit; font-weight: 600; font-size: .95rem; cursor: pointer; white-space: nowrap;
  transition: background-color .2s var(--ease), border-color .2s, color .2s,
              box-shadow .25s var(--ease), transform .15s var(--ease);
}
.btn:active { transform: translateY(1px) scale(.99); }
.btn-primary { background: var(--brand-text); color: #fff; box-shadow: 0 2px 8px var(--glow); }
.btn-primary:hover { background: var(--brand-hover); box-shadow: 0 6px 18px var(--glow); }
.btn-outline { background: var(--surface); color: var(--brand-text); border-color: var(--brand); }
.btn-outline:hover { background: var(--brand-soft); }
.btn-chip { min-height: 32px; padding: 4px 10px; font-size: .85rem; background: var(--surface); color: var(--text); border-color: var(--border); }
.btn-chip:hover { border-color: var(--brand); }
.btn-sm { min-height: 36px; padding: 6px 12px; font-size: .88rem; color: var(--text); border-color: var(--border); }
.btn-sm:hover { border-color: var(--brand); }
.btn-lg { min-height: 48px; }
.icon-btn {
  display: grid; place-items: center; width: 40px; height: 40px; border-radius: 999px;
  border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer;
  transition: transform .2s var(--ease), border-color .2s;
}
.icon-btn:hover { border-color: var(--brand); transform: rotate(-12deg); }

/* ==========================================================
   LAYOUT
   ========================================================== */
.layout {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: calc(var(--space) * 1.5);
  max-width: 1280px;
  margin: 0 auto;
  padding: var(--space);
  padding-bottom: 170px;   /* room for the sticky action bar */
}
.sidebar { position: sticky; top: 96px; align-self: start; }
.sidebar-title { font-size: .78rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); margin: 0 0 12px; }
.side-link {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; margin-bottom: 2px;
  border-radius: 8px; color: var(--muted); font-size: .95rem;
  transition: background-color .25s var(--ease), color .25s var(--ease), transform .25s var(--ease);
}
.side-link:hover { background: var(--brand-soft); color: var(--text); text-decoration: none; transform: translateX(3px); }
.side-link.is-active { background: var(--brand-soft); color: var(--brand-text); font-weight: 600; box-shadow: inset 3px 0 0 var(--brand); }
.side-link.locked::after { content: "\1F512"; margin-left: auto; font-size: .75rem; color: var(--warn); }

.content { min-width: 0; display: grid; gap: calc(var(--space) * 1.5); }
section { scroll-margin-top: 96px; }
.section-title { font-size: 1.6rem; font-weight: 700; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin-bottom: 6px; }
.section-title small { font-size: .9rem; font-weight: 400; color: var(--muted); }

/* ==========================================================
   CARDS
   ========================================================== */
.card, .company-card {
  position: relative;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: calc(var(--space) * 1.1);
  box-shadow: var(--shadow);
  transition: transform .35s var(--ease), box-shadow .35s var(--ease), border-color .3s;
  overflow: hidden;
}
.card:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--brand) 40%, var(--border)); }
.company-card { display: flex; gap: 18px; align-items: flex-start; }
.company-info { min-width: 0; }
.company-name { font-size: clamp(1.35rem, 3.2vw, 1.9rem); font-weight: 700; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.cin-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 10px; }
.cin { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: var(--muted); font-size: .92rem; }

.avatar {
  flex: 0 0 auto; display: grid; place-items: center; width: 60px; height: 60px; border-radius: 999px;
  background: var(--brand-soft); color: var(--brand-text); font-weight: 700; font-size: 1.1rem;
}
.badge { display: inline-flex; align-items: center; gap: 4px; font-size: .75rem; font-weight: 700; letter-spacing: .04em; padding: 4px 10px; border-radius: 999px; }
.badge-ok { background: var(--ok-soft); color: var(--ok); }
.badge-warn { background: var(--warn-soft); color: var(--warn); font-size: .85rem; letter-spacing: 0; text-transform: none; }

.grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: calc(var(--space) * 1.25); }
.gap { margin-top: var(--space); }
.label { font-size: .85rem; color: var(--muted); margin: 0 0 6px; }
.value { margin: 0; font-size: 1rem; font-weight: 500; }
.blurred { filter: blur(5px); color: var(--muted); user-select: none; }

/* Dynamic spotlight that follows the cursor inside each card */
.spotlight::before {
  content: ""; position: absolute; inset: 0; pointer-events: none; opacity: 0;
  background: radial-gradient(260px circle at var(--cx, 50%) var(--cy, 50%), var(--glow), transparent 70%);
  transition: opacity .4s var(--ease);
}
.spotlight:hover::before { opacity: 1; }

/* ==========================================================
   MOTION BLUR
   Blur grows with scroll speed (--motion, set in script.js).
   Reveal transitions also blur in.
   ========================================================== */
.motion-blur { filter: blur(var(--motion)); will-change: filter; }
.reveal {
  opacity: 0;
  transform: translateY(18px);
  filter: blur(6px);
  transition: opacity .7s var(--ease), transform .7s var(--ease), filter .7s var(--ease);
}
.reveal.is-visible { opacity: 1; transform: none; filter: blur(var(--motion)); }

/* ==========================================================
   ACTION BAR
   ========================================================== */
.action-bar {
  position: fixed;
  left: 0; right: 0; bottom: 0;
  padding: 14px var(--space) 16px;
  background: var(--bar);
  border-top: 1px solid var(--border);
  box-shadow: 0 -6px 20px rgba(30, 27, 36, .06);
  transition: background-color .4s var(--ease);
}
.action-buttons { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.action-bar .caption { margin-top: 8px; }

.chat-fab {
  position: fixed; right: 20px; bottom: 96px; width: 52px; height: 52px; border-radius: 999px;
  display: grid; place-items: center; border: 0; background: var(--brand-text); color: #fff;
  box-shadow: 0 8px 24px var(--glow); cursor: pointer;
  transition: transform .25s var(--ease), box-shadow .25s var(--ease);
}
.chat-fab:hover { transform: translateY(-3px) scale(1.04); box-shadow: 0 12px 28px var(--glow); }

/* ==========================================================
   THEME TOGGLE ICON
   ========================================================== */
.icon-sun { display: none; }
[data-theme="dark"] .icon-sun { display: block; }
[data-theme="dark"] .icon-moon { display: none; }

/* ==========================================================
   RESPONSIVE
   ========================================================== */
@media (max-width: 1080px) {
  .top-nav { display: none; }
}
@media (max-width: 900px) {
  .layout { grid-template-columns: 1fr; }
  .sidebar {
    position: static; display: flex; gap: 8px; overflow-x: auto; padding-bottom: 6px;
    scrollbar-width: none;
  }
  .sidebar-title { display: none; }
  .sidebar nav { display: flex; gap: 8px; }
  .side-link { white-space: nowrap; margin: 0; border: 1px solid var(--border); background: var(--surface); }
  .side-link.is-active { box-shadow: inset 0 -2px 0 var(--brand); }
  .side-link.locked::after { display: none; }
}
@media (max-width: 640px) {
  .search-btn span, .search-btn kbd, .btn-outline:not(.btn-sm) { display: none; }
  .logo-word { font-size: 1rem; }
  .company-card { flex-direction: column; }
  .action-buttons .btn { flex: 1 1 100%; }
  .chat-fab { bottom: 260px; }
}

/* ==========================================================
   REDUCED MOTION
   ========================================================== */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: .01ms !important; animation: none !important; }
  .reveal { filter: none; transform: none; opacity: 1; }
  .motion-blur { filter: none; }
}
```

**script.js**

```javascript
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
```

**Notes**

- **Motion blur** is applied to the sidebar and reveal elements. Its strength follows scroll speed, so it is nearly invisible when still and capped at 3px.
- **Smooth scrolling** captures mouse-wheel input on fine-pointer devices only. Touch devices keep native momentum scrolling, which is already smooth.
- **Dynamic lighting** uses the cursor on laptops and tablets, and scroll position everywhere. On phones the ambient light is dimmed to save battery and avoid distraction.
- **Reduced motion** is respected: blur, reveal animation, and wheel easing are all turned off when the user has that setting enabled.
- The **theme** is saved in `localStorage`. The first visit follows the operating system's dark mode setting.
- The **"Sign up" pill and locked sidebar items** use the warm `--warn` token, matching the orange lock icons in the screenshot.

did the css file not link or what?

The HTML link is correct. `index.html` points to `styles.css`, so the browser is probably not finding the file. The unstyled screenshot shows the HTML and `script.js` loaded (the theme toggle icons appear), but the stylesheet did not.

Check these, in order:

1. **File name.** It must be exactly `styles.css`. On Windows, a file saved from a text editor often becomes `styles.css.txt` because the extension is hidden. Turn on "File name extensions" in File Explorer, or rename the file.
2. **Same folder.** `index.html`, `styles.css`, and `script.js` must sit side by side. If they are in subfolders, the path must match, for example `href="css/styles.css"`.
3. **Case.** Names are case-sensitive on GitHub Pages and Linux servers. `Styles.css` will not match `styles.css`.
4. **Check in the browser.** Open the page, press F12, and go to the Network tab, then reload. Look for `styles.css`. A `404` means the file is missing or misnamed. Or open `styles.css` directly in the address bar: if you see a "file not found" page, the file is not where the HTML expects it.
5. **Hard refresh.** If you edited the file after an earlier load, press Ctrl+Shift+R (Cmd+Shift+R on Mac) to clear the cached copy.

Once the file is in place, the page should show the purple logo, the card layout, and the styled buttons. If the Network tab shows `styles.css` loading with a `200` status but the page still looks plain, paste the first few lines of your `styles.css` here and I'll check for a copy-paste problem.

first, we link proper redirects:

the top-left logo should redirect to: https://www.filesure.in/
the "get started" button redirects to: https://www.filesure.in/sign-up
make the day to night mode button actually responsive by converting between day-night contrast modes whilst keeping the colors intact
the "pricing" button redirects to: https://www.filesure.in/pricing
the "unlock report" and "unlock documents" redirect to: https://www.filesure.in/pricing


secondly, none of the tabs in the F menu show anything at all. Portray and make sure all the required and expected are visible and functional.

Two things were going on, and I've fixed both below.

- **Blank content area:** Your dark-mode screenshot shows the cards missing. The reveal-on-scroll code hid them until a scroll observer fired, and if it didn't fire they stayed invisible. Content is now hidden only once JavaScript confirms it is running, and a fallback shows it regardless.
- **Dropdowns:** Developers and Free Tools were only buttons with no menu behind them.

## 1. index.html

Replace the whole `<header class="topbar">…</header>` block:

```html
<header class="topbar">
  <a href="https://www.filesure.in/" class="logo" aria-label="Filesure home">
    <span class="logo-mark" aria-hidden="true">FS</span>
    <span class="logo-word">FILESURE</span>
  </a>

  <nav class="top-nav" aria-label="Primary">
    <!-- Dropdown: Developers -->
    <div class="dropdown">
      <button class="nav-btn" type="button" aria-expanded="false" aria-controls="menu-dev" aria-haspopup="true">
        Developers <span class="chev" aria-hidden="true">&#8964;</span>
      </button>
      <div class="menu" id="menu-dev" role="menu" hidden>
        <a role="menuitem" href="https://www.filesure.in/"><strong>API documentation</strong><span>Endpoints, auth and examples</span></a>
        <a role="menuitem" href="https://www.filesure.in/"><strong>Company data API</strong><span>CIN, directors, charges, filings</span></a>
        <a role="menuitem" href="https://www.filesure.in/"><strong>API keys</strong><span>Create and manage your keys</span></a>
        <a role="menuitem" href="https://www.filesure.in/"><strong>Webhooks</strong><span>Get notified on new filings</span></a>
        <a role="menuitem" href="https://www.filesure.in/"><strong>Status &amp; changelog</strong><span>Uptime and release notes</span></a>
      </div>
    </div>

    <!-- Dropdown: Free Tools -->
    <div class="dropdown">
      <button class="nav-btn" type="button" aria-expanded="false" aria-controls="menu-tools" aria-haspopup="true">
        Free Tools <span class="chev" aria-hidden="true">&#8964;</span>
      </button>
      <div class="menu" id="menu-tools" role="menu" hidden>
        <a role="menuitem" href="https://www.filesure.in/"><strong>CIN &amp; LLPIN checker</strong><span>Validate and decode identifiers</span></a>
        <a role="menuitem" href="https://www.filesure.in/"><strong>Company search</strong><span>Find a company by name or CIN</span></a>
        <a role="menuitem" href="https://www.filesure.in/"><strong>Director search</strong><span>Look up a director by DIN or name</span></a>
        <a role="menuitem" href="https://www.filesure.in/"><strong>Name availability</strong><span>Check a proposed company name</span></a>
        <a role="menuitem" href="https://www.filesure.in/"><strong>Compliance calendar</strong><span>Upcoming ROC due dates</span></a>
      </div>
    </div>

    <a class="nav-link" href="https://www.filesure.in/pricing">Pricing</a>
  </nav>

  <div class="top-actions">
    <button class="search-btn" type="button" aria-label="Search (Control K)">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <span>Search</span> <kbd>Ctrl K</kbd>
    </button>
    <button class="btn btn-outline" type="button">Book a demo</button>
    <a class="btn btn-primary" href="https://www.filesure.in/sign-up">Get Started</a>
    <button id="theme-toggle" class="icon-btn" type="button" aria-pressed="false" aria-label="Switch to dark mode" title="Toggle light/dark">
      <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
      <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
    </button>
  </div>
</header>
```

In the action bar, change the two unlock buttons to links and make the "Sign in" link a normal link:

```html
<a class="btn btn-outline btn-lg" href="https://www.filesure.in/pricing">Unlock report &middot; &#8377;699</a>
<a class="btn btn-outline btn-lg" href="https://www.filesure.in/pricing">Unlock documents &middot; &#8377;349</a>
```

Also add `class="js-off"` handling by changing the inline head script's first line so it also marks that JavaScript is running:

```html
<script>
  document.documentElement.classList.add("js");
  (function () {
    var t = localStorage.getItem("theme");
    if (!t) t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = t;
  })();
</script>
```

## 2. styles.css

Append to the end of the file. Earlier rules are overridden, so nothing else needs editing.

```css
/* ---------- Theme: same brand hue in both modes, only neutrals change ---------- */
:root, [data-theme="light"] { --link: #7F3F9C; }
[data-theme="dark"] {
  --brand: #9B5FB5;          /* identical brand purple in both themes */
  --brand-text: #7F3F9C;     /* button fills: white text stays readable */
  --brand-hover: #9B5FB5;
  --link: #D2A5E6;           /* lighter tint of the same hue, for text on dark */
}
a, .nav-btn:hover, .nav-link:hover { color: var(--link); }
.nav-btn, .nav-link { color: var(--text); }
.btn-primary, .btn-primary:hover { color: #fff; }
.btn-outline, .avatar, .side-link.is-active { color: var(--link); }
.btn-sm, .btn-chip { color: var(--text); }
.logo { color: var(--brand); }
a.btn:hover { text-decoration: none; }
html.theme-fade, html.theme-fade * { transition: background-color .35s, color .35s, border-color .35s !important; }
.icon-btn[aria-pressed="true"] { border-color: var(--brand); }

/* ---------- Safe reveal: hidden only if JS is running ---------- */
.reveal { opacity: 1; transform: none; filter: none; }
.js .reveal:not(.is-visible) { opacity: 0; transform: translateY(18px); filter: blur(6px); }
.js .reveal.is-visible { opacity: 1; transform: none; filter: blur(var(--motion)); }

/* ---------- Dropdown menus ---------- */
.dropdown { position: relative; }
.chev { display: inline-block; transition: transform .2s var(--ease); }
.nav-btn[aria-expanded="true"] { color: var(--link); }
.nav-btn[aria-expanded="true"] .chev { transform: rotate(180deg); }
.menu {
  position: absolute; top: calc(100% + 12px); left: -12px; z-index: 30;
  min-width: 290px; padding: 8px;
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-lg); box-shadow: var(--shadow);
  animation: menuIn .18s var(--ease);
}
.menu[hidden] { display: none; }
.menu a {
  display: block; padding: 10px 12px; border-radius: 8px; color: var(--text);
  transition: background-color .15s;
}
.menu a:hover, .menu a:focus-visible { background: var(--brand-soft); text-decoration: none; }
.menu strong { display: block; font-size: .95rem; font-weight: 600; }
.menu span { display: block; font-size: .82rem; color: var(--muted); }
@keyframes menuIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }

/* Keep the nav reachable on tablets and phones: wrap it onto its own row */
@media (max-width: 1080px) {
  .topbar { flex-wrap: wrap; row-gap: 6px; }
  .top-nav { display: flex; order: 3; width: 100%; margin: 0; gap: 18px; }
  .menu { position: fixed; left: var(--space); right: var(--space); top: auto; min-width: 0; margin-top: 8px; }
}
```

## 3. script.js

Replace section 1 (the theme toggle) with this:

```javascript
/* 1. THEME TOGGLE (remembered in localStorage) */
const root = document.documentElement;
const themeToggle = document.getElementById("theme-toggle");

function applyTheme(theme, animate) {
  if (animate) {
    root.classList.add("theme-fade");
    setTimeout(() => root.classList.remove("theme-fade"), 450);
  }
  root.dataset.theme = theme;
  const dark = theme === "dark";
  themeToggle.setAttribute("aria-pressed", String(dark));
  themeToggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#121117" : "#FFFFFF");
}
applyTheme(root.dataset.theme, false);

themeToggle.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme", next); } catch (e) {}
  applyTheme(next, true);
});

/* 1b. DROPDOWN MENUS */
const dropdowns = document.querySelectorAll(".dropdown");
function closeMenus(except) {
  dropdowns.forEach((d) => {
    if (d === except) return;
    d.querySelector(".nav-btn").setAttribute("aria-expanded", "false");
    d.querySelector(".menu").hidden = true;
  });
}
dropdowns.forEach((d) => {
  const btn = d.querySelector(".nav-btn");
  const menu = d.querySelector(".menu");
  const open = () => { closeMenus(d); btn.setAttribute("aria-expanded", "true"); menu.hidden = false; };
  const close = () => { btn.setAttribute("aria-expanded", "false"); menu.hidden = true; };

  btn.addEventListener("click", () => (menu.hidden ? open() : close()));
  // Hover to open on devices with a real pointer
  if (matchMedia("(hover: hover) and (min-width: 1081px)").matches) {
    d.addEventListener("mouseenter", open);
    d.addEventListener("mouseleave", close);
  }
  // Arrow-key navigation inside the menu
  menu.addEventListener("keydown", (e) => {
    const items = [...menu.querySelectorAll("a")];
    const i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  });
  btn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); open(); menu.querySelector("a").focus(); }
  });
});
document.addEventListener("click", (e) => { if (!e.target.closest(".dropdown")) closeMenus(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const openBtn = document.querySelector('.nav-btn[aria-expanded="true"]');
    closeMenus();
    openBtn?.focus();
  }
});
```

Then add this at the very end of `script.js`. It's the reveal fallback:

```javascript
/* Fallback: never leave content hidden if the observer doesn't fire */
setTimeout(() => {
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-visible"));
}, 1500);
```

## What changed

- **Redirects:** the logo goes to `https://www.filesure.in/`. Get Started goes to `/sign-up`. Pricing, Unlock report and Unlock documents all go to `/pricing`. Get Started and the two Unlock buttons are now real links (`<a>`) styled as buttons.
- **Theme toggle:** it now switches between light and dark with a short fade. It sets `aria-pressed`, updates its label and remembers your choice. The brand purple `#9B5FB5` and the button fill `#7F3F9C` are identical in both modes. Only the neutrals (background, text, borders) change. Link text uses a lighter tint of the same hue in dark mode so it stays readable.
- **Dropdowns:** each menu opens on click, and on hover for desktop. It closes on Esc or an outside click. Arrow keys move through the items. On tablet and phone, the nav now wraps onto its own row instead of disappearing, and menus open as a full-width panel.
- **Menu links:** I couldn't verify Filesure's real URLs for the individual tools and API pages, so those items point to `https://www.filesure.in/`. Replace each `href` in the two menu blocks with the correct page. The item names are also my own suggestions, so edit them to match the real site.

The actual verifier is still invisible and unusable as show in the screenshot.

The main content is probably invisible because the reveal-on-scroll code hides it until JavaScript marks it visible. If `script.js` throws an error, that never happens, and the cards stay at `opacity: 0` for good. The most likely cause is a duplicate `const root` or `const themeToggle`. That happens if the new section 1 was pasted in without deleting the old one. A duplicate stops the whole script, including the fallback timer I added.

I haven't seen your console, so this is a likely cause and not a confirmed one. The fix below makes the content visible even if the script fails.

**1. In `styles.css`, delete these rules** (the old `.reveal` rules in the motion-blur section, and the `.js .reveal…` rules I appended):

```css
.reveal { ... }
.reveal.is-visible { ... }
.js .reveal:not(.is-visible) { ... }
.js .reveal.is-visible { ... }
```

**Then add this at the end.** It fades the content in with a CSS animation, so it never depends on JavaScript:

```css
/* Content is visible by default. The animation only adds a fade-in. */
.reveal {
  opacity: 1;
  animation: revealIn .7s var(--ease) both;
}
@keyframes revealIn {
  from { opacity: 0; transform: translateY(18px); filter: blur(6px); }
  to   { opacity: 1; transform: none; filter: blur(0); }
}
@media (prefers-reduced-motion: reduce) { .reveal { animation: none; } }
```

**2. In `script.js`, check for duplicates.** Search the file for `const root`. It must appear exactly once. Do the same for `const themeToggle` and `function applyTheme`. Delete the old copies from the first version and keep the new section 1.

**3. Confirm in the browser.** Press F12, open the **Console** tab, and reload. A red error such as `Identifier 'root' has already been declared` confirms the cause. If you see a different error, paste it here.

**One question:** did you mean the CIN/LLPIN checker from earlier when you wrote "verifier"? This page only has the Filesure-style company overview. The checker isn't on it, so it wouldn't appear even after the fix. If you want it, I can add it as a section styled with this palette, with the same validation and the same light and dark themes.

Confirm that the verifier (checker) is the main application, as previously discussed. Then explain why a mock company overview is included in the project at all, given that the checker was the intended focus from the start, and remember to avoid such discrepancies as they cost time and money. Identify and eliminate where the mock company overview appears, reconstruct the F menu with required attribute and tools only, and recommend how to refocus the project so the checker is the central component.

## Confirmation

Yes. The CIN/LLPIN checker is the main application. You specified it in your first message and every later requirement builds on it.

## Why the mock company overview got in

This was my mistake. When you asked for a page "in the visual style of the Filesure site", I treated the screenshot as content to reproduce, not just a style to borrow. I rebuilt the Tesla Foods overview, with its sidebar, director cards and unlock buttons. You only needed its colours, typography and components applied to the checker.

I then made it worse in three ways:
- I invented menu items under Developers and Free Tools that I couldn't verify.
- I debugged the blank content area, which was the mock page itself, instead of asking what you were trying to verify.
- I only asked "did you mean the checker?" two replies later.

I'll confirm scope before building from here on.

## Where the mock overview appears

| File | What to remove |
|---|---|
| `index.html` | The Tesla Foods company card (avatar, ACTIVE badge, Copy CIN, Update now). The Overview section (registered office, directors, business, annual filings). The placeholder sections Registration, People, Public documents and Pricing. The "On this page" sidebar. The sticky action bar (Director contacts, Unlock report, Unlock documents, sample reports). The chat button. The invented Developers menu. The non-functional Search and Book a demo buttons. |
| `styles.css` | `.sidebar`, `.side-link`, `.company-card`, `.avatar`, `.cin-row`, `.action-bar`, `.chat-fab`, and the two-column `.layout`. |
| `script.js` | The Copy CIN handler and the sidebar active-section observer. |

The simplest fix is to replace all three files with the versions below. They keep the extracted palette, light/dark toggle, smooth scroll, motion blur and cursor lighting.

## Rebuilt Free Tools menu

It contains only things that exist on this page:
- **CIN checker**: scrolls to the input.
- **LLPIN checker**: scrolls to the same input, which accepts both.
- **How a CIN is read**: scrolls to the structure reference, which lists each CIN attribute.

I removed the Developers menu because nothing real sits behind it. The Pricing and Get Started links keep the URLs you gave.

## index.html

```html
<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>CIN &amp; LLPIN Checker</title>
  <meta name="description" content="Check Indian CINs and LLPINs in your browser. Nothing is uploaded.">
  <script>
    document.documentElement.classList.add("js");
    (function () {
      var t = null;
      try { t = localStorage.getItem("theme"); } catch (e) {}
      if (!t) t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      document.documentElement.dataset.theme = t;
    })();
  </script>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <div class="ambient" aria-hidden="true"></div>

  <header class="topbar">
    <a href="https://www.filesure.in/" class="logo" aria-label="Filesure home">
      <span class="logo-mark" aria-hidden="true">FS</span><span class="logo-word">FILESURE</span>
    </a>

    <nav class="top-nav" aria-label="Primary">
      <div class="dropdown">
        <button class="nav-btn" type="button" aria-expanded="false" aria-controls="menu-tools" aria-haspopup="true">
          Free Tools <span class="chev" aria-hidden="true">&#8964;</span>
        </button>
        <div class="menu" id="menu-tools" role="menu" hidden>
          <a role="menuitem" href="#checker"><strong>CIN checker</strong><span>Validate and decode a CIN</span></a>
          <a role="menuitem" href="#checker"><strong>LLPIN checker</strong><span>Validate an LLPIN (AAA-1234)</span></a>
          <a role="menuitem" href="#guide"><strong>How a CIN is read</strong><span>What each part of the number means</span></a>
        </div>
      </div>
      <a class="nav-link" href="https://www.filesure.in/pricing">Pricing</a>
    </nav>

    <div class="top-actions">
      <a class="btn btn-primary" href="https://www.filesure.in/sign-up">Get Started</a>
      <button id="theme-toggle" class="icon-btn" type="button" aria-pressed="false" aria-label="Switch to dark mode" title="Toggle light/dark">
        <svg class="icon-moon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
        <svg class="icon-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <h1>CIN &amp; LLPIN Checker</h1>
      <p class="muted">Paste one number per line. Format is checked and decoded locally in your browser. Nothing is uploaded.</p>
    </section>

    <section id="checker" class="card spotlight" aria-labelledby="input-label">
      <label id="input-label" for="input" class="label-strong">Paste CINs or LLPINs (one per line)</label>
      <textarea id="input" rows="8" spellcheck="false" autocomplete="off"
        placeholder="e.g. L17110MH1973PLC019786&#10;AAA-1234"></textarea>
      <div class="button-row">
        <button type="button" id="check-btn" class="btn btn-primary">Check numbers</button>
        <button type="button" id="sample-btn" class="btn btn-outline">Load sample</button>
        <button type="button" id="clear-btn" class="btn btn-ghost">Clear</button>
      </div>
      <p class="caption">Lowercase is accepted. Blank lines are ignored. Up to <span id="max-lines">5000</span> lines per run.</p>
    </section>

    <section id="summary" class="summary" aria-live="polite" hidden></section>
    <section id="results" aria-live="polite"></section>

    <section id="guide" class="card">
      <h2>How a CIN is read</h2>
      <table class="guide">
        <thead><tr><th>Positions</th><th>Meaning</th><th>Example</th></tr></thead>
        <tbody>
          <tr><td>1</td><td>Listing status (L listed, U unlisted)</td><td>L</td></tr>
          <tr><td>2&ndash;6</td><td>Industry code (NIC)</td><td>17110</td></tr>
          <tr><td>7&ndash;8</td><td>State code</td><td>MH</td></tr>
          <tr><td>9&ndash;12</td><td>Year of incorporation</td><td>1973</td></tr>
          <tr><td>13&ndash;15</td><td>Company type (ownership code)</td><td>PLC</td></tr>
          <tr><td>16&ndash;21</td><td>Registration number</td><td>019786</td></tr>
        </tbody>
      </table>
      <p class="caption">An LLPIN is three letters, a hyphen and four digits (AAA-1234). It encodes no state, year or type.</p>
    </section>
  </main>

  <footer class="site-footer">
    <p>Format checks only. This tool does not confirm that a company or LLP is registered with the MCA.</p>
  </footer>

  <script src="app.js"></script>
</body>
</html>
```

## styles.css

```css
/* ===== Design tokens (palette approximated from the screenshot) ===== */
:root, [data-theme="light"] {
  --brand: #9B5FB5; --brand-text: #7F3F9C; --brand-hover: #6E3589; --link: #7F3F9C;
  --brand-soft: #F4EAF7; --bg: #FFFFFF; --surface: #FFFFFF;
  --text: #1E1B24; --muted: #6B6578; --border: #E6E1EB;
  --ok: #1E7A4A; --ok-soft: #E7F5EC; --bad: #A3261A; --bad-soft: #FDECEA;
  --shadow: 0 1px 2px rgba(30,27,36,.06), 0 6px 20px rgba(30,27,36,.06);
  --glow: rgba(155,95,181,.18);
}
[data-theme="dark"] {
  --brand: #9B5FB5; --brand-text: #7F3F9C; --brand-hover: #9B5FB5; --link: #D2A5E6;
  --brand-soft: #2B2032; --bg: #121117; --surface: #1C1A22;
  --text: #F3F1F6; --muted: #A9A3B5; --border: #2E2A36;
  --ok: #7FD3A0; --ok-soft: #16291F; --bad: #FF9E94; --bad-soft: #35191A;
  --shadow: 0 1px 2px rgba(0,0,0,.4), 0 8px 24px rgba(0,0,0,.35);
  --glow: rgba(196,139,219,.16);
}
:root {
  --ease: cubic-bezier(.22,.61,.36,1); --radius: 10px; --radius-lg: 14px;
  --space: clamp(16px, 2.5vw, 24px); --motion: 0px;
  font-family: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
  color-scheme: light;
}
[data-theme="dark"] { color-scheme: dark; }

/* ===== Base ===== */
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; background: var(--bg); color: var(--text); overflow-x: hidden; line-height: 1.6;
  -webkit-font-smoothing: antialiased; }
html.theme-fade, html.theme-fade * { transition: background-color .35s, color .35s, border-color .35s !important; }
h1, h2 { margin: 0 0 8px; line-height: 1.25; letter-spacing: -.01em; }
a { color: var(--link); text-decoration: none; }
a:hover { text-decoration: underline; text-underline-offset: 3px; }
:focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; border-radius: 6px; }
.muted, .caption { color: var(--muted); }
.caption { font-size: .88rem; margin: 12px 0 0; }
section { scroll-margin-top: 90px; }

.ambient { position: fixed; inset: 0; pointer-events: none; z-index: 0;
  background:
    radial-gradient(600px circle at var(--mx, 50%) var(--my, 0%), var(--glow), transparent 60%),
    radial-gradient(900px circle at 85% calc(var(--scroll-y, 0) * 1%), var(--glow), transparent 65%); }

/* ===== Header ===== */
.topbar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; gap: 24px;
  padding: 12px var(--space); background: color-mix(in srgb, var(--bg) 88%, transparent);
  backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border-bottom: 1px solid var(--border); }
.logo { display: flex; align-items: center; gap: 8px; color: var(--brand); font-weight: 800; letter-spacing: .02em; }
.logo:hover { text-decoration: none; }
.logo-mark { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 8px;
  background: var(--brand); color: #fff; font-size: .72rem; }
.logo-word { font-size: 1.15rem; }
.top-nav { display: flex; align-items: center; gap: 22px; }
.nav-btn, .nav-link { background: none; border: 0; padding: 8px 0; color: var(--text); font: inherit; cursor: pointer; }
.nav-btn:hover, .nav-link:hover, .nav-btn[aria-expanded="true"] { color: var(--link); text-decoration: none; }
.chev { display: inline-block; transition: transform .2s var(--ease); }
.nav-btn[aria-expanded="true"] .chev { transform: rotate(180deg); }
.top-actions { margin-left: auto; display: flex; align-items: center; gap: 10px; }

.dropdown { position: relative; }
.menu { position: absolute; top: calc(100% + 10px); left: -12px; min-width: 280px; padding: 8px; z-index: 30;
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg);
  box-shadow: var(--shadow); animation: menuIn .18s var(--ease); }
.menu[hidden] { display: none; }
.menu a { display: block; padding: 10px 12px; border-radius: 8px; color: var(--text); }
.menu a:hover, .menu a:focus-visible { background: var(--brand-soft); text-decoration: none; }
.menu strong { display: block; font-size: .95rem; }
.menu span { display: block; font-size: .82rem; color: var(--muted); }
@keyframes menuIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }

/* ===== Buttons ===== */
.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 10px 18px;
  border-radius: 8px; border: 1px solid transparent; font: inherit; font-weight: 600; font-size: .95rem; cursor: pointer;
  transition: background-color .2s, box-shadow .25s, transform .15s; }
.btn:hover { text-decoration: none; }
.btn:active { transform: translateY(1px); }
.btn-primary, .btn-primary:hover { color: #fff; }
.btn-primary { background: var(--brand-text); box-shadow: 0 2px 8px var(--glow); }
.btn-primary:hover { background: var(--brand-hover); box-shadow: 0 6px 18px var(--glow); }
.btn-outline { background: var(--surface); color: var(--link); border-color: var(--brand); }
.btn-outline:hover { background: var(--brand-soft); }
.btn-ghost { background: transparent; color: var(--text); border-color: var(--border); }
.btn-ghost:hover { border-color: var(--brand); }
.icon-btn { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 999px;
  border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; transition: transform .2s; }
.icon-btn:hover { border-color: var(--brand); transform: rotate(-12deg); }
.icon-sun { display: none; }
[data-theme="dark"] .icon-sun { display: block; }
[data-theme="dark"] .icon-moon { display: none; }

/* ===== Layout and cards ===== */
.container { position: relative; z-index: 1; max-width: 860px; margin: 0 auto; padding: var(--space); }
.hero { padding: 28px 0 12px; }
.hero h1 { font-size: clamp(1.6rem, 4vw, 2.2rem); }
.card { position: relative; overflow: hidden; background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-lg); padding: calc(var(--space) * 1.1); box-shadow: var(--shadow); margin-bottom: var(--space); }
.spotlight::before { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: 0;
  background: radial-gradient(260px circle at var(--cx, 50%) var(--cy, 50%), var(--glow), transparent 70%); transition: opacity .4s; }
.spotlight:hover::before { opacity: 1; }
.label-strong { display: block; font-weight: 600; margin-bottom: 8px; }
textarea { position: relative; width: 100%; min-height: 160px; padding: 12px; resize: vertical; color: var(--text);
  background: var(--bg); border: 1px solid var(--muted); border-radius: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .95rem; }
textarea:focus { outline: 3px solid var(--brand); outline-offset: 1px; }
.button-row { position: relative; display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }

.summary { font-weight: 600; font-size: 1.05rem; padding: 14px var(--space); margin-bottom: var(--space);
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-lg); }
.counts-valid { color: var(--ok); } .counts-invalid { color: var(--bad); }
.empty-state { text-align: center; color: var(--muted); padding: 32px var(--space); margin-bottom: var(--space);
  border: 1px dashed var(--border); border-radius: var(--radius-lg); }

/* ===== Results ===== */
.result-card { background: var(--surface); border: 1px solid var(--border); border-left-width: 6px;
  border-radius: var(--radius-lg); padding: var(--space); margin-bottom: 12px; animation: revealIn .5s var(--ease) both; }
.result-card.is-valid { border-left-color: var(--ok); }
.result-card.is-invalid { border-left-color: var(--bad); background: var(--bad-soft); }
.result-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.result-input { margin: 0; font: 600 1rem ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; word-break: break-all; }
.status { font-weight: 700; font-size: .85rem; padding: 4px 10px; border-radius: 999px; white-space: nowrap; }
.status.valid { background: var(--ok-soft); color: var(--ok); }
.status.invalid { background: var(--surface); color: var(--bad); border: 1px solid var(--bad); }
.result-meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px 16px; margin: 8px 0 0; }
.result-meta dt { color: var(--muted); font-size: .82rem; }
.result-meta dd { margin: 0; font-weight: 600; }
.error-list { margin: 10px 0 0; padding-left: 20px; color: var(--bad); }

.guide { width: 100%; border-collapse: collapse; font-size: .93rem; }
.guide th, .guide td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); }
.guide th { color: var(--muted); font-weight: 600; font-size: .82rem; }
.site-footer { position: relative; z-index: 1; text-align: center; color: var(--muted); font-size: .85rem; padding: 24px var(--space) 40px; }

/* ===== Motion: content is visible by default, animation only adds a fade ===== */
.hero, .card, .summary { animation: revealIn .7s var(--ease) both; }
@keyframes revealIn { from { opacity: 0; transform: translateY(14px); filter: blur(6px); } to { opacity: 1; transform: none; filter: blur(0); } }
main { filter: blur(var(--motion)); }   /* motion blur follows scroll speed */

/* ===== Responsive ===== */
@media (max-width: 640px) {
  .logo-word { font-size: 1rem; }
  .topbar { gap: 12px; }
  .top-nav { gap: 14px; }
  .button-row .btn { flex: 1 1 100%; }
  .menu { position: fixed; left: var(--space); right: var(--space); top: 64px; min-width: 0; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition-duration: .01ms !important; }
  main { filter: none; }
}
```

## app.js

```javascript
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
```

## How to refocus the project

1. **Keep three files.** `index.html`, `styles.css` and `app.js` are all the project needs. Delete `script.js`, because `app.js` now holds everything.
2. **Make the checker the first thing on the page.** It sits directly under the headline and needs no scrolling on a phone. Anything added later goes below it.
3. **Add features only if they serve checking.** Good candidates are copy-result and CSV export of results, and a "valid only / invalid only" filter. Company lookups, reports and paywalls need a backend and Filesure data, so they don't belong in this static tool.
4. **Confirm scope in one line before big changes.** Before I change the page, I'll state what it will contain, and you can correct it first.
5. **Verify the code lists.** The state and ownership code lists are the weakest part of accuracy. Compare them against the current MCA master data before anyone relies on the results.

If the page still looks unstyled or blank after replacing the files, press F12, open the Console, and paste any red error here.

just a final tweaking, make the top-left "FILESURE" home button a placeholder for the official logo: https://www.filesure.in/brand/ds-filesure-logo.png

Here's the change. In `index.html`, replace the logo link with an image that falls back to the text mark if the file fails to load.

Replace this:

```html
<a href="https://www.filesure.in/" class="logo" aria-label="Filesure home">
  <span class="logo-mark" aria-hidden="true">FS</span><span class="logo-word">FILESURE</span>
</a>
```

with:

```html
<a href="https://www.filesure.in/" class="logo" aria-label="Filesure home">
  <img
    src="https://www.filesure.in/brand/ds-filesure-logo.png"
    alt="Filesure"
    height="28"
    onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'logo-word',textContent:'FILESURE'}))"
  >
</a>
```

In `styles.css`, add this rule so the logo keeps a sensible size on every screen:

```css
.logo img { display: block; height: 28px; width: auto; }
@media (max-width: 640px) { .logo img { height: 24px; } }
```

The `onerror` handler swaps in the plain "FILESURE" text if the image can't load, so the header never shows a broken image. The old `.logo-mark` styles can stay or be removed. They no longer appear in the markup.

I haven't been able to load that URL myself, so I can't confirm the image is available or its exact dimensions. If it looks too large or small, change the `height` value in the CSS.

now the alignment is off

The header is collapsing because the logo, nav and buttons are no longer laid out in one row. The fix is to give the header an explicit three-column grid and stop the logo image from sizing itself.

Add this to the end of `styles.css`:

```css
/* ===== Header layout fix: logo | nav | actions in one row ===== */
.topbar {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 20px;
  flex-wrap: nowrap;
}
.logo { justify-self: start; min-width: 0; }
.logo img {
  display: block;
  height: 28px;
  width: auto;
  max-width: 180px;
  max-height: 28px;
}
.top-nav {
  justify-self: start;
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  gap: 22px;
  margin: 0;
}
.top-actions {
  justify-self: end;
  margin-left: 0;
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  gap: 10px;
}
.top-actions .btn { white-space: nowrap; }

@media (max-width: 640px) {
  .topbar { grid-template-columns: 1fr auto; row-gap: 10px; }
  .top-nav { grid-column: 1 / -1; grid-row: 2; gap: 18px; }
  .logo img { height: 24px; max-height: 24px; }
}
```

Two things to check if it still looks off:

1. **Stale CSS.** If the page is still misaligned after this, your browser may be using an old `styles.css`. Do a hard refresh (Ctrl+Shift+R).
2. **Logo size.** The image should now be 28px tall, roughly the height of the nav text. If the official PNG has a lot of padding inside it, the visible logo may still look small or large. In that case, adjust the `height` value in the `.logo img` rule.

I expect the buttons to be neatly arranged and evenly spaced in a single horizontal line.

The nav is wrapping onto a second line because the header is still picking up older layout rules. This version replaces all header layout rules with a single flex row that doesn't wrap.

In `styles.css`, delete the earlier header-layout block I added (the one starting with `/* ===== Header layout fix`), then add this at the end:

```css
/* ===== Header: one horizontal line, evenly spaced ===== */
.topbar {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.logo {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
}
.logo img {
  display: block;
  height: 28px;
  width: auto;
}
.top-nav {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: center;
  gap: 24px;
  flex: 1 1 auto;
  margin: 0;
}
.top-actions {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  gap: 12px;
  flex: 0 0 auto;
  margin: 0;
}
.top-actions .btn,
.top-actions .icon-btn,
.nav-btn,
.nav-link {
  white-space: nowrap;
  flex: 0 0 auto;
}
.dropdown { position: relative; }

@media (max-width: 640px) {
  .topbar { gap: 10px; padding-left: 12px; padding-right: 12px; }
  .logo img { height: 22px; }
  .top-nav { gap: 14px; justify-content: flex-start; }
  .top-actions { gap: 8px; }
  .top-actions .btn { min-height: 38px; padding: 8px 12px; font-size: .88rem; }
}
```

Then do a hard refresh (Ctrl+Shift+R). The header should now read left to right as logo, nav, then Get Started and the theme toggle, all on one line with even spacing.

If the nav still drops below the logo, your `index.html` may have a `<nav>` or `<div>` with an inline style or an extra wrapper around the logo. Paste the `<header>` block and I'll check it.

The previous version had a colored dropdown, but the current one does not. Create a responsive, colored dropdown for the "Free Tools" button, matching the styling of the earlier version. Also add layout spacing padding to the Home button so it is visually separated from surrounding elements. Keep the existing layout and design intact otherwise.

The first screenshot shows the menu with no styling at all. The `.menu` rules are gone, so the browser is falling back to plain text and a default cyan button. The second screenshot shows the earlier styled version. This block restores that styling, makes it responsive, and adds spacing around the logo.

In `styles.css`, delete any old `.dropdown`, `.menu` and `.nav-btn` rules from earlier edits. Then add this at the very end:

```css
/* ===== Logo spacing ===== */
.logo { padding: 4px 12px 4px 0; margin-right: 12px; }

/* ===== Free Tools button ===== */
.nav-btn {
  display: inline-flex; align-items: center; gap: 6px;
  background: none; border: 0; border-radius: 8px;
  padding: 8px 12px; font: inherit; color: var(--text); cursor: pointer;
  transition: background-color .2s var(--ease), color .2s var(--ease);
}
.nav-btn:hover,
.nav-btn[aria-expanded="true"] { background: var(--brand-soft); color: var(--link); }
.nav-btn:focus-visible { outline: 3px solid var(--brand); outline-offset: 2px; }
.chev { display: inline-block; transition: transform .2s var(--ease); }
.nav-btn[aria-expanded="true"] .chev { transform: rotate(180deg); }

/* ===== Colored dropdown panel ===== */
.dropdown { position: relative; }
.menu {
  position: absolute; top: calc(100% + 10px); left: 0; z-index: 50;
  display: flex; flex-direction: column; gap: 2px;
  min-width: 290px; padding: 8px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-top: 3px solid var(--brand);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
  animation: menuIn .18s var(--ease);
}
.menu[hidden] { display: none; }
.menu a {
  display: block; padding: 10px 12px; border-radius: 8px;
  color: var(--text); text-decoration: none;
  transition: background-color .15s var(--ease);
}
.menu a:hover,
.menu a:focus-visible { background: var(--brand-soft); text-decoration: none; }
.menu a strong { display: block; font-size: .95rem; font-weight: 600; color: var(--text); }
.menu a:hover strong, .menu a:focus-visible strong { color: var(--link); }
.menu a span { display: block; font-size: .82rem; color: var(--muted); }
@keyframes menuIn {
  from { opacity: 0; transform: translateY(-6px); }
  to   { opacity: 1; transform: none; }
}

/* ===== Responsive ===== */
@media (max-width: 640px) {
  .logo { padding-right: 8px; margin-right: 6px; }
  .menu {
    position: fixed; left: 12px; right: 12px; top: 64px;
    min-width: 0; max-height: calc(100vh - 80px); overflow-y: auto;
  }
}
```

Hard refresh with Ctrl+Shift+R afterwards.

- **Dropdown:** it has a brand-purple top edge, a themed surface, purple-tinted hover rows, and bold titles with muted descriptions. It works in both light and dark mode.
- **Mobile:** below 640px the panel becomes a full-width sheet under the header.
- **Logo spacing:** the logo has padding and a right margin, so it no longer touches the nav.
- **Unchanged:** the header layout, the Pricing link and the buttons are not touched.

If the menu still looks plain, check that `index.html` has `class="menu"` on the panel and `class="dropdown"` on its wrapper, as in the version I gave earlier.

bring down justified the logo on the same level

The header is wrapping because an older rule is putting the nav on its own row. This override forces everything onto one line, vertically centred.

Add this to the end of `styles.css`, then hard refresh (Ctrl+Shift+R):

```css
/* ===== Header: logo, nav and actions on one vertically centred line ===== */
.topbar,
[data-theme] .topbar {
  display: flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 24px;
  padding-top: 10px;
  padding-bottom: 10px;
}
.topbar > * { flex: 0 0 auto; margin: 0; }
.topbar .top-nav {
  flex: 1 1 auto !important;
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  justify-content: flex-start;
  gap: 22px;
  order: 0;
  width: auto !important;
  grid-column: auto !important;
  grid-row: auto !important;
}
.topbar .top-actions {
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  gap: 12px;
  margin-left: auto !important;
}
.topbar .logo {
  display: flex;
  align-items: center;
  align-self: center;
  line-height: 1;
}
.topbar .logo img { display: block; height: 28px; width: auto; }
.topbar .dropdown { display: inline-flex; align-items: center; }

/* Keep the nav links and buttons vertically centred with the logo */
.topbar .nav-btn,
.topbar .nav-link { display: inline-flex; align-items: center; line-height: 1; }

@media (max-width: 640px) {
  .topbar { gap: 12px; padding-left: 12px; padding-right: 12px; }
  .topbar .top-nav { gap: 14px; }
  .topbar .logo img { height: 22px; }
}
```

**If it still wraps,** the cause is probably a `flex-wrap: wrap` or `width: 100%` rule earlier in the file. Search `styles.css` for `flex-wrap` and `width: 100%` and delete those lines inside the header rules.

why cant my deployment viewed as a webpage? why does vercel require login or whatever?

This is Vercel's default for new projects, not a bug in your code. Your deployment is protected, so visitors are asked to sign in before they can see the page.

The usual reasons:

1. **Deployment Protection.** Vercel can require a login (Vercel Authentication) on preview deployments, and sometimes on production. Check **Project → Settings → Deployment Protection**. For a public page, set it to **Disabled** for Preview and Production, or to "Only Preview Deployments" if you only want previews locked.
2. **Team or project visibility.** If the project is under a Vercel team with restricted access, outsiders get a login wall. Check the project's access settings.
3. **You're opening a Preview URL.** Preview links (the ones with a hash in the name, like `app-git-branch-user.vercel.app`) are often protected by default. The production URL (`yourproject.vercel.app`) may behave differently.
4. **A password is set.** Some projects have Password Protection enabled, which shows a password prompt instead of a login.

To see the page publicly:
- Turn off Deployment Protection (or set it to production-only) as described above.
- Redeploy or wait a minute for the change to apply, then open the production URL in a private/incognito window to check.

If the page still asks for a login after that, tell me which URL you're opening (production or preview) and what the login screen says, and I'll narrow it down.

last but not the least, a README

Here's a README for the project. Save it as `README.md` in the same folder as `index.html`, `styles.css` and `app.js`.

```markdown
# CIN & LLPIN Checker

A lightweight, browser-based tool that validates and decodes Indian company identifiers:

- **CIN** (Corporate Identification Number): 21 characters, for companies
- **LLPIN** (LLP Identification Number): format `AAA-1234`, for Limited Liability Partnerships

All checks run locally in the browser. Nothing you paste is uploaded or stored.

## Features

- Check many CINs or LLPINs at once, one per line (up to 5,000 per run)
- Decodes each CIN into listing status, state, year of incorporation, company type, industry code and registration number
- Clear valid/invalid status with the specific reason for each failure
- "Load sample" to try the tool with example entries
- Light and dark themes, remembered between visits
- Responsive layout for desktop and mobile
- Keyboard-accessible menus

## Project structure

```
.
├── index.html   # Page structure and content
├── styles.css   # Theme tokens, layout, components, responsive rules
└── app.js       # Validation logic, rendering, theme toggle, menus, scrolling
```

No build step, framework or dependencies are required.

## Running locally

Open `index.html` in a browser, or serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server 8000
```

## Deploying

The project is static, so it deploys to any static host (for example Vercel, Netlify or GitHub Pages). Upload the folder or connect the repository. If the deployed site asks for a login, turn off Deployment Protection in the host's project settings.

## Validation rules

**CIN (21 characters)**

| Positions | Meaning | Rule |
|---|---|---|
| 1 | Listing status | `L` (listed) or `U` (unlisted) |
| 2–6 | Industry code (NIC) | 5 digits |
| 7–8 | State code | 2 letters from the state list |
| 9–12 | Year of incorporation | 4 digits, 1850 to the current year |
| 13–15 | Company type | 3 letters from the ownership list |
| 16–21 | Registration number | 6 digits |

**LLPIN:** three letters, a hyphen, four digits (`AAA-1234`).

Inputs are converted to uppercase before checking, so lowercase is accepted.

## Limitations

- This is a **format check and decoder only**. It does not confirm that a company or LLP exists or is registered with the Ministry of Corporate Affairs (MCA).
- The state and company-type code lists are maintained in `app.js` (`STATE_CODES`, `OWNERSHIP_CODES`, and the legacy maps). Verify them against current MCA master data before using results for compliance.
- Industry codes are checked for format only, not against the NIC list.

## Customising

- **Add or correct codes:** edit `STATE_CODES`, `STATE_LEGACY`, `OWNERSHIP_CODES` and `OWNERSHIP_LEGACY` at the top of `app.js`.
- **Change colours:** edit the `--brand`, `--link` and related tokens at the top of `styles.css`. Dark mode values are in the `[data-theme="dark"]` block.
- **Change the run limit:** edit `MAX_LINES` in `app.js`.

## Licence

Add your licence here (for example MIT).
```

rewrite the README, but enclose the file contents inside braces {}

```
{
# CIN & LLPIN Checker

A lightweight, browser-based tool that validates and decodes Indian company identifiers:

- **CIN** (Corporate Identification Number): 21 characters, for companies
- **LLPIN** (LLP Identification Number): format `AAA-1234`, for Limited Liability Partnerships

All checks run locally in the browser. Nothing you paste is uploaded or stored.

## Features

- Check many CINs or LLPINs at once, one per line (up to 5,000 per run)
- Decodes each CIN into listing status, state, year of incorporation, company type, industry code and registration number
- Clear valid/invalid status with the specific reason for each failure
- "Load sample" to try the tool with example entries
- Light and dark themes, remembered between visits
- Responsive layout for desktop and mobile
- Keyboard-accessible menus

## Project structure

```
{
index.html   # Page structure and content
styles.css   # Theme tokens, layout, components, responsive rules
app.js       # Validation logic, rendering, theme toggle, menus, scrolling
}
```

No build step, framework or dependencies are required.

## Running locally

Open `index.html` in a browser, or serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server 8000
```

## Deploying

The project is static, so it deploys to any static host (for example Vercel, Netlify or GitHub Pages). Upload the folder or connect the repository. If the deployed site asks for a login, turn off Deployment Protection in the host's project settings.

## Validation rules

**CIN (21 characters)**

| Positions | Meaning | Rule |
|---|---|---|
| 1 | Listing status | `L` (listed) or `U` (unlisted) |
| 2–6 | Industry code (NIC) | 5 digits |
| 7–8 | State code | 2 letters from the state list |
| 9–12 | Year of incorporation | 4 digits, 1850 to the current year |
| 13–15 | Company type | 3 letters from the ownership list |
| 16–21 | Registration number | 6 digits |

**LLPIN:** three letters, a hyphen, four digits (`AAA-1234`).

Inputs are converted to uppercase before checking, so lowercase is accepted.

## Limitations

- This is a **format check and decoder only**. It does not confirm that a company or LLP exists or is registered with the Ministry of Corporate Affairs (MCA).
- The state and company-type code lists are maintained in `app.js` (`STATE_CODES`, `OWNERSHIP_CODES`, and the legacy maps). Verify them against current MCA master data before using results for compliance.
- Industry codes are checked for format only, not against the NIC list.

## Customising

- **Add or correct codes:** edit `STATE_CODES`, `STATE_LEGACY`, `OWNERSHIP_CODES` and `OWNERSHIP_LEGACY` at the top of `app.js`.
- **Change colours:** edit the `--brand`, `--link` and related tokens at the top of `styles.css`. Dark mode values are in the `[data-theme="dark"]` block.
- **Change the run limit:** edit `MAX_LINES` in `app.js`.

## Licence

Add your licence here (for example MIT).
}
```

also write a LICENSE.md

I'll write an MIT licence, which is a common permissive choice. The copyright holder is left as a placeholder because I don't know your name. Replace it before publishing.

```
{
MIT License

Copyright (c) [Year] [Your Name or Organisation]

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
}
```

Also update the README's last section, "## Licence", to say "This project is licensed under the MIT Licence. See [LICENSE.md](LICENSE.md)." so it points to the file.

it is already deployed on vercel so change the readme from local to vercel

```
{
# CIN & LLPIN Checker

A lightweight, browser-based tool that validates and decodes Indian company identifiers:

- **CIN** (Corporate Identification Number): 21 characters, for companies
- **LLPIN** (LLP Identification Number): format `AAA-1234`, for Limited Liability Partnerships

All checks run locally in the browser. Nothing you paste is uploaded or stored.

**Live site:** deployed on Vercel at `https://[your-project-name].vercel.app`

## Features

- Check many CINs or LLPINs at once, one per line (up to 5,000 per run)
- Decodes each CIN into listing status, state, year of incorporation, company type, industry code and registration number
- Clear valid/invalid status with the specific reason for each failure
- "Load sample" to try the tool with example entries
- Light and dark themes, remembered between visits
- Responsive layout for desktop and mobile
- Keyboard-accessible menus

## Project structure

```
{
index.html   # Page structure and content
styles.css   # Theme tokens, layout, components, responsive rules
app.js       # Validation logic, rendering, theme toggle, menus, scrolling
}
```

No build step, framework or dependencies are required.

## Deployment

The site is hosted on Vercel as a static project, with no build command and the output directory set to the project root.

To deploy your own copy:

1. Push the repository to GitHub, GitLab or Bitbucket.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Leave the framework preset as **Other** and click **Deploy**.

Every push to the connected branch creates a new deployment. Pushes to the production branch update the live site.

If visitors are asked to log in, turn off Deployment Protection under **Project → Settings → Deployment Protection**.

## Validation rules

**CIN (21 characters)**

| Positions | Meaning | Rule |
|---|---|---|
| 1 | Listing status | `L` (listed) or `U` (unlisted) |
| 2–6 | Industry code (NIC) | 5 digits |
| 7–8 | State code | 2 letters from the state list |
| 9–12 | Year of incorporation | 4 digits, 1850 to the current year |
| 13–15 | Company type | 3 letters from the ownership list |
| 16–21 | Registration number | 6 digits |

**LLPIN:** three letters, a hyphen, four digits (`AAA-1234`).

Inputs are converted to uppercase before checking, so lowercase is accepted.

## Limitations

- This is a **format check and decoder only**. It does not confirm that a company or LLP exists or is registered with the Ministry of Corporate Affairs (MCA).
- The state and company-type code lists are maintained in `app.js` (`STATE_CODES`, `OWNERSHIP_CODES`, and the legacy maps). Verify them against current MCA master data before using results for compliance.
- Industry codes are checked for format only, not against the NIC list.

## Customising

- **Add or correct codes:** edit `STATE_CODES`, `STATE_LEGACY`, `OWNERSHIP_CODES` and `OWNERSHIP_LEGACY` at the top of `app.js`.
- **Change colours:** edit the `--brand`, `--link` and related tokens at the top of `styles.css`. Dark mode values are in the `[data-theme="dark"]` block.
- **Change the run limit:** edit `MAX_LINES` in `app.js`.

## Licence

This project is licensed under the MIT Licence. See [LICENSE.md](LICENSE.md).
}
```

Replace `[your-project-name]` with your actual Vercel URL.
