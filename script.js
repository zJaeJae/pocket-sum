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
const undoTxBtn = document.getElementById("undoTxBtn");
const redoTxBtn = document.getElementById("redoTxBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const clearLogConfirmBar = document.getElementById("clearLogConfirmBar");
const confirmClearLogBtn = document.getElementById("confirmClearLogBtn");
const cancelClearLogBtn = document.getElementById("cancelClearLogBtn");

const editTxForm = document.getElementById("editTxForm");
const editTxTargetLabelEl = document.getElementById("editTxTargetLabel");
const cancelEditTxBtn = document.getElementById("cancelEditTxBtn");
const editTxActionButtons = document.querySelectorAll(".mode-btn[data-edit-tx-action]");
const editTxNameInput = document.getElementById("editTxName");
const editTxCashlessFields = document.getElementById("editTxCashlessFields");
const editTxCashFields = document.getElementById("editTxCashFields");
const editTxAmountInput = document.getElementById("editTxAmount");
const editTxDenomGridEl = document.getElementById("editTxDenomGrid");
const clearEditTxDenomsBtn = document.getElementById("clearEditTxDenomsBtn");
const computedEditTxTotalEl = document.getElementById("computedEditTxTotal");
const editTxValidationEl = document.getElementById("editTxValidation");

const chartMountSlot = document.getElementById("chartMountSlot");
const chartModalMount = document.getElementById("chartModalMount");
const chartCardEl = document.getElementById("chartCard");
const chartCanvasWrap = document.getElementById("chartCanvasWrap");
const txChartCanvas = document.getElementById("txChartCanvas");
const txChartEmptyEl = document.getElementById("txChartEmpty");
const txChartTooltipEl = document.getElementById("txChartTooltip");
const txChartLeftLabel = document.getElementById("txChartLeftLabel");
const txChartSelectionLabel = document.getElementById("txChartSelectionLabel");
const txChartRightLabel = document.getElementById("txChartRightLabel");
const txChartInspectorEl = document.getElementById("txChartInspector");
const chartZoomInBtn = document.getElementById("chartZoomInBtn");
const chartZoomOutBtn = document.getElementById("chartZoomOutBtn");
const chartResetViewBtn = document.getElementById("chartResetViewBtn");
const chartExpandBtn = document.getElementById("chartExpandBtn");
const chartWindowModal = document.getElementById("chartWindowModal");
const closeChartWindowBtn = document.getElementById("closeChartWindowBtn");

let selectedType = "cash";
let selectedTxAction = "deposit";
let editingAccountId = null;
let selectedEditType = "cash";
let editingTxId = null;
let selectedEditTxAction = "deposit";
let pendingRemoveTxId = null;
let isConfirmingReset = false;
let resetConfirmTimer = null;
let draggedAccountId = null;

// Graph zoom/pan & point inspection state (shows all transactions by default)
let chartZoom = 1; // 1 = full view, >1 = zoomed in
let chartCenter = 0.5; // normalized center [0..1] across chronological points
let isPanningChart = false;
let panStartX = 0;
let panStartCenter = 0.5;
let didDragChart = false;
let selectedPointId = null;
let renderedPointCoords = [];
let isChartExpandedWindow = false;

// Undo / Redo stacks for transaction history operations
let undoStack = [];
let redoStack = [];

function cloneAccounts(list) {
  return JSON.parse(JSON.stringify(list));
}

function cloneHistory(list) {
  return JSON.parse(JSON.stringify(list));
}

function pushUndoSnapshot() {
  undoStack.push({
    accounts: cloneAccounts(accounts),
    txHistory: cloneHistory(txHistory)
  });
  if (undoStack.length > 50) {
    undoStack.shift();
  }
  redoStack = [];
  syncUndoRedoButtons();
}

function syncUndoRedoButtons() {
  if (undoTxBtn) undoTxBtn.disabled = undoStack.length === 0;
  if (redoTxBtn) redoTxBtn.disabled = redoStack.length === 0;
}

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

function buildEditTxDenomInputs() {
  editTxDenomGridEl.innerHTML = DENOMINATIONS.map(d => `
    <label class="denom-cell">
      <span class="denom-label">${d.label}</span>
      <input
        type="number"
        min="0"
        step="1"
        inputmode="numeric"
        class="denom-input edit-tx-denom-input"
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

function getEditTxDenomCounts() {
  const counts = {};
  editTxDenomGridEl.querySelectorAll(".edit-tx-denom-input").forEach(input => {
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

function getDenomReceiptLabel(denom, qty) {
  const isBill = denom.value >= 50;
  if (isBill) {
    return `${denom.label} ${qty === 1 ? "bill" : "bills"} × ${qty}`;
  }
  return `${denom.label} ${qty === 1 ? "coin" : "coins"} × ${qty}`;
}

function getSpendableTotal() {
  let sum = 0;
  accounts.forEach(acc => {
    if (!isIncludedInTotal(acc)) return;
    const val = acc.type === "cash" && acc.denominations
      ? sumDenominations(acc.denominations)
      : Number(acc.balance) || 0;
    sum += val;
  });
  return Math.round(sum * 100) / 100;
}

function updateComputedCashPreview() {
  const total = sumDenominations(getDenomCountsFromForm());
  computedCashTotalEl.textContent = formatPHP(total);
}

function updateComputedTxPreview() {
  const total = sumDenominations(getTxDenomCounts());
  computedTxTotalEl.textContent = formatPHP(total);
}

function updateComputedEditTxPreview() {
  const total = sumDenominations(getEditTxDenomCounts());
  computedEditTxTotalEl.textContent = formatPHP(total);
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

function hideClearLogConfirm() {
  if (clearLogConfirmBar) clearLogConfirmBar.classList.add("hidden");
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

function syncEditTxActionButtons() {
  editTxActionButtons.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.editTxAction === selectedEditTxAction);
  });
}

function openEditTransaction(entry) {
  editingTxId = entry.id;
  pendingRemoveTxId = null;
  selectedEditTxAction = entry.action === "withdraw" ? "withdraw" : "deposit";
  editTxNameInput.value = entry.note || "";
  editTxTargetLabelEl.textContent = `${entry.accountName.toUpperCase()} · ${entry.accountType.toUpperCase()}`;
  editTxValidationEl.textContent = "";
  syncEditTxActionButtons();

  if (entry.accountType === "cash") {
    editTxCashFields.classList.remove("hidden");
    editTxCashlessFields.classList.add("hidden");
    editTxDenomGridEl.querySelectorAll(".edit-tx-denom-input").forEach(input => {
      const qty = entry.denominations ? Math.max(0, Math.floor(Number(entry.denominations[input.dataset.denom]) || 0)) : 0;
      input.value = qty > 0 ? String(qty) : "";
    });
    updateComputedEditTxPreview();
  } else {
    editTxCashFields.classList.add("hidden");
    editTxCashlessFields.classList.remove("hidden");
    editTxAmountInput.value = Number(entry.amount) > 0 ? String(Number(entry.amount)) : "";
  }

  editTxForm.classList.remove("hidden");
  editTxNameInput.focus();
}

function closeEditTransaction() {
  editingTxId = null;
  editTxForm.classList.add("hidden");
  editTxValidationEl.textContent = "";
}

function revertTxEffectOnAccount(acc, entry) {
  if (!acc || !entry) return;
  const reverseSign = entry.action === "deposit" ? -1 : 1;

  if (acc.type === "cash") {
    acc.denominations = acc.denominations || {};
    const counts = entry.denominations || {};
    DENOMINATIONS.forEach(d => {
      const currentQty = Math.max(0, Math.floor(Number(acc.denominations[d.key]) || 0));
      const txQty = Math.max(0, Math.floor(Number(counts[d.key]) || 0));
      const nextQty = Math.max(0, currentQty + reverseSign * txQty);
      if (nextQty > 0) {
        acc.denominations[d.key] = nextQty;
      } else {
        delete acc.denominations[d.key];
      }
    });
    acc.balance = sumDenominations(acc.denominations);
  } else {
    const currentBal = Number(acc.balance) || 0;
    const amt = Number(entry.amount) || 0;
    acc.balance = Math.round((currentBal + reverseSign * amt) * 100) / 100;
  }
}

function applyTxEffectToAccount(acc, action, amount, denominations) {
  if (!acc) return;
  const sign = action === "deposit" ? 1 : -1;

  if (acc.type === "cash") {
    acc.denominations = acc.denominations || {};
    const counts = denominations || {};
    DENOMINATIONS.forEach(d => {
      const currentQty = Math.max(0, Math.floor(Number(acc.denominations[d.key]) || 0));
      const txQty = Math.max(0, Math.floor(Number(counts[d.key]) || 0));
      const nextQty = Math.max(0, currentQty + sign * txQty);
      if (nextQty > 0) {
        acc.denominations[d.key] = nextQty;
      } else {
        delete acc.denominations[d.key];
      }
    });
    acc.balance = sumDenominations(acc.denominations);
  } else {
    const currentBal = Number(acc.balance) || 0;
    const amt = Number(amount) || 0;
    acc.balance = Math.round((currentBal + sign * amt) * 100) / 100;
  }
}

function recalculateTotalAfterSeries() {
  const asc = [...txHistory]
    .filter(e => !Number.isNaN(new Date(e.timestamp).getTime()))
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  if (asc.length === 0) return;

  let running = getSpendableTotal();
  const mapAfter = new Map();
  for (let i = asc.length - 1; i >= 0; i--) {
    const e = asc[i];
    mapAfter.set(e.id, Math.round(running * 100) / 100);
    const delta = e.action === "deposit" ? Number(e.amount) || 0 : -(Number(e.amount) || 0);
    running = Math.round((running - delta) * 100) / 100;
  }

  txHistory.forEach(entry => {
    if (mapAfter.has(entry.id)) {
      entry.totalAfter = mapAfter.get(entry.id);
    }
  });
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
      accountId: typeof entry.accountId === "string" ? entry.accountId : null,
      action: entry.action === "withdraw" ? "withdraw" : "deposit",
      note: String(entry.note || "").trim(),
      accountName: String(entry.accountName || "Wallet"),
      accountType: entry.accountType === "cash" ? "cash" : "cashless",
      amount: Math.max(0, Number(entry.amount) || 0),
      totalAfter: Number.isFinite(Number(entry.totalAfter)) ? Number(entry.totalAfter) : null,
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
    accountId: acc.id,
    action: action === "withdraw" ? "withdraw" : "deposit",
    note: String(note || "").trim(),
    accountName: acc.name,
    accountType: acc.type,
    amount: Math.round(Number(amount) * 100) / 100,
    totalAfter: getSpendableTotal(),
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

function formatFullTxDate(isoStr) {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("en-PH", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function formatShortDate(isoStr) {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-PH", { month: "short", day: "2-digit" });
}

// Compute running balance series sorted chronologically (oldest -> newest)
function getChronologicalPoints() {
  const asc = [...txHistory]
    .filter(e => !Number.isNaN(new Date(e.timestamp).getTime()))
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  if (asc.length === 0) return [];

  let fallbackRunning = getSpendableTotal();
  const points = new Array(asc.length);
  for (let i = asc.length - 1; i >= 0; i--) {
    const e = asc[i];
    if (e.totalAfter !== null && Number.isFinite(e.totalAfter)) {
      points[i] = { ...e, value: e.totalAfter, date: new Date(e.timestamp), globalIndex: i };
      const delta = e.action === "deposit" ? e.amount : -e.amount;
      fallbackRunning = e.totalAfter - delta;
    } else {
      points[i] = { ...e, value: Math.round(fallbackRunning * 100) / 100, date: new Date(e.timestamp), globalIndex: i };
      const delta = e.action === "deposit" ? e.amount : -e.amount;
      fallbackRunning -= delta;
    }
  }
  return points;
}

function clampChartView(totalCount) {
  chartZoom = Math.max(1, Math.min(12, chartZoom));
  if (totalCount <= 1 || chartZoom <= 1) {
    chartZoom = 1;
    chartCenter = 0.5;
    return;
  }
  const halfSpan = 0.5 / chartZoom;
  chartCenter = Math.max(halfSpan, Math.min(1 - halfSpan, chartCenter));
}

function renderInspector(point) {
  if (!txChartInspectorEl) return;
  if (!point) {
    txChartInspectorEl.classList.add("hidden");
    txChartInspectorEl.innerHTML = "";
    if (txChartSelectionLabel) {
      txChartSelectionLabel.textContent = "CLICK OR DRAG POINT FOR DETAILS";
    }
    return;
  }

  const isDeposit = point.action === "deposit";
  const sign = isDeposit ? "+" : "−";
  const denomText = point.accountType === "cash" ? formatDenomSummary(point.denominations) : "";

  if (txChartSelectionLabel) {
    txChartSelectionLabel.textContent = `SELECTED: ${point.accountName} (${sign}${formatPHP(point.amount)})`;
  }

  txChartInspectorEl.classList.remove("hidden");
  txChartInspectorEl.innerHTML = `
    <div class="chart-inspector-top">
      <span>
        <strong style="color:${isDeposit ? "var(--success)" : "var(--error)"}">${isDeposit ? "DEPOSIT" : "WITHDRAWAL"} ${sign}${formatPHP(point.amount)}</strong>
        · Wallet: <strong>${escapeHtml(point.accountName)}</strong> (${escapeHtml(point.accountType.toUpperCase())})
      </span>
      <span>Balance: <strong>${formatPHP(point.value)}</strong></span>
    </div>
    <div class="chart-inspector-detail">
      Date: ${escapeHtml(formatFullTxDate(point.timestamp))}
      ${point.note ? ` · Note: "${escapeHtml(point.note)}"` : ""}
      ${denomText ? ` · Breakdown: ${escapeHtml(denomText)}` : ""}
    </div>
  `;
}

function renderChart() {
  if (!txChartCanvas) return;
  const rect = txChartCanvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(240, rect.width || 400);
  const height = Math.max(150, rect.height || 210);
  txChartCanvas.width = Math.round(width * dpr);
  txChartCanvas.height = Math.round(height * dpr);

  const ctx = txChartCanvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  renderedPointCoords = [];
  const allPoints = getChronologicalPoints();

  if (allPoints.length === 0) {
    txChartEmptyEl.classList.remove("hidden");
    txChartLeftLabel.textContent = "FIRST TX: —";
    txChartRightLabel.textContent = "LATEST: —";
    renderInspector(null);
    return;
  }

  txChartEmptyEl.classList.add("hidden");
  clampChartView(allPoints.length);

  const span = 1 / chartZoom;
  const startNorm = allPoints.length === 1 ? 0 : Math.max(0, Math.min(1 - span, chartCenter - span / 2));
  const endNorm = allPoints.length === 1 ? 1 : startNorm + span;

  const visiblePoints = allPoints.length === 1
    ? allPoints.map(p => ({ ...p, normX: 0.5 }))
    : allPoints
        .map((p, idx) => ({ ...p, normX: idx / (allPoints.length - 1) }))
        .filter(p => p.normX >= startNorm - 0.02 && p.normX <= endNorm + 0.02);

  const firstVis = visiblePoints[0] || allPoints[0];
  const lastVis = visiblePoints[visiblePoints.length - 1] || allPoints[allPoints.length - 1];

  txChartLeftLabel.textContent = `START: ${formatShortDate(firstVis.timestamp)} (${formatPHP(firstVis.value)})`;
  txChartRightLabel.textContent = `END: ${formatShortDate(lastVis.timestamp)} (${formatPHP(lastVis.value)}) · ${Math.round(chartZoom * 100)}%`;

  const padLeft = 12;
  const padRight = 12;
  const padTop = 20;
  const padBottom = 20;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const vals = visiblePoints.map(p => p.value);
  let minVal = Math.min(...vals);
  let maxVal = Math.max(...vals);
  if (minVal === maxVal) {
    minVal = Math.max(0, minVal - 100);
    maxVal = maxVal + 100;
  } else {
    const buffer = (maxVal - minVal) * 0.12;
    minVal = Math.max(0, minVal - buffer);
    maxVal = maxVal + buffer;
  }

  const getXFromNorm = normX => {
    if (allPoints.length === 1) return padLeft + plotW / 2;
    const rel = (normX - startNorm) / Math.max(0.0001, endNorm - startNorm);
    return padLeft + rel * plotW;
  };

  const getY = val => padTop + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

  // Horizontal reference gridlines
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const y = padTop + (i / 3) * plotH;
    ctx.beginPath();
    ctx.moveTo(padLeft, y);
    ctx.lineTo(width - padRight, y);
    ctx.stroke();
  }

  // Min / max value labels
  ctx.fillStyle = "rgba(162, 162, 173, 0.78)";
  ctx.font = '10px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText(formatPHP(maxVal), padLeft + 2, padTop - 6);
  ctx.fillText(formatPHP(minVal), padLeft + 2, height - 5);

  // Trend line segments across visible points
  ctx.lineWidth = 2.2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  for (let i = 0; i < visiblePoints.length - 1; i++) {
    const p1 = visiblePoints[i];
    const p2 = visiblePoints[i + 1];
    const isUp = p2.value >= p1.value;
    ctx.strokeStyle = isUp ? "rgba(126, 226, 184, 0.92)" : "rgba(255, 123, 138, 0.92)";
    ctx.beginPath();
    ctx.moveTo(getXFromNorm(p1.normX), getY(p1.value));
    ctx.lineTo(getXFromNorm(p2.normX), getY(p2.value));
    ctx.stroke();
  }

  // Point markers & hit targets
  visiblePoints.forEach(p => {
    const x = getXFromNorm(p.normX);
    const y = getY(p.value);
    const isSelected = selectedPointId === p.id;
    const isDeposit = p.action === "deposit";

    if (isSelected) {
      ctx.strokeStyle = "rgba(146, 146, 240, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = isDeposit ? "#7ee2b8" : "#ff7b8a";
    ctx.beginPath();
    ctx.arc(x, y, isSelected ? 5 : 3.6, 0, Math.PI * 2);
    ctx.fill();

    renderedPointCoords.push({ point: p, x, y });
  });

  if (selectedPointId) {
    const activePoint = allPoints.find(p => p.id === selectedPointId) || null;
    renderInspector(activePoint);
  }
}

function findClosestPoint(clientX, clientY) {
  if (!txChartCanvas || renderedPointCoords.length === 0) return null;
  const rect = txChartCanvas.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;

  let best = null;
  let bestDist = 18; // px hit radius
  for (const item of renderedPointCoords) {
    const dx = item.x - px;
    const dy = item.y - py;
    const dist = Math.hypot(dx, dy);
    if (dist <= bestDist) {
      bestDist = dist;
      best = item;
    }
  }
  return best;
}

function showPointTooltip(hit) {
  if (!txChartTooltipEl || !chartCanvasWrap) return;
  if (!hit) {
    txChartTooltipEl.classList.add("hidden");
    return;
  }

  const p = hit.point;
  const sign = p.action === "deposit" ? "+" : "−";
  const denomText = p.accountType === "cash" ? formatDenomSummary(p.denominations) : "";

  txChartTooltipEl.innerHTML = `
    <div><strong>${p.action === "deposit" ? "DEPOSIT" : "WITHDRAWAL"} ${sign}${formatPHP(p.amount)}</strong> · ${escapeHtml(p.accountName)} (${escapeHtml(p.accountType)})</div>
    <div>Balance: <strong>${formatPHP(p.value)}</strong> · ${escapeHtml(formatTxTimestamp(p.timestamp))}</div>
    ${p.note ? `<div style="color:var(--accent-light)">Note: ${escapeHtml(p.note)}</div>` : ""}
    ${denomText ? `<div style="color:var(--muted)">${escapeHtml(denomText)}</div>` : ""}
  `;
  txChartTooltipEl.classList.remove("hidden");

  const wrapRect = chartCanvasWrap.getBoundingClientRect();
  const tipW = txChartTooltipEl.offsetWidth || 180;
  const tipH = txChartTooltipEl.offsetHeight || 56;
  const left = Math.max(8, Math.min(wrapRect.width - tipW - 8, hit.x - tipW / 2));
  const top = hit.y - tipH - 10 < 8 ? Math.min(wrapRect.height - tipH - 8, hit.y + 12) : hit.y - tipH - 10;

  txChartTooltipEl.style.left = `${left}px`;
  txChartTooltipEl.style.top = `${top}px`;
}

function renderHistory() {
  txHistoryCountEl.textContent = txHistory.length;
  syncUndoRedoButtons();

  if (txHistory.length === 0) {
    txHistoryListEl.innerHTML = `<div class="empty-state">No deposits or withdrawals logged yet. Use Quick Adjust above to record one.</div>`;
    selectedPointId = null;
    renderChart();
    return;
  }

  txHistoryListEl.innerHTML = txHistory.map(entry => {
    const isDeposit = entry.action === "deposit";
    const signPrefix = isDeposit ? "+" : "−";
    const denomText = entry.accountType === "cash" ? formatDenomSummary(entry.denominations) : "";
    const isConfirmingRemove = pendingRemoveTxId === entry.id;

    return `
      <div class="history-item" data-tx-id="${entry.id}">
        <div class="history-main">
          <div class="history-top">
            <span class="history-badge ${entry.action}">${isDeposit ? "DEPOSIT" : "WITHDRAWAL"}</span>
            <span class="history-wallet">${escapeHtml(entry.accountName)}</span>
          </div>
          ${entry.note ? `<div class="history-label">${escapeHtml(entry.note)}</div>` : ""}
          <div class="history-meta">${escapeHtml(entry.accountType.toUpperCase())} · ${escapeHtml(formatTxTimestamp(entry.timestamp))}</div>
          ${denomText ? `<div class="history-denoms">${escapeHtml(denomText)}</div>` : ""}
          ${isConfirmingRemove ? `
            <div class="history-remove-confirm">
              <span>Are you sure you want to remove this transaction?</span>
              <div class="confirm-actions">
                <button type="button" class="confirm-btn danger" data-tx-action="confirm-remove">Yes, Remove</button>
                <button type="button" class="confirm-btn" data-tx-action="cancel-remove">Cancel</button>
              </div>
            </div>
          ` : ""}
        </div>
        <div class="history-side">
          <div class="history-amount ${entry.action}">${signPrefix}${formatPHP(entry.amount)}</div>
          <div class="history-item-actions">
            <button type="button" class="tx-row-btn" data-tx-action="edit" title="Edit transaction">Edit</button>
            <button type="button" class="tx-row-btn remove" data-tx-action="prompt-remove" title="Remove transaction">Remove</button>
          </div>
        </div>
      </div>
    `;
  }).join("");

  renderChart();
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

  if (accounts.length === 0) {
    accountListEl.innerHTML = `<div class="empty-state">No wallets added yet. Add a cash or cashless account above.</div>`;
  } else {
    accountListEl.innerHTML = accounts.map(acc => {
      const activeInTotal = isIncludedInTotal(acc);
      const amountVal = acc.type === "cash" && acc.denominations
        ? sumDenominations(acc.denominations)
        : Number(acc.balance) || 0;

      return `
        <div class="account-item ${activeInTotal ? "" : "excluded"}" data-id="${acc.id}" draggable="true">
          <span class="drag-handle" title="Drag to reorder" aria-label="Drag handle">⋮⋮</span>

          <div class="account-body">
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

          <span class="drag-handle" title="Drag to reorder" aria-label="Drag handle">⋮⋮</span>
        </div>
      `;
    }).join("");
  }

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

      // List each bill/bills or coin/coins denomination on cash accounts
      if (acc.type === "cash" && acc.denominations) {
        DENOMINATIONS.forEach(d => {
          const qty = Math.max(0, Math.floor(Number(acc.denominations[d.key]) || 0));
          if (qty > 0) {
            const lineTotal = (qty * Math.round(d.value * 100)) / 100;
            const kindTag = d.value >= 50
              ? (qty === 1 ? "bill" : "bills")
              : (qty === 1 ? "coin" : "coins");
            rowsHtml.push(`
              <div class="receipt-item-row denom-line ${countsInTotal ? "" : "excluded"}">
                <span>${getDenomReceiptLabel(d, qty)}</span>
                <span class="receipt-item-type">${kindTag}</span>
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

// Drag-and-drop wallet reordering
accountListEl.addEventListener("dragstart", e => {
  const item = e.target.closest(".account-item");
  if (!item) return;
  draggedAccountId = item.dataset.id;
  item.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", draggedAccountId);
});

accountListEl.addEventListener("dragend", () => {
  draggedAccountId = null;
  accountListEl.querySelectorAll(".account-item").forEach(el => {
    el.classList.remove("dragging", "drag-over");
  });
});

accountListEl.addEventListener("dragover", e => {
  e.preventDefault();
  const target = e.target.closest(".account-item");
  if (!target || target.dataset.id === draggedAccountId) return;
  accountListEl.querySelectorAll(".account-item").forEach(el => {
    el.classList.toggle("drag-over", el === target);
  });
  e.dataTransfer.dropEffect = "move";
});

accountListEl.addEventListener("dragleave", e => {
  const target = e.target.closest(".account-item");
  if (target) target.classList.remove("drag-over");
});

accountListEl.addEventListener("drop", e => {
  e.preventDefault();
  const target = e.target.closest(".account-item");
  if (!target || !draggedAccountId || target.dataset.id === draggedAccountId) return;

  const fromIdx = accounts.findIndex(a => a.id === draggedAccountId);
  const toIdx = accounts.findIndex(a => a.id === target.dataset.id);
  if (fromIdx === -1 || toIdx === -1) return;

  const [moved] = accounts.splice(fromIdx, 1);
  accounts.splice(toIdx, 0, moved);
  draggedAccountId = null;
  render();
});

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

walletSelect.addEventListener("change", () => {
  if (walletSelect.value === "Other") {
    customNameField.classList.remove("hidden");
  } else {
    customNameField.classList.add("hidden");
  }
});

denomGridEl.addEventListener("input", updateComputedCashPreview);

clearDenomsBtn.addEventListener("click", () => {
  denomGridEl.querySelectorAll(".denom-input").forEach(input => {
    input.value = "";
  });
  updateComputedCashPreview();
});

// Add account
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

// Edit account handlers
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

    pushUndoSnapshot();
    hideClearLogConfirm();
    pendingRemoveTxId = null;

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

    pushUndoSnapshot();
    hideClearLogConfirm();
    pendingRemoveTxId = null;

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

// Undo / Redo transaction history operations
undoTxBtn.addEventListener("click", () => {
  if (undoStack.length === 0) return;
  redoStack.push({
    accounts: cloneAccounts(accounts),
    txHistory: cloneHistory(txHistory)
  });
  const prev = undoStack.pop();
  accounts = prev.accounts;
  txHistory = prev.txHistory;
  pendingRemoveTxId = null;
  hideClearLogConfirm();
  closeEditTransaction();
  saveHistory();
  syncUndoRedoButtons();
  render();
  renderHistory();
});

redoTxBtn.addEventListener("click", () => {
  if (redoStack.length === 0) return;
  undoStack.push({
    accounts: cloneAccounts(accounts),
    txHistory: cloneHistory(txHistory)
  });
  const next = redoStack.pop();
  accounts = next.accounts;
  txHistory = next.txHistory;
  pendingRemoveTxId = null;
  hideClearLogConfirm();
  closeEditTransaction();
  saveHistory();
  syncUndoRedoButtons();
  render();
  renderHistory();
});

// Transaction row actions: Edit or Remove with "Are you sure?" prompt
txHistoryListEl.addEventListener("click", e => {
  const actionBtn = e.target.closest("[data-tx-action]");
  if (!actionBtn) return;
  const item = e.target.closest(".history-item");
  if (!item) return;
  const txId = item.dataset.txId;
  const entry = txHistory.find(t => t.id === txId);
  if (!entry) return;

  const txAction = actionBtn.dataset.txAction;

  if (txAction === "edit") {
    openEditTransaction(entry);
  } else if (txAction === "prompt-remove") {
    pendingRemoveTxId = txId;
    renderHistory();
  } else if (txAction === "cancel-remove") {
    pendingRemoveTxId = null;
    renderHistory();
  } else if (txAction === "confirm-remove") {
    pushUndoSnapshot();
    if (editingTxId === txId) closeEditTransaction();
    if (selectedPointId === txId) selectedPointId = null;

    const targetAcc = accounts.find(a => a.id === entry.accountId)
      || accounts.find(a => a.name === entry.accountName && a.type === entry.accountType);

    if (targetAcc) {
      revertTxEffectOnAccount(targetAcc, entry);
    }

    txHistory = txHistory.filter(t => t.id !== txId);
    pendingRemoveTxId = null;
    recalculateTotalAfterSeries();
    saveHistory();
    render();
    renderHistory();
  }
});

// Edit transaction form handlers
editTxActionButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    selectedEditTxAction = btn.dataset.editTxAction;
    syncEditTxActionButtons();
    editTxValidationEl.textContent = "";
  });
});

editTxDenomGridEl.addEventListener("input", updateComputedEditTxPreview);

clearEditTxDenomsBtn.addEventListener("click", () => {
  editTxDenomGridEl.querySelectorAll(".edit-tx-denom-input").forEach(input => {
    input.value = "";
  });
  updateComputedEditTxPreview();
});

cancelEditTxBtn.addEventListener("click", closeEditTransaction);

editTxForm.addEventListener("submit", e => {
  e.preventDefault();
  if (!editingTxId) return;

  const entry = txHistory.find(t => t.id === editingTxId);
  if (!entry) {
    closeEditTransaction();
    return;
  }

  const nextNote = editTxNameInput.value.trim();
  const targetAcc = accounts.find(a => a.id === entry.accountId)
    || accounts.find(a => a.name === entry.accountName && a.type === entry.accountType);

  if (entry.accountType === "cash") {
    const nextCounts = getEditTxDenomCounts();
    const nextAmount = sumDenominations(nextCounts);

    if (nextAmount <= 0) {
      editTxValidationEl.textContent = "Enter at least one bill or coin count above zero.";
      return;
    }

    const trialAccounts = cloneAccounts(accounts);
    const trialAcc = trialAccounts.find(a => a.id === entry.accountId)
      || trialAccounts.find(a => a.name === entry.accountName && a.type === entry.accountType);

    if (trialAcc) {
      revertTxEffectOnAccount(trialAcc, entry);
      if (selectedEditTxAction === "withdraw") {
        trialAcc.denominations = trialAcc.denominations || {};
        for (const d of DENOMINATIONS) {
          const curQty = Math.max(0, Math.floor(Number(trialAcc.denominations[d.key]) || 0));
          const wQty = Math.max(0, Math.floor(Number(nextCounts[d.key]) || 0));
          if (wQty > curQty) {
            editTxValidationEl.textContent = `Not enough ${d.label} in ${trialAcc.name} (have ${curQty}, tried ${wQty}).`;
            return;
          }
        }
      }
    }

    pushUndoSnapshot();
    if (targetAcc) {
      revertTxEffectOnAccount(targetAcc, entry);
      applyTxEffectToAccount(targetAcc, selectedEditTxAction, nextAmount, nextCounts);
    }

    entry.action = selectedEditTxAction;
    entry.note = nextNote;
    entry.amount = Math.round(nextAmount * 100) / 100;
    entry.denominations = nextCounts;
  } else {
    const nextAmount = Number(editTxAmountInput.value);
    if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
      editTxValidationEl.textContent = "Please enter an amount greater than zero.";
      return;
    }

    const trialAccounts = cloneAccounts(accounts);
    const trialAcc = trialAccounts.find(a => a.id === entry.accountId)
      || trialAccounts.find(a => a.name === entry.accountName && a.type === entry.accountType);

    if (trialAcc) {
      revertTxEffectOnAccount(trialAcc, entry);
      const sign = selectedEditTxAction === "deposit" ? 1 : -1;
      const afterBal = Math.round(((Number(trialAcc.balance) || 0) + sign * nextAmount) * 100) / 100;
      if (afterBal < 0) {
        editTxValidationEl.textContent = `Withdrawal exceeds ${trialAcc.name} balance (${formatPHP(trialAcc.balance)}).`;
        return;
      }
    }

    pushUndoSnapshot();
    if (targetAcc) {
      revertTxEffectOnAccount(targetAcc, entry);
      applyTxEffectToAccount(targetAcc, selectedEditTxAction, nextAmount, null);
    }

    entry.action = selectedEditTxAction;
    entry.note = nextNote;
    entry.amount = Math.round(nextAmount * 100) / 100;
    entry.denominations = null;
  }

  recalculateTotalAfterSeries();
  saveHistory();
  closeEditTransaction();
  render();
  renderHistory();
});

// Clear log with "Are you sure?" confirmation prompt
clearHistoryBtn.addEventListener("click", () => {
  if (txHistory.length === 0) return;
  clearLogConfirmBar.classList.toggle("hidden");
});

cancelClearLogBtn.addEventListener("click", () => {
  hideClearLogConfirm();
});

confirmClearLogBtn.addEventListener("click", () => {
  if (txHistory.length === 0) {
    hideClearLogConfirm();
    return;
  }
  pushUndoSnapshot();
  closeEditTransaction();
  pendingRemoveTxId = null;
  selectedPointId = null;
  txHistory = [];
  saveHistory();
  hideClearLogConfirm();
  renderHistory();
});

// Graph zoom, pan, hover tooltip, point click, and separate-window expand
chartZoomInBtn.addEventListener("click", () => {
  chartZoom = Math.min(12, Number((chartZoom * 1.35).toFixed(2)));
  renderChart();
});

chartZoomOutBtn.addEventListener("click", () => {
  chartZoom = Math.max(1, Number((chartZoom / 1.35).toFixed(2)));
  renderChart();
});

chartResetViewBtn.addEventListener("click", () => {
  chartZoom = 1;
  chartCenter = 0.5;
  selectedPointId = null;
  showPointTooltip(null);
  renderChart();
});

function setExpandedGraphWindow(expand) {
  isChartExpandedWindow = expand;
  if (expand) {
    chartModalMount.appendChild(chartCardEl);
    chartWindowModal.classList.remove("hidden");
    chartExpandBtn.textContent = "⤡ Dock";
    chartExpandBtn.title = "Dock graph back into panel";
  } else {
    chartMountSlot.appendChild(chartCardEl);
    chartWindowModal.classList.add("hidden");
    chartExpandBtn.textContent = "⤢ Expand";
    chartExpandBtn.title = "Open in separate window";
  }
  requestAnimationFrame(renderChart);
}

chartExpandBtn.addEventListener("click", () => {
  setExpandedGraphWindow(!isChartExpandedWindow);
});

closeChartWindowBtn.addEventListener("click", () => {
  setExpandedGraphWindow(false);
});

chartWindowModal.addEventListener("click", e => {
  if (e.target === chartWindowModal) {
    setExpandedGraphWindow(false);
  }
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && isChartExpandedWindow) {
    setExpandedGraphWindow(false);
  }
});

txChartCanvas.addEventListener("wheel", e => {
  if (getChronologicalPoints().length === 0) return;
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
  chartZoom = Math.max(1, Math.min(12, Number((chartZoom * factor).toFixed(2))));
  renderChart();
}, { passive: false });

txChartCanvas.addEventListener("pointerdown", e => {
  if (getChronologicalPoints().length === 0) return;
  isPanningChart = true;
  didDragChart = false;
  panStartX = e.clientX;
  panStartCenter = chartCenter;
  chartCanvasWrap.classList.add("is-panning");
  txChartCanvas.setPointerCapture(e.pointerId);
});

txChartCanvas.addEventListener("pointermove", e => {
  if (isPanningChart) {
    const dx = e.clientX - panStartX;
    if (Math.abs(dx) > 3) {
      didDragChart = true;
      showPointTooltip(null);
    }
    if (chartZoom > 1) {
      const plotW = Math.max(100, txChartCanvas.getBoundingClientRect().width - 24);
      const normDelta = -(dx / plotW) / chartZoom;
      chartCenter = panStartCenter + normDelta;
      renderChart();
    }
    return;
  }

  const hit = findClosestPoint(e.clientX, e.clientY);
  showPointTooltip(hit);
});

function finishChartPointer(e) {
  if (!isPanningChart) return;
  isPanningChart = false;
  chartCanvasWrap.classList.remove("is-panning");
  if (txChartCanvas.hasPointerCapture(e.pointerId)) {
    txChartCanvas.releasePointerCapture(e.pointerId);
  }

  if (!didDragChart) {
    const hit = findClosestPoint(e.clientX, e.clientY);
    if (hit) {
      selectedPointId = selectedPointId === hit.point.id ? null : hit.point.id;
      showPointTooltip(hit);
      renderChart();
    }
  }
}

txChartCanvas.addEventListener("pointerup", finishChartPointer);
txChartCanvas.addEventListener("pointercancel", finishChartPointer);
txChartCanvas.addEventListener("pointerleave", () => {
  if (!isPanningChart) showPointTooltip(null);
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
    undoStack = [];
    redoStack = [];
    pendingRemoveTxId = null;
    selectedPointId = null;
    chartZoom = 1;
    chartCenter = 0.5;
    hideClearLogConfirm();
    closeEditAccount();
    closeEditTransaction();
    recalculateTotalAfterSeries();
    saveHistory();
    syncUndoRedoButtons();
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
  hideClearLogConfirm();
  closeEditAccount();
  closeEditTransaction();
  pendingRemoveTxId = null;
  selectedPointId = null;
  chartZoom = 1;
  chartCenter = 0.5;
  accounts = [];
  txHistory = [];
  undoStack = [];
  redoStack = [];
  saveHistory();
  syncUndoRedoButtons();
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

window.addEventListener("resize", renderChart);

buildDenomInputs();
buildTxDenomInputs();
buildEditTxDenomInputs();
updateComputedCashPreview();
updateComputedTxPreview();
updateDate();
syncUndoRedoButtons();
render();
renderHistory();