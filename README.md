# FinPulse – Privacy-First Auto Expense Categorizer

Browser-based expense tracker for Indian students and young earners who pay mostly through UPI.
It imports bank CSV statements, parses pasted bank SMS alerts, blocks duplicate transactions by UTR,
auto-categorizes spending, keeps self-transfers out of expenses, and shows budget insights.

**Live demo:** [[https://sahananangadi-droid.github.io/finpulse/](https://sahananangadi-droid.github.io/finpulse/)]

**Team (REVA University, B.Tech CSE):** Sahana Bagi (R25EF231), Sahana K (R25EF232), Sahana N Angadi (R25EF233), Sai Sumanth A (R25EF234), Sai Vittal Hospet (R25EF235)

## Features
- Console login gate (simulated mobile OTP / Google / one-click demo user)
- Overview Radar: safe-to-spend, daily burn rate, net saved, overspending alerts
- Budgets & Charts: category health bars, Daily Burn bar chart, Category Mix doughnut, editable limits
- Import Studio: drag-and-drop CSV, SMS regex tester (HDFC / SBI / ICICI / Axis presets)
- UTR de-duplication (12-digit reference stored in a Set)
- 3-tier categorization: learned user rules → merchant keyword dictionary → fallback / self-transfer / P2P
- Receipts ledger with search, filters and one-click rule learning

## Run locally
No build step. Open `index.html` in a browser (internet needed once for Tailwind, Chart.js and fonts CDN).
Optional: `python -m http.server 8000` then open http://localhost:8000

## Project structure
```
finpulse/
├── index.html          page layout + login + modal
├── css/style.css       custom dark theme
├── js/data.js          categories, keyword dictionary, demo data, SMS presets
├── js/engine.js        SMS regex parser, CSV parser, dedup, categorizer, budget maths
├── js/app.js           UI, navigation, charts, localStorage
├── sample/sample_statement.csv   test file with a deliberate duplicate UTR
└── README.md
```

## Tech
HTML5, Tailwind CSS (CDN), Vanilla JavaScript ES6+, Chart.js 4.4.3, Regex, browser localStorage.

## Privacy note
All parsing and storage happen in your browser. Nothing is uploaded. localStorage is not encrypted,
so use a trusted device. Login is simulated for the prototype.
