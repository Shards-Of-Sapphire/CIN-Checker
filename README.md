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
 "## Licence", to say "This project is licensed under the MIT Licence. See LICENSE.md [blocked]." 
 ```
