# PocketSum

A browser-based personal wallet, cash denomination counter, savings tracker, and live receipt calculator with local storage persistence and JSON backup/restore.

**Live Tool:** https://YOUR-USERNAME.github.io/pocket-sum/

---

## Features

- **Cash & Cashless Wallets:** Track bills and coins from ₱1,000 down to 5¢ alongside e-wallets and bank accounts (including custom labels).
- **Quick Adjust Calculator:** Apply deposits (`+`) and withdrawals (`−`) per wallet, complete with transaction names/notes and bill/coin validation for cash wallets.
- **Savings Exclusion:** Flag accounts as **Savings** to keep them visible on the receipt and subtotals while excluding them from the main spendable total.
- **Account Management:** Rename wallets, switch between **Cash** and **Cashless** types, toggle inclusion, or remove accounts.
- **Dedicated Transaction History:** Logs Quick Adjust deposits and withdrawals in a scrollable window with timestamps, notes, and denomination breakdowns.
- **JSON Export / Import & Reset All:** Back up or restore accounts and transaction history as JSON, or wipe state with two-click reset confirmation.

## Project Structure

```text
pocket-sum/
├── index.html   # Main application markup
├── style.css    # Dark-mode layout, receipt & history styling, and responsive rules
├── script.js    # Denomination math, Quick Adjust, history log, persistence, and JSON I/O
└── README.md    # Project documentation
