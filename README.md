# Paisa - Personal Expense Tracker

Paisa is a lightweight, responsive expense tracker for recording income and expenses, reviewing spending, and keeping a monthly budget. It runs in the browser with no account or backend.

## Features

- Record income and expenses with a description, category, date, amount, and currency.
- Record transactions in USD or INR. Each transaction keeps its own currency; the app does not convert between currencies.
- Switch the dashboard between USD and INR. The balance is calculated as income minus expenses in the selected currency.
- Review category spending and the last six months of income and expenses for the selected currency.
- Set a monthly spending limit and see progress and near-limit or over-budget notices.
- Search, filter, sort, and delete transactions.
- Export transaction records as CSV or download an exact JSON transaction backup.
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

## Contributing

Bug reports and improvements are welcome. In the app, select **Report a bug** to open a prefilled Gmail compose window addressed to [smartexpensetrackeradmin@gmail.com](mailto:smartexpensetrackeradmin@gmail.com), with prompts for the problem, reproduction steps, and browser/device details. You can also open an issue or submit a pull request with a focused change.

## License

No license has been specified for this project.
