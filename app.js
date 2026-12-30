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
