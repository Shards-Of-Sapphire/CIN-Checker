{
# CIN & LLPIN Checker

A lightweight, browser-based tool that validates and decodes Indian company identifiers:

- **CIN** (Corporate Identification Number): 21 characters, for companies
- **LLPIN** (LLP Identification Number): format `AAA-1234`, for Limited Liability Partnerships

All checks run locally in the browser. Nothing you paste is uploaded or stored.

**Live site:** deployed on Vercel at `[https://[your-project-name].vercel.app](https://cin-checker-agnlw1fx2-shards-of-sapphires-projects.vercel.app)`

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
