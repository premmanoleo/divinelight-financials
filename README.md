# DivineLight Financials website

A preview website: plain HTML, CSS and JavaScript, with no packages to install.

## Details still needed

Everything on a **yellow background** is sample information. To replace one:

1. Open `data/details.json` and find the name from the table below.
2. Change its `value`, then change `"confirmed": false` to `"confirmed": true`.
3. Run `node build.js`. The yellow disappears for that detail on every page.

<!-- todo:start -->
| Detail needed | Name in the file |
|---|---|
| Registered firm name | `legalName` |
| Type of firm (proprietorship, LLP, company) | `firmType` |
| Phone number | `phone` |
| Office email (also switches on the contact form) | `email` |
| Office address | `address` |
| Office hours | `hours` |
| Registration type (AMFI distributor, SEBI adviser, other) | `regType` |
| Registration number | `regNo` |
| Certificates held | `certificate` |
| Vision statement | `vision` |
| Mission statement | `mission` |
| Blog author name | `author` |
| Blog publishing dates | `blogDate` |
| Portfolio login link from your portfolio software provider | `loginUrl` |
| Privacy policy, checked by you or your legal adviser | `privacyReview` |
| Company numbers on the home page | `stats` |
| Services offered and their wording | `services` |
| Team names, roles and photos | `team` |
| Client reviews (use real ones, with permission) | `testimonials` |
| Social media links (label and web address) | `social` |
| Market figures strip (needs a data provider) | `ticker` |
| Fund names and returns (needs a data provider) | `funds` |
| Commission rates received from fund companies | `commission` |
| Healthy / keep-an-eye limits on the Finance Health page | `guide` |
<!-- todo:end -->

Before the final launch, also remove the `noindex` line in `build.js` and the `Disallow` in `robots.txt` (written by `build.js`), so search engines can list the site.

## Finance Health page and the Excel tracker

`js/health.js` follows the tracker workbook's formulas; the cell names are in its comments. `tests/excel-expected.json` holds made-up inputs with the answers Excel gave for them, and the tests compare the page with those answers.

- **Total fixed income:** in the workbook, cell F11 on the Assets sheet is a typed-in 0, so it never adds up. The page adds the column up, as the other three totals do.
- **Health checks:** the workbook has no healthy or unhealthy rating. The six checks and their limits (`guide` in the details file) are additions.
- **Goals:** the workbook has no formulas for goals, so the page only lists them.

The workbook itself is not in this repository. To recalculate the expected answers from a copy (needs Excel on Windows):

```
node tools/make-scenarios.js scenarios.json
powershell -File tools/excel-expected.ps1 -Workbook "path\to\tracker.xlsx" -Scenarios scenarios.json -Out tests/excel-expected.json
```

## Calculators

Income-tax rates are for FY 2026-27 and need checking after each Union Budget (`js/finance.js`).

## Commands

```
node build.js          # build the pages
node --test            # run the tests
```

Photos are from Unsplash; see `credits.html`.
