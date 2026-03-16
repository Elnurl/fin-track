// Utility helpers
function parseAmount(value) {
  if (value === "" || value === null || value === undefined) return 0;
  const num = Number(value);
  return Number.isFinite(num) ? num : NaN;
}

function formatCurrency(amount) {
  return "$" + amount.toFixed(2);
}

// DOM references
const incomeInputs = {
  salary: document.getElementById("incomeSalary"),
  freelance: document.getElementById("incomeFreelance"),
  other: document.getElementById("incomeOther"),
};

const fixedExpenseInputs = {
  rent: document.getElementById("expRent"),
  food: document.getElementById("expFood"),
  transport: document.getElementById("expTransport"),
  bills: document.getElementById("expBills"),
};

const savingsGoalInput = document.getElementById("savingsGoal");
const savingsActualInput = document.getElementById("savingsActual");

const totalIncomeDisplay = document.getElementById("totalIncomeDisplay");
const totalExpensesDisplay = document.getElementById("totalExpensesDisplay");

const summaryIncome = document.getElementById("summaryIncome");
const summaryExpenses = document.getElementById("summaryExpenses");
const summaryBalance = document.getElementById("summaryBalance");

const savingsProgressText = document.getElementById("savingsProgress");
const savingsProgressBar = document.getElementById("savingsProgressBar");

const monthSelect = document.getElementById("monthSelect");

const btnCalculate = document.getElementById("btnCalculate");
const btnSaveMonth = document.getElementById("btnSaveMonth");
const btnReset = document.getElementById("btnReset");
const btnSample = document.getElementById("btnSample");
const btnExportCsv = document.getElementById("btnExportCsv");
const btnAddExpenseCategory = document.getElementById("btnAddExpenseCategory");

const expenseTableBody = document.querySelector("#expenseTable tbody");
const savedTableBody = document.querySelector("#savedTable tbody");

// Charts
let expensesChart = null;
let summaryChart = null;

// Validation helpers
function setError(inputEl, message) {
  inputEl.classList.add("input-error");
  const errSpan = document.querySelector(
    `.error-message[data-error-for="${inputEl.id}"]`
  );
  if (errSpan) errSpan.textContent = message;
}

function clearError(inputEl) {
  inputEl.classList.remove("input-error");
  const errSpan = document.querySelector(
    `.error-message[data-error-for="${inputEl.id}"]`
  );
  if (errSpan) errSpan.textContent = "";
}

function validateNumberInput(inputEl) {
  const value = inputEl.value.trim();
  if (value === "") {
    clearError(inputEl);
    return true; // empty is allowed, treated as 0
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    setError(inputEl, "Enter a non-negative number");
    return false;
  }
  clearError(inputEl);
  return true;
}

function validateAllInputs() {
  let isValid = true;

  Object.values(incomeInputs).forEach((input) => {
    if (!validateNumberInput(input)) isValid = false;
  });
  Object.values(fixedExpenseInputs).forEach((input) => {
    if (!validateNumberInput(input)) isValid = false;
  });
  if (!validateNumberInput(savingsGoalInput)) isValid = false;
  if (!validateNumberInput(savingsActualInput)) isValid = false;

  // Dynamic expense rows
  expenseTableBody.querySelectorAll("tr").forEach((row) => {
    const amountInput = row.querySelector('input[type="number"]');
    if (amountInput && !validateNumberInput(amountInput)) isValid = false;
  });

  return isValid;
}

// Dynamic expense categories
function addExpenseCategoryRow(name = "", amount = "") {
  const tr = document.createElement("tr");

  const tdName = document.createElement("td");
  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.placeholder = "Category (e.g. Entertainment)";
  nameInput.value = name;
  tdName.appendChild(nameInput);

  const tdAmount = document.createElement("td");
  const amountInput = document.createElement("input");
  amountInput.type = "number";
  amountInput.min = "0";
  amountInput.step = "0.01";
  amountInput.placeholder = "0.00";
  amountInput.value = amount;
  tdAmount.appendChild(amountInput);

  const tdActions = document.createElement("td");
  const removeBtn = document.createElement("button");
  removeBtn.className = "btn small ghost";
  removeBtn.type = "button";
  removeBtn.textContent = "Remove";
  removeBtn.addEventListener("click", () => tr.remove());
  tdActions.appendChild(removeBtn);

  tr.appendChild(tdName);
  tr.appendChild(tdAmount);
  tr.appendChild(tdActions);

  expenseTableBody.appendChild(tr);
}

// Calculation
function calculateTotals() {
  if (!validateAllInputs()) {
    alert("Please fix highlighted fields (non-negative numbers only).");
    return null;
  }

  // Income
  const incomeSalary = parseAmount(incomeInputs.salary.value);
  const incomeFreelance = parseAmount(incomeInputs.freelance.value);
  const incomeOther = parseAmount(incomeInputs.other.value);
  const totalIncome = incomeSalary + incomeFreelance + incomeOther;

  // Fixed expenses
  const expRent = parseAmount(fixedExpenseInputs.rent.value);
  const expFood = parseAmount(fixedExpenseInputs.food.value);
  const expTransport = parseAmount(fixedExpenseInputs.transport.value);
  const expBills = parseAmount(fixedExpenseInputs.bills.value);

  // Dynamic expenses
  const dynamicExpenses = [];
  let dynamicTotal = 0;

  expenseTableBody.querySelectorAll("tr").forEach((row) => {
    const nameInput = row.querySelector('input[type="text"]');
    const amountInput = row.querySelector('input[type="number"]');
    const name = (nameInput?.value || "Other").trim() || "Other";
    const amount = parseAmount(amountInput?.value);

    if (!Number.isNaN(amount) && amount > 0) {
      dynamicExpenses.push({ name, amount });
      dynamicTotal += amount;
    }
  });

  const totalExpenses =
    expRent + expFood + expTransport + expBills + dynamicTotal;

  const balance = totalIncome - totalExpenses;

  // Savings
  const savingsGoal = parseAmount(savingsGoalInput.value);
  const savingsActual = parseAmount(savingsActualInput.value);
  let progressPercent = 0;
  if (savingsGoal > 0) {
    progressPercent = Math.min(
      100,
      Math.max(0, (savingsActual / savingsGoal) * 100)
    );
  }

  const result = {
    totalIncome,
    totalExpenses,
    balance,
    dynamicExpenses,
    savingsGoal,
    savingsActual,
    savingsProgress: progressPercent,
    fixedExpenses: { expRent, expFood, expTransport, expBills },
  };

  updateUI(result);
  updateCharts(result);

  return result;
}

function updateUI(result) {
  const {
    totalIncome,
    totalExpenses,
    balance,
    savingsGoal,
    savingsActual,
    savingsProgress,
  } = result;

  totalIncomeDisplay.textContent = formatCurrency(totalIncome);
  totalExpensesDisplay.textContent = formatCurrency(totalExpenses);

  summaryIncome.textContent = formatCurrency(totalIncome);
  summaryExpenses.textContent = formatCurrency(totalExpenses);
  summaryBalance.textContent = formatCurrency(balance);

  if (balance < 0) {
    summaryBalance.classList.remove("highlight");
    summaryBalance.classList.add("negative");
  } else {
    summaryBalance.classList.add("highlight");
    summaryBalance.classList.remove("negative");
  }

  if (savingsGoal <= 0 && savingsActual <= 0) {
    savingsProgressText.textContent = "0% of goal";
    savingsProgressBar.style.width = "0%";
  } else if (savingsGoal <= 0 && savingsActual > 0) {
    savingsProgressText.textContent = "Goal not set";
    savingsProgressBar.style.width = "0%";
  } else {
    savingsProgressText.textContent =
      savingsProgress.toFixed(0) + "% of goal (" + formatCurrency(savingsActual) + ")";
    savingsProgressBar.style.width = savingsProgress + "%";
  }
}

// Charts
function updateCharts(result) {
  const { totalIncome, totalExpenses, savingsActual, dynamicExpenses, fixedExpenses } =
    result;
  const { expRent, expFood, expTransport, expBills } = fixedExpenses;

  const labels = [];
  const values = [];

  if (expRent > 0) {
    labels.push("Rent");
    values.push(expRent);
  }
  if (expFood > 0) {
    labels.push("Food");
    values.push(expFood);
  }
  if (expTransport > 0) {
    labels.push("Transport");
    values.push(expTransport);
  }
  if (expBills > 0) {
    labels.push("Bills");
    values.push(expBills);
  }
  dynamicExpenses.forEach((item) => {
    labels.push(item.name);
    values.push(item.amount);
  });

  const expensesCtx = document.getElementById("expensesChart").getContext("2d");
  const summaryCtx = document.getElementById("summaryChart").getContext("2d");

  if (expensesChart) expensesChart.destroy();
  if (summaryChart) summaryChart.destroy();

  expensesChart = new Chart(expensesCtx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: [
            "#22c55e",
            "#3b82f6",
            "#eab308",
            "#ef4444",
            "#a855f7",
            "#f97316",
            "#14b8a6",
            "#6366f1",
          ],
          borderWidth: 1,
        },
      ],
    },
    options: {
      plugins: {
        legend: {
          labels: {
            color: "#e5e7eb",
            font: { size: 10 },
          },
        },
      },
    },
  });

  summaryChart = new Chart(summaryCtx, {
    type: "bar",
    data: {
      labels: ["Income", "Expenses", "Savings"],
      datasets: [
        {
          label: "Amount",
          data: [totalIncome, totalExpenses, savingsActual],
          backgroundColor: ["#4ade80", "#f87171", "#22c55e"],
        },
      ],
    },
    options: {
      plugins: {
        legend: {
          labels: { color: "#e5e7eb", font: { size: 10 } },
        },
      },
      scales: {
        x: {
          ticks: { color: "#e5e7eb" },
          grid: { display: false },
        },
        y: {
          ticks: { color: "#9ca3af" },
          grid: { color: "rgba(148, 163, 184, 0.3)" },
        },
      },
    },
  });
}

// LocalStorage
const STORAGE_KEY = "personal-finance-tracker-months-v1";

function loadSavedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveAllData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function saveCurrentMonth() {
  const calc = calculateTotals();
  if (!calc) return;

  const monthKey = monthSelect.value;
  const allData = loadSavedData();

  allData[monthKey] = {
    month: monthKey,
    income: calc.totalIncome,
    expenses: calc.totalExpenses,
    balance: calc.balance,
    savingsGoal: calc.savingsGoal,
    savingsActual: calc.savingsActual,
    fixedExpenses: calc.fixedExpenses,
    dynamicExpenses: calc.dynamicExpenses,
    inputs: {
      income: {
        salary: incomeInputs.salary.value,
        freelance: incomeInputs.freelance.value,
        other: incomeInputs.other.value,
      },
      expenses: {
        rent: fixedExpenseInputs.rent.value,
        food: fixedExpenseInputs.food.value,
        transport: fixedExpenseInputs.transport.value,
        bills: fixedExpenseInputs.bills.value,
        dynamic: collectDynamicExpenseRaw(),
      },
      savings: {
        goal: savingsGoalInput.value,
        actual: savingsActualInput.value,
      },
    },
  };

  saveAllData(allData);
  populateSavedTable();
  alert("Month saved locally.");
}

function collectDynamicExpenseRaw() {
  const arr = [];
  expenseTableBody.querySelectorAll("tr").forEach((row) => {
    const nameInput = row.querySelector('input[type="text"]');
    const amountInput = row.querySelector('input[type="number"]');
    arr.push({
      name: nameInput?.value || "",
      amount: amountInput?.value || "",
    });
  });
  return arr;
}

function populateSavedTable() {
  const allData = loadSavedData();
  savedTableBody.innerHTML = "";

  const entries = Object.values(allData).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  entries.forEach((entry) => {
    const tr = document.createElement("tr");
    tr.dataset.month = entry.month;

    const niceLabel = formatMonthLabel(entry.month);

    tr.innerHTML = `
      <td>${niceLabel}</td>
      <td>${formatCurrency(entry.income)}</td>
      <td>${formatCurrency(entry.expenses)}</td>
      <td>${formatCurrency(entry.savingsActual || 0)}</td>
      <td>${formatCurrency(entry.balance)}</td>
    `;

    tr.addEventListener("click", () => loadMonth(entry.month));
    savedTableBody.appendChild(tr);
  });
}

function formatMonthLabel(key) {
  const [year, month] = key.split("-");
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const idx = Number(month) - 1;
  const label = monthNames[idx] || key;
  return `${label} ${year}`;
}

function loadMonth(monthKey) {
  const allData = loadSavedData();
  const entry = allData[monthKey];
  if (!entry) return;

  monthSelect.value = monthKey;

  incomeInputs.salary.value = entry.inputs?.income?.salary || "";
  incomeInputs.freelance.value = entry.inputs?.income?.freelance || "";
  incomeInputs.other.value = entry.inputs?.income?.other || "";

  fixedExpenseInputs.rent.value = entry.inputs?.expenses?.rent || "";
  fixedExpenseInputs.food.value = entry.inputs?.expenses?.food || "";
  fixedExpenseInputs.transport.value = entry.inputs?.expenses?.transport || "";
  fixedExpenseInputs.bills.value = entry.inputs?.expenses?.bills || "";

  expenseTableBody.innerHTML = "";
  (entry.inputs?.expenses?.dynamic || []).forEach((row) => {
    addExpenseCategoryRow(row.name, row.amount);
  });

  savingsGoalInput.value = entry.inputs?.savings?.goal || "";
  savingsActualInput.value = entry.inputs?.savings?.actual || "";

  calculateTotals();
}

// CSV export
function exportCsv() {
  const allData = loadSavedData();
  const entries = Object.values(allData).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  if (entries.length === 0) {
    alert("No saved months to export.");
    return;
  }

  const header = [
    "Month",
    "Total Income",
    "Total Expenses",
    "Balance",
    "Savings Goal",
    "Savings Actual",
  ];

  const rows = entries.map((entry) => [
    formatMonthLabel(entry.month),
    entry.income.toFixed(2),
    entry.expenses.toFixed(2),
    entry.balance.toFixed(2),
    (entry.savingsGoal || 0).toFixed(2),
    (entry.savingsActual || 0).toFixed(2),
  ]);

  const csvLines = [header.join(","), ...rows.map((r) => r.join(","))];
  const blob = new Blob([csvLines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "personal-finance-tracker.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Reset & sample
function resetAll() {
  Object.values(incomeInputs).forEach((input) => {
    input.value = "";
    clearError(input);
  });
  Object.values(fixedExpenseInputs).forEach((input) => {
    input.value = "";
    clearError(input);
  });
  savingsGoalInput.value = "";
  savingsActualInput.value = "";
  clearError(savingsGoalInput);
  clearError(savingsActualInput);

  expenseTableBody.innerHTML = "";

  totalIncomeDisplay.textContent = "$0.00";
  totalExpensesDisplay.textContent = "$0.00";
  summaryIncome.textContent = "$0.00";
  summaryExpenses.textContent = "$0.00";
  summaryBalance.textContent = "$0.00";
  summaryBalance.classList.remove("negative");
  summaryBalance.classList.add("highlight");

  savingsProgressText.textContent = "0% of goal";
  savingsProgressBar.style.width = "0%";

  if (expensesChart) expensesChart.destroy();
  if (summaryChart) summaryChart.destroy();
}

function loadSampleData() {
  resetAll();

  incomeInputs.salary.value = "3000";
  incomeInputs.freelance.value = "600";
  incomeInputs.other.value = "150";

  fixedExpenseInputs.rent.value = "1200";
  fixedExpenseInputs.food.value = "400";
  fixedExpenseInputs.transport.value = "150";
  fixedExpenseInputs.bills.value = "200";

  addExpenseCategoryRow("Entertainment", "120");
  addExpenseCategoryRow("Gym", "40");

  savingsGoalInput.value = "500";
  savingsActualInput.value = "350";

  calculateTotals();
}

// Event listeners
btnCalculate.addEventListener("click", () => {
  calculateTotals();
});

btnSaveMonth.addEventListener("click", () => {
  saveCurrentMonth();
});

btnReset.addEventListener("click", () => {
  if (confirm("Reset all fields? Saved months will remain.")) {
    resetAll();
  }
});

btnSample.addEventListener("click", () => {
  loadSampleData();
});

btnExportCsv.addEventListener("click", () => {
  exportCsv();
});

btnAddExpenseCategory.addEventListener("click", () => {
  addExpenseCategoryRow();
});

// Validate on blur
document
  .querySelectorAll('input[type="number"]')
  .forEach((input) =>
    input.addEventListener("blur", () => validateNumberInput(input))
  );

// Init
(function init() {
  populateSavedTable();
  addExpenseCategoryRow();
})();

