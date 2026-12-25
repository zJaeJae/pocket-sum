const STORAGE_KEY = "pocketSumAccounts_v3";
const HISTORY_STORAGE_KEY = "pocketSumTxHistory_v1";

// Philippine peso denominations from ₱1,000 down to 5 centavos (₱0.05)
const DENOMINATIONS = [
  { key: "1000", value: 1000, label: "₱1,000" },
  { key: "500", value: 500, label: "₱500" },
  { key: "200", value: 200, label: "₱200" },
  { key: "100", value: 100, label: "₱100" },
  { key: "50", value: 50, label: "₱50" },
  { key: "20", value: 20, label: "₱20" },
  { key: "10", value: 10, label: "₱10" },
  { key: "5", value: 5, label: "₱5" },
  { key: "1", value: 1, label: "₱1" },
  { key: "0.25", value: 0.25, label: "25¢" },
  { key: "0.05", value: 0.05, label: "5¢" }
];

const form = document.getElementById("addAccountForm");
const typeButtons = document.querySelectorAll(".mode-btn[data-type]");

const cashFields = document.getElementById("cashFields");
const cashlessFields = document.getElementById("cashlessFields");
const cashLabelInput = document.getElementById("cashLabel");
const denomGridEl = document.getElementById("denomGrid");
const clearDenomsBtn = document.getElementById("clearDenomsBtn");
const computedCashTotalEl = document.getElementById("computedCashTotal");

const walletSelect = document.getElementById("walletSelect");
const customNameField = document.getElementById("customNameField");
const customWalletNameInput = document.getElementById("customWalletName");
const cashlessBalanceInput = document.getElementById("cashlessBalance");
const newAccountSavingsInput = document.getElementById("newAccountSavings");
const validationEl = document.getElementById("validation");

const txForm = document.getElementById("txCalculatorForm");
const txAccountSelect = document.getElementById("txAccountSelect");
const txActionButtons = document.querySelectorAll(".mode-btn[data-action]");
const txNameInput = document.getElementById("txName");
const txCashlessFields = document.getElementById("txCashlessFields");
const txCashFields = document.getElementById("txCashFields");
const txAmountInput = document.getElementById("txAmount");
const txDenomGridEl = document.getElementById("txDenomGrid");
const clearTxDenomsBtn = document.getElementById("clearTxDenomsBtn");
const computedTxTotalEl = document.getElementById("computedTxTotal");
const applyTxBtn = document.getElementById("applyTxBtn");
const txValidationEl = document.getElementById("txValidation");

const accountListEl = document.getElementById("accountList");
const accountCountEl = document.getElementById("accountCount");

const editForm = document.getElementById("editAccountForm");
const editTargetLabelEl = document.getElementById("editTargetLabel");
const editAccountNameInput = document.getElementById("editAccountName");
const editTypeButtons = document.querySelectorAll(".mode-btn[data-edit-type]");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const editValidationEl = document.getElementById("editValidation");

const exportJsonBtn = document.getElementById("exportJsonBtn");
const importJsonBtn = document.getElementById("importJsonBtn");
const resetAllBtn = document.getElementById("resetAllBtn");
const importJsonInput = document.getElementById("importJsonInput");
const backupStatusEl = document.getElementById("backupStatus");

const receiptItemsEl = document.getElementById("receiptItems");
const cashSubtotalEl = document.getElementById("cashSubtotal");
const cashlessSubtotalEl = document.getElementById("cashlessSubtotal");
const savingsExcludedTotalEl = document.getElementById("savingsExcludedTotal");
const grandTotalEl = document.getElementById("grandTotal");
const receiptDateEl = document.getElementById("receiptDate");
const receiptFootnoteEl = document.getElementById("receiptFootnote");

const txHistoryListEl = document.getElementById("txHistoryList");
const txHistoryCountEl = document.getElementById("txHistoryCount");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

let selectedType = "cash";
let selectedTxAction = "deposit";
let editingAccountId = null;
let selectedEditType = "cash";
let isConfirmingReset = false;
let resetConfirmTimer = null;

function buildDenomInputs() {
  denomGridEl.innerHTML = DENOMINATIONS.map(d => `
    <label class="denom-cell">
      <span class="denom-label">${d.label}</span>
      <input
        type="number"
        min="0"
        step="1"
        inputmode="numeric"
        class="denom-input"
        data-denom="${d.key}"
        placeholder="0"
      >
    </label>
  `).join("");
}

function buildTxDenomInputs() {
  txDenomGridEl.innerHTML = DENOMINATIONS.map(d => `
    <label class="denom-cell">
      <span class="denom-label">${d.label}</span>
      <input
        type="number"
        min="0"
        step="1"
        inputmode="numeric"
        class="denom-input tx-denom-input"
        data-denom="${d.key}"
        placeholder="0"
      >
    </label>
  `).join("");
}

function getDenomCountsFromForm() {
  const counts = {};
  denomGridEl.querySelectorAll(".denom-input").forEach(input => {
    const qty = Math.max(0, Math.floor(Number(input.value) || 0));
    if (qty > 0) {
      counts[input.dataset.denom] = qty;
    }
  });
  return counts;
}

function getTxDenomCounts() {
  const counts = {};
  txDenomGridEl.querySelectorAll(".tx-denom-input").forEach(input => {
    const qty = Math.max(0, Math.floor(Number(input.value) || 0));
    if (qty > 0) counts[input.dataset.denom] = qty;
  });
  return counts;
}

function sumDenominations(counts) {
  if (!counts) return 0;
  let totalCents = 0;
  for (const d of DENOMINATIONS) {
    const qty = Math.max(0, Math.floor(Number(counts[d.key]) || 0));
    totalCents += qty * Math.round(d.value * 100);
  }
  return totalCents / 100;
}

function formatDenomSummary(counts) {
  if (!counts || typeof counts !== "object") return "";
  return DENOMINATIONS
    .map(d => {
      const qty = Math.max(0, Math.floor(Number(counts[d.key]) || 0));
      return qty > 0 ? `${d.label} × ${qty}` : null;
    })
    .filter(Boolean)
    .join(", ");
}

function updateComputedCashPreview() {
  const total = sumDenominations(getDenomCountsFromForm());
  computedCashTotalEl.textContent = formatPHP(total);
}

function updateComputedTxPreview() {
  const total = sumDenominations(getTxDenomCounts());
  computedTxTotalEl.textContent = formatPHP(total);
}

function updateTxModeVisibility() {
  const selectedAcc = accounts.find(a => a.id === txAccountSelect.value);
  txValidationEl.textContent = "";

  if (!selectedAcc) {
    txCashFields.classList.add("hidden");
    txCashlessFields.classList.add("hidden");
    return;
  }

  if (selectedAcc.type === "cash") {
    txCashFields.classList.remove("hidden");
    txCashlessFields.classList.add("hidden");
  } else {
    txCashFields.classList.add("hidden");
    txCashlessFields.classList.remove("hidden");
  }
}

function syncTxAccountDropdown() {
  const previousId = txAccountSelect.value;

  if (accounts.length === 0) {
    txAccountSelect.innerHTML = `<option value="">No accounts available</option>`;
    updateTxModeVisibility();
    return;
  }

  txAccountSelect.innerHTML = accounts.map(acc => `
    <option value="${acc.id}">${escapeHtml(acc.name)} (${acc.type})</option>
  `).join("");

  if (accounts.some(a => a.id === previousId)) {
    txAccountSelect.value = previousId;
  }

  updateTxModeVisibility();
}

function setBackupMessage(msg, isSuccess = false) {
  backupStatusEl.textContent = msg;
  backupStatusEl.classList.toggle("is-success", isSuccess);
}

function resetConfirmState() {
  isConfirmingReset = false;
  if (resetConfirmTimer) {
    clearTimeout(resetConfirmTimer);
    resetConfirmTimer = null;
  }
  if (resetAllBtn) {
    resetAllBtn.textContent = "Reset All";
    resetAllBtn.classList.remove("is-confirming");
  }
}

function syncEditTypeButtons() {
  editTypeButtons.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.editType === selectedEditType);
  });
}

function openEditAccount(acc) {
  editingAccountId = acc.id;
  selectedEditType = acc.type === "cashless" ? "cashless" : "cash";
  editAccountNameInput.value = acc.name;
  editTargetLabelEl.textContent = acc.type.toUpperCase();
  editValidationEl.textContent = "";
  syncEditTypeButtons();
  editForm.classList.remove("hidden");
  editAccountNameInput.focus();
}

function closeEditAccount() {
  editingAccountId = null;
  editForm.classList.add("hidden");
  editValidationEl.textContent = "";
}

function normalizeImportedAccounts(rawData) {
  const list = Array.isArray(rawData)
    ? rawData
    : (rawData && Array.isArray(rawData.accounts) ? rawData.accounts : null);

  if (!list) {
    throw new Error("JSON must contain an array of accounts.");
  }

  return list.map(item => {
    if (!item || typeof item !== "object") {
      throw new Error("Invalid account entry.");
    }

    const type = item.type === "cash" ? "cash" : "cashless";
    const name = String(item.name || "").trim() || (type === "cash" ? "Cash Wallet" : "Wallet");
    const isSavings = Boolean(item.isSavings);
    const included = isSavings ? false : (item.included === undefined ? true : Boolean(item.included));

    if (type === "cash") {
      const cleanDenoms = {};
      if (item.denominations && typeof item.denominations === "object") {
        DENOMINATIONS.forEach(d => {
          const qty = Math.max(0, Math.floor(Number(item.denominations[d.key]) || 0));
          if (qty > 0) cleanDenoms[d.key] = qty;
        });
      }
      const computedBal = sumDenominations(cleanDenoms);
      return {
        id: typeof item.id === "string" && item.id ? item.id : crypto.randomUUID(),
        name,
        type: "cash",
        denominations: cleanDenoms,
        balance: computedBal > 0 ? computedBal : (Number(item.balance) || 0),
        included,
        isSavings
      };
    }

    const bal = Number(item.balance);
    if (!Number.isFinite(bal)) {
      throw new Error(`Invalid balance for "${name}".`);
    }

    return {
      id: typeof item.id === "string" && item.id ? item.id : crypto.randomUUID(),
      name,
      type: "cashless",
      denominations: null,
      balance: bal,
      included,
      isSavings
    };
  });
}

function normalizeImportedHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .filter(entry => entry && typeof entry === "object")
    .map(entry => ({
      id: typeof entry.id === "string" && entry.id ? entry.id : crypto.randomUUID(),
      action: entry.action === "withdraw" ? "withdraw" : "deposit",
      note: String(entry.note || "").trim(),
      accountName: String(entry.accountName || "Wallet"),
      accountType: entry.accountType === "cash" ? "cash" : "cashless",
      amount: Math.max(0, Number(entry.amount) || 0),
      denominations: entry.denominations && typeof entry.denominations === "object" ? entry.denominations : null,
      timestamp: typeof entry.timestamp === "string" && entry.timestamp ? entry.timestamp : new Date().toISOString()
    }));
}

function loadAccounts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return normalizeImportedAccounts(JSON.parse(saved));
  } catch (e) {
    // Fallback to empty state
  }
  return [];
}

function loadHistory() {
  try {
    const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (saved) return normalizeImportedHistory(JSON.parse(saved));
  } catch (e) {
    // Fallback to empty state
  }
  return [];
}

let accounts = loadAccounts();
let txHistory = loadHistory();

function saveAccounts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
}

function saveHistory() {
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(txHistory));
}

function recordQuickAdjustTx({ action, note = "", acc, amount, denominations = null }) {
  txHistory.unshift({
    id: crypto.randomUUID(),
    action: action === "withdraw" ? "withdraw" : "deposit",
    note: String(note || "").trim(),
    accountName: acc.name,
    accountType: acc.type,
    amount: Math.round(Number(amount) * 100) / 100,
    denominations,
    timestamp: new Date().toISOString()
  });
  saveHistory();
  renderHistory();
}

function formatTxTimestamp(isoStr) {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleString("en-PH", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function renderHistory() {
  txHistoryCountEl.textContent = txHistory.length;

  if (txHistory.length === 0) {
    txHistoryListEl.innerHTML = `<div class="empty-state">No deposits or withdrawals logged yet. Use Quick Adjust above to record one.</div>`;
    return;
  }

  txHistoryListEl.innerHTML = txHistory.map(entry => {
    const isDeposit = entry.action === "deposit";
    const signPrefix = isDeposit ? "+" : "−";
    const denomText = entry.accountType === "cash" ? formatDenomSummary(entry.denominations) : "";

    return `
      <div class="history-item">
        <div class="history-main">
          <div class="history-top">
            <span class="history-badge ${entry.action}">${isDeposit ? "DEPOSIT" : "WITHDRAWAL"}</span>
            <span class="history-wallet">${escapeHtml(entry.accountName)}</span>
          </div>
          ${entry.note ? `<div class="history-label">${escapeHtml(entry.note)}</div>` : ""}
          <div class="history-meta">${escapeHtml(entry.accountType.toUpperCase())} · ${escapeHtml(formatTxTimestamp(entry.timestamp))}</div>
          ${denomText ? `<div class="history-denoms">${escapeHtml(denomText)}</div>` : ""}
        </div>
        <div class="history-amount ${entry.action}">${signPrefix}${formatPHP(entry.amount)}</div>
      </div>
    `;
  }).join("");
}

function formatPHP(amount) {
  return "₱" + Number(amount || 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function updateDate() {
  const now = new Date();
  receiptDateEl.textContent = `DATE: ${now.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit"
  }).toUpperCase()}`;
}

function isIncludedInTotal(acc) {
  return Boolean(acc.included) && !Boolean(acc.isSavings);
}

function render() {
  saveAccounts();
  accountCountEl.textContent = accounts.length;
  syncTxAccountDropdown();

  // Render Account List (Left Panel — read-only balances; adjust via Quick Adjust)
  if (accounts.length === 0) {
    accountListEl.innerHTML = `<div class="empty-state">No wallets added yet. Add a cash or cashless account above.</div>`;
  } else {
    accountListEl.innerHTML = accounts.map(acc => {
      const activeInTotal = isIncludedInTotal(acc);
      const amountVal = acc.type === "cash" && acc.denominations
        ? sumDenominations(acc.denominations)
        : Number(acc.balance) || 0;

      return `
        <div class="account-item ${activeInTotal ? "" : "excluded"}" data-id="${acc.id}">
          <div class="account-left">
            <input
              type="checkbox"
              class="include-toggle"
              data-action="toggle"
              title="Include in total"
              aria-label="Include ${escapeHtml(acc.name)} in total"
              ${acc.included ? "checked" : ""}
              ${acc.isSavings ? "disabled" : ""}
            >
            <div class="account-info">
              <div class="account-name-row">
                <span class="account-name">${escapeHtml(acc.name)}</span>
                <span class="type-badge ${acc.type}">${acc.type}</span>
                ${acc.isSavings ? `<span class="type-badge savings">SAVINGS</span>` : ""}
              </div>
            </div>
          </div>

          <div class="account-right">
            <label class="savings-pill-label" title="Exclude from total as Savings">
              <input
                type="checkbox"
                class="savings-toggle"
                data-action="savings"
                ${acc.isSavings ? "checked" : ""}
              >
              <span>Savings</span>
            </label>

            <span class="account-amount">${formatPHP(amountVal)}</span>

            <button type="button" class="edit-btn" data-action="edit" title="Rename or change type" aria-label="Edit ${escapeHtml(acc.name)}">Edit</button>
            <button type="button" class="delete-btn" data-action="delete" title="Remove account" aria-label="Remove ${escapeHtml(acc.name)}">×</button>
          </div>
        </div>
      `;
    }).join("");
  }

  // Render Receipt (Right Panel)
  let cashSum = 0;
  let cashlessSum = 0;
  let savingsSum = 0;
  let savingsCount = 0;

  if (accounts.length === 0) {
    receiptItemsEl.innerHTML = `<div class="receipt-row" style="justify-content:center;color:#6f6f7a;">— NO ITEMS —</div>`;
  } else {
    const rowsHtml = [];

    accounts.forEach(acc => {
      const val = acc.type === "cash" && acc.denominations
        ? sumDenominations(acc.denominations)
        : Number(acc.balance) || 0;

      const countsInTotal = isIncludedInTotal(acc);

      if (acc.isSavings) {
        savingsSum += val;
        savingsCount++;
      } else if (countsInTotal) {
        if (acc.type === "cash") cashSum += val;
        else cashlessSum += val;
      }

      const statusTag = acc.isSavings ? "SAVINGS" : (!acc.included ? "EXCL" : acc.type);

      rowsHtml.push(`
        <div class="receipt-item-row ${countsInTotal ? "" : "excluded"}">
          <span>${escapeHtml(acc.name)}</span>
          <span class="receipt-item-type">${statusTag}</span>
          <span class="right">${formatPHP(val)}</span>
        </div>
      `);

      // List each bill and coin making up a cash account
      if (acc.type === "cash" && acc.denominations) {
        DENOMINATIONS.forEach(d => {
          const qty = Math.max(0, Math.floor(Number(acc.denominations[d.key]) || 0));
          if (qty > 0) {
            const lineTotal = (qty * Math.round(d.value * 100)) / 100;
            rowsHtml.push(`
              <div class="receipt-item-row denom-line ${countsInTotal ? "" : "excluded"}">
                <span>${d.label} × ${qty}</span>
                <span class="receipt-item-type">${acc.type}</span>
                <span class="right">${formatPHP(lineTotal)}</span>
              </div>
            `);
          }
        });
      }
    });

    receiptItemsEl.innerHTML = rowsHtml.join("");
  }

  cashSubtotalEl.textContent = formatPHP(cashSum);
  cashlessSubtotalEl.textContent = formatPHP(cashlessSum);
  savingsExcludedTotalEl.textContent = formatPHP(savingsSum);
  grandTotalEl.textContent = formatPHP(cashSum + cashlessSum);

  if (savingsCount === 0) {
    receiptFootnoteEl.textContent = "No savings accounts excluded.";
  } else {
    receiptFootnoteEl.textContent = `${savingsCount} savings account${savingsCount > 1 ? "s" : ""} excluded from total.`;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, "&quot;");
}

// Switch between Cash and Cashless form inputs
typeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    typeButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedType = btn.dataset.type;

    if (selectedType === "cash") {
      cashFields.classList.remove("hidden");
      cashlessFields.classList.add("hidden");
    } else {
      cashFields.classList.add("hidden");
      cashlessFields.classList.remove("hidden");
    }
    validationEl.textContent = "";
  });
});

// Toggle custom name field when "Other" is chosen
walletSelect.addEventListener("change", () => {
  if (walletSelect.value === "Other") {
    customNameField.classList.remove("hidden");
  } else {
    customNameField.classList.add("hidden");
  }
});

// Update live cash total as bill/coin counts change
denomGridEl.addEventListener("input", updateComputedCashPreview);

clearDenomsBtn.addEventListener("click", () => {
  denomGridEl.querySelectorAll(".denom-input").forEach(input => {
    input.value = "";
  });
  updateComputedCashPreview();
});

// Add account (not logged to Quick Adjust transaction history)
form.addEventListener("submit", e => {
  e.preventDefault();
  const isSavings = newAccountSavingsInput.checked;

  if (selectedType === "cash") {
    const denomCounts = getDenomCountsFromForm();
    const totalCash = sumDenominations(denomCounts);

    if (totalCash <= 0) {
      validationEl.textContent = "Enter at least one bill or coin count above zero.";
      return;
    }

    const label = cashLabelInput.value.trim() || "Cash Wallet";
    validationEl.textContent = "";

    accounts.push({
      id: crypto.randomUUID(),
      name: label,
      type: "cash",
      denominations: denomCounts,
      balance: totalCash,
      included: !isSavings,
      isSavings
    });

    cashLabelInput.value = "";
    denomGridEl.querySelectorAll(".denom-input").forEach(input => {
      input.value = "";
    });
    updateComputedCashPreview();
  } else {
    const bal = Number(cashlessBalanceInput.value);
    if (!Number.isFinite(bal)) {
      validationEl.textContent = "Please enter a valid balance.";
      return;
    }

    let name = walletSelect.value;
    if (name === "Other") {
      name = customWalletNameInput.value.trim();
      if (!name) {
        validationEl.textContent = "Please enter a custom wallet name.";
        return;
      }
    }

    validationEl.textContent = "";
    accounts.push({
      id: crypto.randomUUID(),
      name,
      type: "cashless",
      denominations: null,
      balance: bal,
      included: !isSavings,
      isSavings
    });

    cashlessBalanceInput.value = "";
    customWalletNameInput.value = "";
  }

  newAccountSavingsInput.checked = false;
  resetConfirmState();
  setBackupMessage("");
  render();
});

// Edit or Delete account
accountListEl.addEventListener("click", e => {
  const item = e.target.closest(".account-item");
  if (!item) return;
  const id = item.dataset.id;
  const actionBtn = e.target.closest("[data-action]");
  if (!actionBtn) return;

  if (actionBtn.dataset.action === "edit") {
    const acc = accounts.find(a => a.id === id);
    if (acc) openEditAccount(acc);
  } else if (actionBtn.dataset.action === "delete") {
    if (editingAccountId === id) closeEditAccount();
    accounts = accounts.filter(a => a.id !== id);
    resetConfirmState();
    render();
  }
});

// Toggle include or Savings flag
accountListEl.addEventListener("change", e => {
  const item = e.target.closest(".account-item");
  if (!item) return;
  const id = item.dataset.id;
  const acc = accounts.find(a => a.id === id);
  if (!acc) return;

  const action = e.target.dataset.action;

  if (action === "savings") {
    acc.isSavings = e.target.checked;
    if (acc.isSavings) {
      acc.included = false;
    } else {
      acc.included = true;
    }
    render();
  } else if (action === "toggle") {
    acc.included = e.target.checked;
    render();
  }
});

// Edit account handlers (rename & cash/cashless switch — not logged to Quick Adjust history)
editTypeButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    selectedEditType = btn.dataset.editType;
    syncEditTypeButtons();
  });
});

cancelEditBtn.addEventListener("click", closeEditAccount);

editForm.addEventListener("submit", e => {
  e.preventDefault();
  if (!editingAccountId) return;

  const acc = accounts.find(a => a.id === editingAccountId);
  if (!acc) {
    closeEditAccount();
    return;
  }

  const nextName = editAccountNameInput.value.trim();
  if (!nextName) {
    editValidationEl.textContent = "Please enter an account name.";
    return;
  }

  const currentAmount = acc.type === "cash" && acc.denominations
    ? sumDenominations(acc.denominations)
    : Number(acc.balance) || 0;

  acc.name = nextName;
  acc.type = selectedEditType;

  if (selectedEditType === "cash") {
    acc.denominations = acc.denominations && typeof acc.denominations === "object"
      ? acc.denominations
      : {};
    acc.balance = sumDenominations(acc.denominations) > 0
      ? sumDenominations(acc.denominations)
      : currentAmount;
  } else {
    acc.denominations = null;
    acc.balance = currentAmount;
  }

  resetConfirmState();
  setBackupMessage(`Updated "${acc.name}" (${acc.type}).`, true);
  closeEditAccount();
  render();
});

// Transaction / Deposit & Withdrawal Calculator handlers
txActionButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    txActionButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    selectedTxAction = btn.dataset.action;
    applyTxBtn.textContent = selectedTxAction === "deposit" ? "Apply Deposit (+)" : "Apply Withdrawal (−)";
    txValidationEl.textContent = "";
  });
});

txAccountSelect.addEventListener("change", updateTxModeVisibility);

txDenomGridEl.addEventListener("input", updateComputedTxPreview);

clearTxDenomsBtn.addEventListener("click", () => {
  txDenomGridEl.querySelectorAll(".tx-denom-input").forEach(input => {
    input.value = "";
  });
  updateComputedTxPreview();
});

txForm.addEventListener("submit", e => {
  e.preventDefault();
  const acc = accounts.find(a => a.id === txAccountSelect.value);

  if (!acc) {
    txValidationEl.textContent = "Please add an account first.";
    return;
  }

  const sign = selectedTxAction === "deposit" ? 1 : -1;
  const txNote = txNameInput.value.trim();

  if (acc.type === "cash") {
    const deltaCounts = getTxDenomCounts();
    const deltaTotal = sumDenominations(deltaCounts);

    if (deltaTotal <= 0) {
      txValidationEl.textContent = "Enter at least one bill or coin count above zero.";
      return;
    }

    acc.denominations = acc.denominations || {};

    if (sign < 0) {
      for (const d of DENOMINATIONS) {
        const currentQty = Math.max(0, Math.floor(Number(acc.denominations[d.key]) || 0));
        const spendQty = Math.max(0, Math.floor(Number(deltaCounts[d.key]) || 0));
        if (spendQty > currentQty) {
          txValidationEl.textContent = `Not enough ${d.label} in ${acc.name} (have ${currentQty}, tried to withdraw ${spendQty}).`;
          return;
        }
      }
    }

    for (const d of DENOMINATIONS) {
      const currentQty = Math.max(0, Math.floor(Number(acc.denominations[d.key]) || 0));
      const changeQty = Math.max(0, Math.floor(Number(deltaCounts[d.key]) || 0));
      const nextQty = Math.max(0, currentQty + sign * changeQty);
      if (nextQty > 0) {
        acc.denominations[d.key] = nextQty;
      } else {
        delete acc.denominations[d.key];
      }
    }

    acc.balance = sumDenominations(acc.denominations);
    txValidationEl.textContent = "";

    recordQuickAdjustTx({
      action: selectedTxAction,
      note: txNote,
      acc,
      amount: deltaTotal,
      denominations: deltaCounts
    });

    txNameInput.value = "";
    txDenomGridEl.querySelectorAll(".tx-denom-input").forEach(input => {
      input.value = "";
    });
    updateComputedTxPreview();
  } else {
    const amt = Number(txAmountInput.value);
    if (!Number.isFinite(amt) || amt <= 0) {
      txValidationEl.textContent = "Please enter an amount greater than zero.";
      return;
    }

    const currentBal = Number(acc.balance) || 0;
    const nextBal = Math.round((currentBal + sign * amt) * 100) / 100;

    if (nextBal < 0) {
      txValidationEl.textContent = `Withdrawal exceeds ${acc.name} balance (${formatPHP(currentBal)}).`;
      return;
    }

    acc.balance = nextBal;
    txValidationEl.textContent = "";

    recordQuickAdjustTx({
      action: selectedTxAction,
      note: txNote,
      acc,
      amount: amt,
      denominations: null
    });

    txNameInput.value = "";
    txAmountInput.value = "";
  }

  render();
});

clearHistoryBtn.addEventListener("click", () => {
  txHistory = [];
  saveHistory();
  renderHistory();
});

// Export / Import / Reset All handlers
exportJsonBtn.addEventListener("click", () => {
  resetConfirmState();
  const payload = {
    app: "PocketSum",
    version: 3,
    exportedAt: new Date().toISOString(),
    accounts,
    transactions: txHistory
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement("a");
  link.href = url;
  link.download = `pocketsum-backup-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setBackupMessage(`Exported ${accounts.length} account${accounts.length === 1 ? "" : "s"} to JSON.`, true);
});

importJsonBtn.addEventListener("click", () => {
  resetConfirmState();
  importJsonInput.value = "";
  importJsonInput.click();
});

importJsonInput.addEventListener("change", async () => {
  const file = importJsonInput.files && importJsonInput.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const imported = normalizeImportedAccounts(parsed);
    accounts = imported;
    txHistory = parsed && !Array.isArray(parsed) ? normalizeImportedHistory(parsed.transactions) : [];
    saveHistory();
    closeEditAccount();
    setBackupMessage(`Imported ${accounts.length} account${accounts.length === 1 ? "" : "s"} from "${file.name}".`, true);
    render();
    renderHistory();
  } catch (err) {
    setBackupMessage(`Import failed: ${err.message || "Invalid JSON file."}`, false);
  }
});

resetAllBtn.addEventListener("click", () => {
  if (!isConfirmingReset) {
    isConfirmingReset = true;
    resetAllBtn.textContent = "Confirm Reset?";
    resetAllBtn.classList.add("is-confirming");
    setBackupMessage("Click Confirm Reset? again to wipe all wallets and reset totals.", false);
    resetConfirmTimer = setTimeout(() => {
      resetConfirmState();
      setBackupMessage("");
    }, 4000);
    return;
  }

  resetConfirmState();
  closeEditAccount();
  accounts = [];
  txHistory = [];
  saveHistory();
  txNameInput.value = "";
  txAmountInput.value = "";
  txDenomGridEl.querySelectorAll(".tx-denom-input").forEach(input => {
    input.value = "";
  });
  updateComputedTxPreview();
  setBackupMessage("All wallets and totals have been reset.", true);
  render();
  renderHistory();
});

buildDenomInputs();
buildTxDenomInputs();
updateComputedCashPreview();
updateComputedTxPreview();
updateDate();
render();
renderHistory();