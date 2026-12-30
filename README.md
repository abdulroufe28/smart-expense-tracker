# Paisa — Personal Expense Tracker

**Know where your money stands — without giving your money data to anyone.**

Paisa is a lightweight, privacy-first expense tracker for recording income and expenses, reviewing spending by category, and keeping a monthly budget. It runs entirely in your browser: no account, no backend, no sign-up. Your records stay on your device.

**[▶ Open the live app](https://paisa-expense-tracker-ashy.vercel.app/)**

![Paisa dashboard showing balance, income, expenses, spending by category, a six-month income vs. expenses chart, and monthly budgets](docs/paisa-demo.gif)

## Why Paisa?

- **Private by design** — transactions and budgets live in your browser's local storage. They are never uploaded or synchronised.
- **Built for INR and USD** — each transaction keeps its own currency, with Indian number formatting (₹1,91,150) and a one-tap dashboard switch. Paisa does not convert between currencies, so your totals are never distorted by an exchange rate.
- **No build step** — plain HTML, CSS and JavaScript. Clone it, open it, ship it.

## Screenshots

**Desktop — light mode**

![Paisa overview in light mode on desktop](docs/01-desktop-light-overview.png)

**Desktop — dark mode**

![Paisa overview in dark mode on desktop](docs/03-desktop-dark-overview.png)

**Mobile — dark mode**

<img src="docs/04-mobile-dark.png" alt="Paisa on mobile in dark mode" width="320">

## Features

- Record income and expenses with a description, category, date, amount, and currency.
- Record transactions in USD or INR. Each transaction keeps its own currency; the app does not convert between currencies.
- Switch the dashboard between USD and INR and toggle between **All time** and **This month** views. The balance is calculated as income minus expenses in the selected currency.
- Review category spending and the last six months of income and expenses for the selected currency.
- Set a monthly spending limit and see progress and near-limit or over-budget notices.
- Search, filter (by type, currency, category, and date range), sort, edit, and delete transactions with one-click **Undo**.
- Export transaction records as CSV or download/import an exact JSON transaction backup.
- Switch between light and dark themes.
- Use the responsive interface on desktop and mobile.

## Getting started

1. Clone or download this repository.
2. From the project directory, start a local static server:

   ```sh
   python -m http.server 8000
   ```

3. Open [http://localhost:8000](http://localhost:8000) in your browser.

No dependencies or build step are required.

## Data and privacy

Transactions and monthly budgets are saved in the current browser's local storage. They are not uploaded or synchronized, so they are available only in that browser and on that device. Use the export buttons to keep a copy of transaction records. Older transactions without a currency field are treated as USD.

New users see INR by default; a saved currency preference is retained. The app uses Vercel Web Analytics for aggregated website traffic estimates. Analytics do not receive transaction or budget data. See [Privacy & Terms](privacy.html) for storage, access, analytics, and email details. Traffic statistics are available to the project owner in the private Vercel dashboard.

## Contributing

Bug reports and suggestions are welcome. In the app, select **Report a bug** or **Send feedback** to open a prefilled message addressed to [smartexpensetrackeradmin@gmail.com](mailto:smartexpensetrackeradmin@gmail.com). On mobile it opens your configured mail app; on desktop it opens Gmail compose. The app does not send email automatically; you review and send the message yourself. You can also open an issue or submit a pull request with a focused change.

## License

This project is licensed under the [MIT License](LICENSE).
