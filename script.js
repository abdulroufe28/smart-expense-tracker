/* ==========================================================================
   Paisa — Personal finance
   Vanilla JS application logic
   ========================================================================== */

(function () {
  "use strict";

  /* ---------------------------------------------------------------------
     Constants & state
     --------------------------------------------------------------------- */

  const STORAGE_KEY = "ledger.transactions.v1";
  const BUDGET_STORAGE_KEY = "paisa.monthlyBudgets.v1";
  const DISPLAY_CURRENCY_KEY = "paisa.displayCurrency.v1";
  const THEME_STORAGE_KEY = "paisa.theme.v1";
  const CURRENCIES = ["USD", "INR"];

  const CATEGORIES = [
    { id: "food", label: "Food", color: "#c2410c" },
    { id: "travel", label: "Travel", color: "#0369a1" },
    { id: "shopping", label: "Shopping", color: "#7e22ce" },
    { id: "bills", label: "Bills", color: "#b45309" },
    { id: "education", label: "Education", color: "#0f766e" },
    { id: "entertainment", label: "Entertainment", color: "#be185d" },
    { id: "health", label: "Health", color: "#059669" },
    { id: "salary", label: "Salary", color: "#15803d" },
    { id: "freelance", label: "Freelance", color: "#0284c7" },
    { id: "investments", label: "Investments", color: "#16a34a" },
    { id: "gift", label: "Gift / Refund", color: "#9333ea" },
    { id: "other", label: "Other", color: "#475569" },
  ];

  const currencyFormatters = {
    USD: new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }),
    INR: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }),
  };

  const dateFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  let transactions = [];
  let monthlyBudgets = { USD: 0, INR: 0 };
  let selectedCurrency = "USD";
  let selectedTimeframe = "all";
  let storageReady = false;
  let pendingDeleteId = null;
  let lastDeletedTransaction = null;
  let editingId = null;
  let currentFormType = "expense";

  /* ---------------------------------------------------------------------
     DOM references
     --------------------------------------------------------------------- */

  const els = {
    // stats
    totalBalance: document.getElementById("totalBalance"),
    balanceMeta: document.getElementById("balanceMeta"),
    totalIncome: document.getElementById("totalIncome"),
    incomeMeta: document.getElementById("incomeMeta"),
    totalExpenses: document.getElementById("totalExpenses"),
    expenseMeta: document.getElementById("expenseMeta"),
    totalCount: document.getElementById("totalCount"),
    totalCountMeta: document.getElementById("totalCountMeta"),
    timeframeAllBtn: document.getElementById("timeframeAllBtn"),
    timeframeMonthBtn: document.getElementById("timeframeMonthBtn"),
    currencyInrBtn: document.getElementById("currencyInrBtn"),
    currencyUsdBtn: document.getElementById("currencyUsdBtn"),
    themeToggleBtn: document.getElementById("themeToggleBtn"),
    themeToggleLabel: document.getElementById("themeToggleLabel"),
    mobileThemeBtn: document.getElementById("mobileThemeBtn"),

    // insights
    categoryBreakdown: document.getElementById("categoryBreakdown"),
    categoryEmpty: document.getElementById("categoryEmpty"),
    monthlyChart: document.getElementById("monthlyChart"),
    monthlyEmpty: document.getElementById("monthlyEmpty"),
    budgetOverview: document.getElementById("budgetOverview"),
    budgetForm: document.getElementById("budgetForm"),
    budgetInput: document.getElementById("budgetInput"),
    budgetInputLabel: document.getElementById("budgetInputLabel"),

    // toolbar
    searchInput: document.getElementById("searchInput"),
    typeFilter: document.getElementById("typeFilter"),
    currencyFilter: document.getElementById("currencyFilter"),
    categoryFilter: document.getElementById("categoryFilter"),
    monthFilter: document.getElementById("monthFilter"),
    sortSelect: document.getElementById("sortSelect"),

    // table / cards
    txTable: document.getElementById("txTable"),
    txTableBody: document.getElementById("txTableBody"),
    txCards: document.getElementById("txCards"),
    emptyState: document.getElementById("emptyState"),
    noResultsState: document.getElementById("noResultsState"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    importJsonBtn: document.getElementById("importJsonBtn"),
    importJsonInput: document.getElementById("importJsonInput"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    exportJsonBtn: document.getElementById("exportJsonBtn"),

    // add-transaction triggers
    sidebarAddBtn: document.getElementById("sidebarAddBtn"),
    desktopAddBtn: document.getElementById("desktopAddBtn"),
    mobileAddBtn: document.getElementById("mobileAddBtn"),
    emptyAddBtn: document.getElementById("emptyAddBtn"),

    // modal
    modalScrim: document.getElementById("modalScrim"),
    modalTitle: document.getElementById("modalTitle"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    cancelBtn: document.getElementById("cancelBtn"),
    txForm: document.getElementById("txForm"),
    expenseTypeBtn: document.getElementById("expenseTypeBtn"),
    incomeTypeBtn: document.getElementById("incomeTypeBtn"),
    amountInput: document.getElementById("amountInput"),
    currencySymbol: document.getElementById("currencySymbol"),
    amountError: document.getElementById("amountError"),
    dateInput: document.getElementById("dateInput"),
    dateError: document.getElementById("dateError"),
    categorySelect: document.getElementById("categorySelect"),
    categoryError: document.getElementById("categoryError"),
    currencySelect: document.getElementById("currencySelect"),
    descriptionInput: document.getElementById("descriptionInput"),
    descriptionError: document.getElementById("descriptionError"),
    submitBtn: document.getElementById("submitBtn"),

    // delete confirm
    confirmScrim: document.getElementById("confirmScrim"),
    confirmDescription: document.getElementById("confirmDescription"),
    cancelDeleteBtn: document.getElementById("cancelDeleteBtn"),
    confirmDeleteBtn: document.getElementById("confirmDeleteBtn"),

    // sidebar / mobile nav
    sidebar: document.getElementById("sidebar"),
    sidebarScrim: document.getElementById("sidebarScrim"),
    menuToggle: document.getElementById("menuToggle"),

    todayLabel: document.getElementById("todayLabel"),
    toast: document.getElementById("toast"),
    toastMessage: document.getElementById("toastMessage"),
    toastUndoBtn: document.getElementById("toastUndoBtn"),
  };

  /* ---------------------------------------------------------------------
     Storage
     --------------------------------------------------------------------- */

  function loadTransactions() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const saved = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(saved) || !saved.every(isTransactionRecord)) {
        throw new Error("Saved transaction data has an unexpected format.");
      }
      transactions = saved;
      storageReady = true;
    } catch (err) {
      console.error("Could not read saved transactions:", err);
      transactions = [];
      storageReady = false;
      showToast("Saved data could not be read. Changes are disabled to protect it.");
    }
  }

  function isTransactionRecord(value) {
    return (
      value !== null &&
      typeof value === "object" &&
      typeof value.id === "string" &&
      (value.type === "income" || value.type === "expense") &&
      typeof value.description === "string" &&
      Number.isFinite(value.amount) &&
      value.amount >= 0 &&
      Number.isSafeInteger(toCents(value.amount)) &&
      isValidISODate(value.date) &&
      typeof value.category === "string" &&
      (value.currency === undefined || CURRENCIES.includes(value.currency)) &&
      Number.isFinite(value.createdAt)
    );
  }

  function loadMonthlyBudgets() {
    try {
      const raw = localStorage.getItem(BUDGET_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (
          !saved ||
          typeof saved !== "object" ||
          !CURRENCIES.every((currency) =>
            Number.isFinite(saved[currency]) &&
            saved[currency] >= 0 &&
            Number.isSafeInteger(toCents(saved[currency]))
          )
        ) {
          throw new Error("Saved monthly budgets have an unexpected format.");
        }
        monthlyBudgets = { USD: saved.USD, INR: saved.INR };
      }
    } catch (err) {
      console.error("Could not read saved monthly budgets:", err);
      showToast("Saved budgets could not be read.");
    }
    updateBudgetInput();
  }

  function loadDisplayCurrency() {
    selectedCurrency = "INR";
    try {
      const saved = localStorage.getItem(DISPLAY_CURRENCY_KEY);
      if (saved && CURRENCIES.includes(saved)) selectedCurrency = saved;
    } catch (err) {
      console.error("Could not read the display currency preference:", err);
      showToast("Currency preference could not be read; showing INR.");
    }
    syncCurrencyButtons();
    els.currencyFilter.value = selectedCurrency;
  }

  function syncCurrencyButtons() {
    els.currencyInrBtn.classList.toggle("is-active", selectedCurrency === "INR");
    els.currencyUsdBtn.classList.toggle("is-active", selectedCurrency === "USD");
    els.currencyInrBtn.setAttribute("aria-pressed", String(selectedCurrency === "INR"));
    els.currencyUsdBtn.setAttribute("aria-pressed", String(selectedCurrency === "USD"));
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    const themeMeta = document.getElementById("themeColorMeta");
    if (themeMeta) {
      themeMeta.setAttribute("content", isDark ? "#090e1a" : "#0f766e");
    }
    if (els.themeToggleLabel) {
      els.themeToggleLabel.textContent = isDark ? "Light mode" : "Dark mode";
    }
  }

  function loadTheme() {
    let theme = "light";
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        theme = saved;
      } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        theme = "dark";
      }
    } catch (err) {
      console.error("Could not read theme preference:", err);
    }
    applyTheme(theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch (err) {
      console.error("Could not save theme preference:", err);
    }
  }

  function updateBudgetInput() {
    els.budgetInputLabel.textContent = `${selectedCurrency} monthly limit`;
    els.budgetInput.value = monthlyBudgets[selectedCurrency] || "";
  }

  function saveTransactions(nextTransactions) {
    if (!storageReady) return false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTransactions));
      return true;
    } catch (err) {
      console.error("Could not save transactions:", err);
      showToast("Couldn't save — your browser storage may be full.");
      return false;
    }
  }

  /* ---------------------------------------------------------------------
     Helpers
     --------------------------------------------------------------------- */

  function getCategory(id) {
    return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
  }

  function getCurrency(transaction) {
    return transaction.currency || "USD";
  }

  function toCents(amount) {
    return Math.round(amount * 100);
  }

  function formatMoney(amount, currency) {
    return currencyFormatters[currency].format(amount);
  }

  function toISODate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function isValidISODate(isoDate) {
    if (typeof isoDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return false;
    const [y, m, d] = isoDate.split("-").map(Number);
    const parsed = new Date(y, m - 1, d);
    return (
      parsed.getFullYear() === y &&
      parsed.getMonth() === m - 1 &&
      parsed.getDate() === d
    );
  }

  function formatDate(isoDate) {
    // isoDate is "YYYY-MM-DD"; parse as local date to avoid timezone shift
    const [y, m, d] = isoDate.split("-").map(Number);
    return dateFormatter.format(new Date(y, m - 1, d));
  }

  function generateId() {
    return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function showToast(message, options = {}) {
    const { onUndo = null, duration = 2600 } = options;
    els.toastMessage.textContent = message;
    if (onUndo) {
      els.toastUndoBtn.hidden = false;
      els.toastUndoBtn.onclick = () => {
        clearTimeout(showToast._timer);
        els.toast.classList.remove("is-visible");
        els.toastUndoBtn.hidden = true;
        onUndo();
      };
    } else {
      els.toastUndoBtn.hidden = true;
      els.toastUndoBtn.onclick = null;
    }
    els.toast.classList.add("is-visible");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      els.toast.classList.remove("is-visible");
      els.toastUndoBtn.hidden = true;
    }, duration);
  }

  /* ---------------------------------------------------------------------
     Category select / filter population
     --------------------------------------------------------------------- */

  function populateCategoryControls() {
    els.categorySelect.innerHTML = CATEGORIES.map(
      (c) => `<option value="${c.id}">${c.label}</option>`
    ).join("");

    const filterOptions = CATEGORIES.map(
      (c) => `<option value="${c.id}">${c.label}</option>`
    ).join("");
    els.categoryFilter.innerHTML = `<option value="all">All categories</option>${filterOptions}`;
  }

  /* ---------------------------------------------------------------------
     Calculations
     --------------------------------------------------------------------- */

  function calculateStats(list) {
    const byCurrency = {
      USD: { incomeCents: 0, expenseCents: 0, count: 0, incomeCount: 0, expenseCount: 0 },
      INR: { incomeCents: 0, expenseCents: 0, count: 0, incomeCount: 0, expenseCount: 0 },
    };
    let incomeCount = 0;
    let expenseCount = 0;

    list.forEach((t) => {
      const totals = byCurrency[getCurrency(t)];
      totals.count += 1;
      if (t.type === "income") {
        totals.incomeCents += toCents(t.amount);
        totals.incomeCount += 1;
        incomeCount += 1;
      } else {
        totals.expenseCents += toCents(t.amount);
        totals.expenseCount += 1;
        expenseCount += 1;
      }
    });

    CURRENCIES.forEach((currency) => {
      const totals = byCurrency[currency];
      totals.income = totals.incomeCents / 100;
      totals.expense = totals.expenseCents / 100;
      totals.balanceCents = totals.incomeCents - totals.expenseCents;
    });

    return {
      byCurrency,
      count: list.length,
      incomeCount,
      expenseCount,
    };
  }

  function calculateCategoryTotals(list) {
    const totals = {};
    const grandTotals = { USD: 0, INR: 0 };

    list.forEach((t) => {
      if (t.type !== "expense") return;
      const currency = getCurrency(t);
      if (!totals[t.category]) totals[t.category] = { USD: 0, INR: 0 };
      totals[t.category][currency] += toCents(t.amount);
      grandTotals[currency] += toCents(t.amount);
    });

    return Object.keys(totals)
      .map((categoryId) => ({
        categoryId,
        totals: {
          USD: totals[categoryId].USD / 100,
          INR: totals[categoryId].INR / 100,
        },
        percentages: {
          USD: grandTotals.USD > 0 ? (totals[categoryId].USD / grandTotals.USD) * 100 : 0,
          INR: grandTotals.INR > 0 ? (totals[categoryId].INR / grandTotals.INR) * 100 : 0,
        },
      }))
      .sort(
        (a, b) =>
          Math.max(b.percentages.USD, b.percentages.INR) -
          Math.max(a.percentages.USD, a.percentages.INR)
      );
  }

  function calculateMonthlyTotals(list, monthCount) {
    const months = [];
    const now = new Date();

    for (let i = monthCount - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString("en-US", { month: "short" }),
        USD: { income: 0, expense: 0 },
        INR: { income: 0, expense: 0 },
      });
    }

    list.forEach((t) => {
      const [y, m] = t.date.split("-").map(Number);
      const key = `${y}-${m - 1}`;
      const bucket = months.find((mo) => mo.key === key);
      if (!bucket) return;
      const currency = getCurrency(t);
      if (t.type === "income") bucket[currency].income += toCents(t.amount);
      else bucket[currency].expense += toCents(t.amount);
    });

    months.forEach((month) => {
      CURRENCIES.forEach((currency) => {
        month[currency].income /= 100;
        month[currency].expense /= 100;
      });
    });

    return months;
  }

  /* ---------------------------------------------------------------------
     Filtering & sorting for the transaction list
     --------------------------------------------------------------------- */

  function matchesMonthRange(isoDate, range) {
    if (range === "all") return true;
    const [y, m] = isoDate.split("-").map(Number);
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const diffMonths = (curYear - y) * 12 + (curMonth - m);

    if (range === "this-month") return diffMonths === 0;
    if (range === "last-month") return diffMonths === 1;
    if (range === "last-3-months") return diffMonths >= 0 && diffMonths < 3;
    return true;
  }

  function getOverviewTransactions() {
    if (selectedTimeframe === "month") {
      return transactions.filter((t) => matchesMonthRange(t.date, "this-month"));
    }
    return transactions;
  }

  function getVisibleTransactions() {
    const query = els.searchInput.value.trim().toLowerCase();
    const typeValue = els.typeFilter.value;
    const currencyValue = els.currencyFilter.value;
    const categoryValue = els.categoryFilter.value;
    const monthValue = els.monthFilter.value;
    const sortValue = els.sortSelect.value;

    let result = transactions.filter((t) => {
      const matchesQuery =
        !query ||
        t.description.toLowerCase().includes(query) ||
        getCurrency(t).toLowerCase().includes(query) ||
        getCategory(t.category).label.toLowerCase().includes(query);
      const matchesType = typeValue === "all" || t.type === typeValue;
      const matchesCurrency = currencyValue === "all" || getCurrency(t) === currencyValue;
      const matchesCategory = categoryValue === "all" || t.category === categoryValue;
      const matchesMonth = matchesMonthRange(t.date, monthValue);
      return matchesQuery && matchesType && matchesCurrency && matchesCategory && matchesMonth;
    });

    result = result.slice().sort((a, b) => {
      switch (sortValue) {
        case "date-asc":
          return a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
        case "amount-desc":
          return getCurrency(a).localeCompare(getCurrency(b)) || b.amount - a.amount;
        case "amount-asc":
          return getCurrency(a).localeCompare(getCurrency(b)) || a.amount - b.amount;
        case "date-desc":
        default:
          return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      }
    });

    return result;
  }

  /* ---------------------------------------------------------------------
     Rendering — dashboard stats
     --------------------------------------------------------------------- */

  function renderStats() {
    const scoped = getOverviewTransactions();
    const stats = calculateStats(scoped);
    const totals = stats.byCurrency[selectedCurrency];
    const balance = totals.balanceCents / 100;
    const scopeLabel = selectedTimeframe === "month" ? "This month" : "All time";
    els.totalBalance.textContent = formatMoney(balance, selectedCurrency);
    els.totalBalance.classList.toggle("is-negative", totals.balanceCents < 0);
    els.balanceMeta.textContent =
      totals.count === 0
        ? `No ${selectedCurrency} activity${selectedTimeframe === "month" ? " this month" : " yet"}`
        : `${scopeLabel} · income minus expenses`;
    els.totalIncome.textContent = formatMoney(totals.income, selectedCurrency);
    els.incomeMeta.textContent =
      `${totals.incomeCount} ${selectedCurrency} income ${totals.incomeCount === 1 ? "entry" : "entries"}`;
    els.totalExpenses.textContent = formatMoney(totals.expense, selectedCurrency);
    els.expenseMeta.textContent =
      `${totals.expenseCount} ${selectedCurrency} expense ${totals.expenseCount === 1 ? "entry" : "entries"}`;
    els.totalCount.textContent = String(totals.count);
    els.totalCountMeta.textContent = `${selectedCurrency} · ${scopeLabel.toLowerCase()}`;
  }

  /* ---------------------------------------------------------------------
     Rendering — category breakdown
     --------------------------------------------------------------------- */

  function renderCategoryBreakdown() {
    const scoped = getOverviewTransactions();
    const breakdown = calculateCategoryTotals(scoped)
      .filter((row) => row.totals[selectedCurrency] > 0)
      .sort((a, b) => b.percentages[selectedCurrency] - a.percentages[selectedCurrency]);

    if (breakdown.length === 0) {
      els.categoryBreakdown.innerHTML = "";
      els.categoryEmpty.textContent =
        selectedTimeframe === "month"
          ? `No ${selectedCurrency} expenses this month.`
          : `No ${selectedCurrency} expenses yet.`;
      els.categoryEmpty.hidden = false;
      return;
    }

    els.categoryEmpty.hidden = true;
    els.categoryBreakdown.innerHTML = breakdown
      .slice(0, 6)
      .map((row) => {
        const category = getCategory(row.categoryId);
        return `
          <div class="category-row">
            <div class="category-row-top">
              <span class="category-name">
                <span class="category-dot" style="background:${category.color}"></span>
                ${category.label}
              </span>
              <span class="category-pct">${Math.round(row.percentages[selectedCurrency])}%</span>
            </div>
            <div class="category-amount-row">
              <span class="category-amount">${formatMoney(row.totals[selectedCurrency], selectedCurrency)}</span>
              <div class="category-track">
                <div class="category-fill" style="width:${row.percentages[selectedCurrency]}%; background:${category.color}"></div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  /* ---------------------------------------------------------------------
     Rendering — monthly overview chart
     --------------------------------------------------------------------- */

  function renderMonthlyChart() {
    const months = calculateMonthlyTotals(transactions, 6);
    const hasData = months.some(
      (month) => month[selectedCurrency].income > 0 || month[selectedCurrency].expense > 0
    );

    if (!hasData) {
      els.monthlyChart.innerHTML = "";
      els.monthlyEmpty.textContent = `Nothing to chart in ${selectedCurrency} yet.`;
      els.monthlyEmpty.hidden = false;
      return;
    }

    els.monthlyEmpty.hidden = true;
    const maxValue = Math.max(
      ...months.map((month) =>
        Math.max(month[selectedCurrency].income, month[selectedCurrency].expense)
      ),
      1
    );
    els.monthlyChart.innerHTML = `
      <div class="chart-currency">
        <h3>${selectedCurrency}</h3>
        <div class="monthly-chart-series">
          ${months.map((month) => {
            const incomeHeight = Math.round((month[selectedCurrency].income / maxValue) * 100);
            const expenseHeight = Math.round((month[selectedCurrency].expense / maxValue) * 100);
            return `
              <div class="month-col">
                <div class="month-bars">
                  <div class="month-bar month-bar--income" style="height:${incomeHeight}%" title="Income: ${formatMoney(month[selectedCurrency].income, selectedCurrency)}"></div>
                  <div class="month-bar month-bar--expense" style="height:${expenseHeight}%" title="Expenses: ${formatMoney(month[selectedCurrency].expense, selectedCurrency)}"></div>
                </div>
                <span class="month-label">${month.label}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function getCurrentMonthExpenses() {
    const now = new Date();
    const spentCents = { USD: 0, INR: 0 };
    transactions.forEach((transaction) => {
      if (transaction.type !== "expense") return;
      const [year, month] = transaction.date.split("-").map(Number);
      if (year === now.getFullYear() && month === now.getMonth() + 1) {
        spentCents[getCurrency(transaction)] += toCents(transaction.amount);
      }
    });
    return {
      USD: spentCents.USD / 100,
      INR: spentCents.INR / 100,
    };
  }

  function renderBudget() {
    const spent = getCurrentMonthExpenses();
    const currency = selectedCurrency;
    const limit = monthlyBudgets[currency];
    const amount = spent[currency];
    const limitCents = toCents(limit);
    const amountCents = toCents(amount);
    const percent = limitCents > 0 ? (amountCents / limitCents) * 100 : 0;
    const overBy = Math.max(0, amountCents - limitCents) / 100;
    const remaining = Math.max(0, limitCents - amountCents) / 100;
    const status =
      limit === 0
        ? "No monthly limit set."
        : overBy > 0
          ? `Over budget by ${formatMoney(overBy, currency)}.`
          : percent >= 100
            ? "Monthly limit reached."
            : percent >= 80
              ? `${percent.toFixed(0)}% used — ${formatMoney(remaining, currency)} left.`
              : `${percent.toFixed(0)}% used — ${formatMoney(remaining, currency)} remaining.`;
    const fillClass =
      overBy > 0 || percent >= 100
        ? "is-over-budget"
        : percent >= 80
          ? "is-near-budget"
          : "";

    els.budgetOverview.innerHTML = `
      <div class="budget-row">
        <div class="budget-row-heading">
          <strong>${currency}</strong>
          <span>${formatMoney(amount, currency)} spent${limit > 0 ? ` of ${formatMoney(limit, currency)}` : ""}</span>
        </div>
        <div class="budget-track" role="progressbar" aria-label="${currency} monthly budget used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(Math.round(percent), 100)}">
          <div class="budget-fill ${fillClass}" style="width:${Math.min(percent, 100)}%"></div>
        </div>
        <p class="budget-status ${fillClass}">${status}</p>
      </div>
    `;
  }

  /* ---------------------------------------------------------------------
     Rendering — transaction table & mobile cards
     --------------------------------------------------------------------- */

  function renderTransactionRow(t) {
    const category = getCategory(t.category);
    const sign = t.type === "income" ? "+" : "−";
    return `
      <tr data-id="${t.id}">
        <td class="tx-desc">${escapeHtml(t.description)}</td>
        <td>
          <span class="tx-category-pill">
            <span class="category-dot" style="background:${category.color}"></span>
            ${category.label}
          </span>
        </td>
        <td>${formatDate(t.date)}</td>
        <td>
          <span class="type-badge type-badge--${t.type}">${t.type === "income" ? "Income" : "Expense"}</span>
        </td>
        <td class="align-right tx-amount tx-amount--${t.type}">${sign} ${formatMoney(t.amount, getCurrency(t))}</td>
        <td class="align-right">
          <div class="tx-actions">
            <button class="row-action-btn edit-btn" data-edit-id="${t.id}" aria-label="Edit transaction" title="Edit">
              <svg viewBox="0 0 24 24" width="15" height="15"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>
            </button>
            <button class="row-action-btn delete-btn" data-delete-id="${t.id}" aria-label="Delete transaction" title="Delete">
              <svg viewBox="0 0 24 24" width="15" height="15"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0-1 13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1L6 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }

  function renderTransactionCard(t) {
    const category = getCategory(t.category);
    const sign = t.type === "income" ? "+" : "−";
    return `
      <div class="tx-card" data-id="${t.id}">
        <div class="tx-card-top">
          <div>
            <p class="tx-card-desc">${escapeHtml(t.description)}</p>
            <p class="tx-card-date">${formatDate(t.date)}</p>
          </div>
          <span class="tx-amount tx-amount--${t.type}">${sign} ${formatMoney(t.amount, getCurrency(t))}</span>
        </div>
        <div class="tx-card-bottom">
          <div class="tx-card-meta">
            <span class="tx-category-pill">
              <span class="category-dot" style="background:${category.color}"></span>
              ${category.label}
            </span>
            <span class="type-badge type-badge--${t.type}">${t.type === "income" ? "Income" : "Expense"}</span>
          </div>
          <div class="tx-actions">
            <button class="row-action-btn edit-btn" data-edit-id="${t.id}" aria-label="Edit transaction" title="Edit">
              <svg viewBox="0 0 24 24" width="15" height="15"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>
            </button>
            <button class="row-action-btn delete-btn" data-delete-id="${t.id}" aria-label="Delete transaction" title="Delete">
              <svg viewBox="0 0 24 24" width="15" height="15"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0-1 13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1L6 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderTransactionList() {
    const visible = getVisibleTransactions();

    const hasAny = transactions.length > 0;
    const hasVisible = visible.length > 0;

    els.emptyState.hidden = hasAny;
    els.noResultsState.hidden = !hasAny || hasVisible;
    els.txTable.style.display = hasAny && hasVisible ? "" : "none";
    els.txCards.style.display = hasAny && hasVisible ? "" : "none";

    if (!hasAny || !hasVisible) {
      els.txTableBody.innerHTML = "";
      els.txCards.innerHTML = "";
      return;
    }

    els.txTableBody.innerHTML = visible.map(renderTransactionRow).join("");
    els.txCards.innerHTML = visible.map(renderTransactionCard).join("");
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  /* ---------------------------------------------------------------------
     Master render
     --------------------------------------------------------------------- */

  function renderAll() {
    renderStats();
    renderCategoryBreakdown();
    renderMonthlyChart();
    renderBudget();
    renderTransactionList();
    const hasTransactions = transactions.length > 0;
    els.exportCsvBtn.disabled = !hasTransactions;
    els.exportJsonBtn.disabled = !hasTransactions;
  }

  /* ---------------------------------------------------------------------
     Add-transaction modal
     --------------------------------------------------------------------- */

  function openModal(txId = null) {
    els.txForm.reset();
    clearFormErrors();

    const existing = txId ? transactions.find((t) => t.id === txId) : null;
    editingId = existing ? existing.id : null;
    els.modalTitle.textContent = existing ? "Edit transaction" : "New transaction";

    if (existing) {
      setFormType(existing.type);
      els.currencySelect.value = getCurrency(existing);
      els.amountInput.value = existing.amount;
      els.dateInput.value = existing.date;
      els.categorySelect.value = getCategory(existing.category).id;
      els.descriptionInput.value = existing.description;
    } else {
      els.currencySelect.value = selectedCurrency;
      setFormType("expense");
      els.dateInput.value = toISODate(new Date());
    }

    updateCurrencySymbol();
    els.modalScrim.classList.add("is-open");
    setTimeout(() => els.amountInput.focus(), 50);
  }

  function closeModal() {
    editingId = null;
    els.modalScrim.classList.remove("is-open");
  }

  function updateCurrencySymbol() {
    els.currencySymbol.textContent = els.currencySelect.value === "INR" ? "₹" : "$";
  }

  function setFormType(type) {
    currentFormType = type;
    els.expenseTypeBtn.classList.toggle("is-active", type === "expense");
    els.incomeTypeBtn.classList.toggle("is-active", type === "income");
    els.submitBtn.textContent = editingId
      ? "Save changes"
      : type === "income"
        ? "Add income"
        : "Add expense";

    // Nudge category default toward Salary when switching to income (only for new entries)
    if (!editingId) {
      if (type === "income") {
        els.categorySelect.value = "salary";
      } else if (els.categorySelect.value === "salary") {
        els.categorySelect.value = "food";
      }
    }
  }

  function clearFormErrors() {
    [els.amountError, els.dateError, els.categoryError, els.descriptionError].forEach(
      (el) => (el.textContent = "")
    );
    [els.amountInput, els.dateInput, els.categorySelect, els.descriptionInput].forEach((el) =>
      el.classList.remove("has-error")
    );
    els.amountInput.parentElement.classList.remove("has-error");
  }

  function validateForm(data) {
    let isValid = true;
    clearFormErrors();

    if (!data.description) {
      els.descriptionError.textContent = "Please add a short description.";
      els.descriptionInput.classList.add("has-error");
      isValid = false;
    }

    const amountCents = toCents(data.amount);
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      els.amountError.textContent = "Enter a valid amount of at least 0.01.";
      els.amountInput.classList.add("has-error");
      els.amountInput.parentElement.classList.add("has-error");
      isValid = false;
    }

    if (!isValidISODate(data.date)) {
      els.dateError.textContent = "Please choose a valid date.";
      els.dateInput.classList.add("has-error");
      isValid = false;
    }

    if (!data.category) {
      els.categoryError.textContent = "Please choose a category.";
      els.categorySelect.classList.add("has-error");
      isValid = false;
    }

    if (!CURRENCIES.includes(data.currency)) {
      showToast("Choose a supported currency.");
      isValid = false;
    }

    return isValid;
  }

  function handleFormSubmit(event) {
    event.preventDefault();

    const data = {
      type: currentFormType,
      description: els.descriptionInput.value.trim(),
      amount: parseFloat(els.amountInput.value),
      date: els.dateInput.value,
      category: els.categorySelect.value,
      currency: els.currencySelect.value,
    };

    if (!validateForm(data)) return;

    const normalizedAmount = toCents(data.amount) / 100;
    let nextTransactions;
    let toastMsg;

    if (editingId) {
      nextTransactions = transactions.map((t) =>
        t.id === editingId ? { ...t, ...data, amount: normalizedAmount } : t
      );
      toastMsg = "Transaction updated.";
    } else {
      const transaction = {
        id: generateId(),
        createdAt: Date.now(),
        ...data,
        amount: normalizedAmount,
      };
      nextTransactions = [...transactions, transaction];
      toastMsg = `${data.type === "income" ? "Income" : "Expense"} of ${formatMoney(transaction.amount, transaction.currency)} added.`;
    }

    if (!saveTransactions(nextTransactions)) {
      if (storageReady) return;
      showToast("Changes are disabled because saved data could not be read.");
      return;
    }
    transactions = nextTransactions;
    renderAll();
    closeModal();
    showToast(toastMsg);
  }

  function handleBudgetSubmit(event) {
    event.preventDefault();
    if (!els.budgetForm.reportValidity()) return;

    const amount = Number(els.budgetInput.value || 0);
    const amountCents = toCents(amount);
    if (!Number.isSafeInteger(amountCents)) {
      showToast("Enter a supported monthly limit.");
      return;
    }

    const nextBudgets = {
      ...monthlyBudgets,
      [selectedCurrency]: amountCents / 100,
    };
    try {
      localStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(nextBudgets));
      monthlyBudgets = nextBudgets;
      renderBudget();
      showToast("Monthly budgets saved.");
    } catch (err) {
      console.error("Could not save monthly budgets:", err);
      showToast("Couldn't save budgets — your browser storage may be full.");
    }
  }

  function handleTimeframeChange(nextTimeframe) {
    if (nextTimeframe !== "all" && nextTimeframe !== "month") return;
    if (nextTimeframe === selectedTimeframe) return;
    selectedTimeframe = nextTimeframe;
    els.timeframeAllBtn.classList.toggle("is-active", selectedTimeframe === "all");
    els.timeframeMonthBtn.classList.toggle("is-active", selectedTimeframe === "month");
    els.timeframeAllBtn.setAttribute("aria-pressed", String(selectedTimeframe === "all"));
    els.timeframeMonthBtn.setAttribute("aria-pressed", String(selectedTimeframe === "month"));
    renderStats();
    renderCategoryBreakdown();
  }

  function handleDisplayCurrencyChange(nextCurrency) {
    if (!CURRENCIES.includes(nextCurrency)) {
      syncCurrencyButtons();
      showToast("Choose USD or INR.");
      return;
    }
    if (nextCurrency === selectedCurrency) return;

    selectedCurrency = nextCurrency;
    syncCurrencyButtons();
    els.currencyFilter.value = selectedCurrency;
    updateBudgetInput();
    try {
      localStorage.setItem(DISPLAY_CURRENCY_KEY, selectedCurrency);
    } catch (err) {
      console.error("Could not save the display currency preference:", err);
      showToast("Currency view changed, but the preference couldn't be saved.");
    }
    renderAll();
  }

  function handleImportJson(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed) || !parsed.every(isTransactionRecord)) {
          throw new Error("Invalid backup format.");
        }
        const existingIds = new Set(transactions.map((t) => t.id));
        const incoming = parsed.filter((t) => !existingIds.has(t.id));
        if (incoming.length === 0) {
          showToast("All transactions in that backup are already in your records.");
          return;
        }
        const nextTransactions = [...transactions, ...incoming];
        if (!saveTransactions(nextTransactions)) return;
        transactions = nextTransactions;
        renderAll();
        showToast(`Imported ${incoming.length} ${incoming.length === 1 ? "transaction" : "transactions"}.`);
      } catch (err) {
        console.error("Import failed:", err);
        showToast("Could not import backup — check that it's a valid Paisa JSON file.");
      }
    };
    reader.readAsText(file);
  }

  /* ---------------------------------------------------------------------
     Delete flow
     --------------------------------------------------------------------- */

  function requestDelete(id) {
    const transaction = transactions.find((t) => t.id === id);
    if (!transaction) return;
    pendingDeleteId = id;
    els.confirmDescription.textContent = `"${transaction.description}"`;
    els.confirmScrim.classList.add("is-open");
  }

  function closeConfirm() {
    pendingDeleteId = null;
    els.confirmScrim.classList.remove("is-open");
  }

  function confirmDelete() {
    if (!pendingDeleteId) return;
    const removed = transactions.find((t) => t.id === pendingDeleteId);
    const nextTransactions = transactions.filter((t) => t.id !== pendingDeleteId);
    if (!saveTransactions(nextTransactions)) return;
    transactions = nextTransactions;
    lastDeletedTransaction = removed || null;
    renderAll();
    closeConfirm();
    showToast("Transaction deleted.", {
      duration: 5000,
      onUndo: () => {
        if (!lastDeletedTransaction) return;
        const restored = lastDeletedTransaction;
        lastDeletedTransaction = null;
        if (transactions.some((t) => t.id === restored.id)) return;
        const withRestored = [...transactions, restored];
        if (!saveTransactions(withRestored)) return;
        transactions = withRestored;
        renderAll();
        showToast("Transaction restored.");
      },
    });
  }

  function downloadFile(contents, mimeType, filename) {
    const blob = new Blob([contents], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJsonBackup() {
    const date = toISODate(new Date());
    downloadFile(
      JSON.stringify(transactions, null, 2),
      "application/json",
      `paisa-transactions-${date}.json`
    );
    showToast("Exact transaction backup downloaded.");
  }

  function csvCell(value) {
    let text = String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const columns = ["id", "createdAt", "type", "date", "category", "description", "amount", "currency"];
    const rows = [columns, ...transactions.map((transaction) =>
      columns.map((column) =>
        column === "currency" ? getCurrency(transaction) : transaction[column]
      )
    )];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const date = toISODate(new Date());
    downloadFile(csv, "text/csv;charset=utf-8", `paisa-transactions-${date}.csv`);
    showToast("Transaction report downloaded.");
  }

  /* ---------------------------------------------------------------------
     Mobile sidebar
     --------------------------------------------------------------------- */

  function openSidebar() {
    els.sidebar.classList.add("is-open");
    els.sidebarScrim.classList.add("is-open");
  }

  function closeSidebar() {
    els.sidebar.classList.remove("is-open");
    els.sidebarScrim.classList.remove("is-open");
  }

  function updateActiveNavigation() {
    const links = Array.from(document.querySelectorAll(".side-nav [data-nav]"));
    const activationPoint = Math.min(window.innerHeight * 0.35, 280);
    let activeLink = links[0];
    let activeTop = -Infinity;

    links.forEach((link) => {
      const target = document.getElementById(link.dataset.nav);
      if (!target) return;

      const top = target.getBoundingClientRect().top;
      if (top <= activationPoint && top > activeTop) {
        activeLink = link;
        activeTop = top;
      }
    });

    links.forEach((link) => {
      const isActive = link === activeLink;
      link.classList.toggle("is-active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  function configureEmailLinks() {
    const useMobileMailApp = window.matchMedia("(max-width: 900px)").matches;
    document.querySelectorAll("[data-mobile-href]").forEach((link) => {
      const desktopHref = link.dataset.desktopHref || link.href;
      link.dataset.desktopHref = desktopHref;
      link.href = useMobileMailApp ? link.dataset.mobileHref : desktopHref;

      if (useMobileMailApp) {
        link.removeAttribute("target");
        link.removeAttribute("rel");
      } else {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
    });
  }

  /* ---------------------------------------------------------------------
     Event wiring
     --------------------------------------------------------------------- */

  function attachEventListeners() {
    // Open modal from any "add" entry point
    [els.sidebarAddBtn, els.desktopAddBtn, els.mobileAddBtn, els.emptyAddBtn].forEach((btn) => {
      btn.addEventListener("click", () => {
        closeSidebar();
        openModal();
      });
    });

    els.closeModalBtn.addEventListener("click", closeModal);
    els.cancelBtn.addEventListener("click", closeModal);
    els.modalScrim.addEventListener("click", (e) => {
      if (e.target === els.modalScrim) closeModal();
    });

    els.expenseTypeBtn.addEventListener("click", () => setFormType("expense"));
    els.incomeTypeBtn.addEventListener("click", () => setFormType("income"));

    els.txForm.addEventListener("submit", handleFormSubmit);
    els.budgetForm.addEventListener("submit", handleBudgetSubmit);
    els.currencySelect.addEventListener("change", updateCurrencySymbol);
    els.timeframeAllBtn.addEventListener("click", () => handleTimeframeChange("all"));
    els.timeframeMonthBtn.addEventListener("click", () => handleTimeframeChange("month"));
    els.currencyInrBtn.addEventListener("click", () => handleDisplayCurrencyChange("INR"));
    els.currencyUsdBtn.addEventListener("click", () => handleDisplayCurrencyChange("USD"));
    els.themeToggleBtn.addEventListener("click", toggleTheme);
    els.mobileThemeBtn.addEventListener("click", toggleTheme);

    // Delegate edit & delete clicks from both table and card views
    document.addEventListener("click", (e) => {
      const editTrigger = e.target.closest("[data-edit-id]");
      if (editTrigger) {
        openModal(editTrigger.getAttribute("data-edit-id"));
        return;
      }
      const deleteTrigger = e.target.closest("[data-delete-id]");
      if (deleteTrigger) requestDelete(deleteTrigger.getAttribute("data-delete-id"));
    });

    els.cancelDeleteBtn.addEventListener("click", closeConfirm);
    els.confirmScrim.addEventListener("click", (e) => {
      if (e.target === els.confirmScrim) closeConfirm();
    });
    els.confirmDeleteBtn.addEventListener("click", confirmDelete);

    // Search / filter / sort
    els.searchInput.addEventListener("input", renderTransactionList);
    els.typeFilter.addEventListener("change", renderTransactionList);
    els.currencyFilter.addEventListener("change", renderTransactionList);
    els.categoryFilter.addEventListener("change", renderTransactionList);
    els.monthFilter.addEventListener("change", renderTransactionList);
    els.sortSelect.addEventListener("change", renderTransactionList);

    els.resetFiltersBtn.addEventListener("click", () => {
      els.searchInput.value = "";
      els.typeFilter.value = "all";
      els.currencyFilter.value = "all";
      els.categoryFilter.value = "all";
      els.monthFilter.value = "all";
      els.sortSelect.value = "date-desc";
      renderTransactionList();
    });
    els.importJsonBtn.addEventListener("click", () => els.importJsonInput.click());
    els.importJsonInput.addEventListener("change", handleImportJson);
    els.exportCsvBtn.addEventListener("click", exportCsv);
    els.exportJsonBtn.addEventListener("click", exportJsonBackup);

    // Mobile sidebar
    els.menuToggle.addEventListener("click", openSidebar);
    els.sidebarScrim.addEventListener("click", closeSidebar);
    document.querySelectorAll(".side-link").forEach((link) => {
      link.addEventListener("click", closeSidebar);
    });
    window.addEventListener("scroll", updateActiveNavigation, { passive: true });
    window.addEventListener("resize", () => {
      updateActiveNavigation();
      configureEmailLinks();
    });
    window.addEventListener("hashchange", updateActiveNavigation);
    updateActiveNavigation();
    configureEmailLinks();

    // Keyboard shortcuts: Escape closes overlays, "n" opens New Transaction
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (els.modalScrim.classList.contains("is-open")) closeModal();
        if (els.confirmScrim.classList.contains("is-open")) closeConfirm();
        if (els.sidebar.classList.contains("is-open")) closeSidebar();
        return;
      }
      if (
        e.key.toLowerCase() === "n" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName) &&
        !els.modalScrim.classList.contains("is-open") &&
        !els.confirmScrim.classList.contains("is-open")
      ) {
        e.preventDefault();
        openModal();
      }
    });
  }

  /* ---------------------------------------------------------------------
     Init
     --------------------------------------------------------------------- */

  function setTodayLabel() {
    const formatted = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(new Date());
    els.todayLabel.textContent = `Here's where your money stands — ${formatted}`;
  }

  function init() {
    loadTheme();
    populateCategoryControls();
    loadTransactions();
    loadDisplayCurrency();
    loadMonthlyBudgets();
    attachEventListeners();
    setTodayLabel();
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", init);
})();