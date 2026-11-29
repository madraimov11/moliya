const STORAGE_KEY = "moliya_transactions";
const categoryMeta = {
  "Ish haqi": { color: "#6d9d7c", type: "income" },
  "Biznes": { color: "#9bb7a4", type: "income" },
  "Sovg'a": { color: "#b8c7bc", type: "income" },
  "Ovqat": { color: "#dca66f", type: "expense" },
  "Uy-joy": { color: "#c98b63", type: "expense" },
  "Transport": { color: "#8d9e92", type: "expense" },
  "Sog‘liq": { color: "#c97872", type: "expense" },
  "Ko‘ngil ochar": { color: "#b0a58a", type: "expense" },
  "Boshqa": { color: "#aab2ad", type: "expense" }
};

let transactions = loadTransactions();
let selectedMonth = new Date().toISOString().slice(0, 7);

const monthFilter = document.querySelector("#monthFilter");
monthFilter.value = selectedMonth;
document.querySelector("#todayLabel").textContent = new Intl.DateTimeFormat("uz-UZ", { dateStyle: "long" }).format(new Date());
document.querySelector('input[name="date"]').value = new Date().toISOString().slice(0, 10);

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // Storage can be unavailable in private browsing.
  }
  const now = new Date();
  const month = now.toISOString().slice(0, 7);
  const day = (number) => `${month}-${String(number).padStart(2, "0")}`;
  const demoTransactions = [
    { id: crypto.randomUUID(), title: "Ish haqi", amount: 8500000, date: day(1), category: "Ish haqi", type: "income" },
    { id: crypto.randomUUID(), title: "Erta o‘quv markazi", amount: 2400000, date: day(3), category: "Biznes", type: "income" },
    { id: crypto.randomUUID(), title: "Uy ijara", amount: 2200000, date: day(4), category: "Uy-joy", type: "expense" },
    { id: crypto.randomUUID(), title: "Mahsulotlar", amount: 860000, date: day(7), category: "Ovqat", type: "expense" },
    { id: crypto.randomUUID(), title: "Metro va taksi", amount: 340000, date: day(9), category: "Transport", type: "expense" },
    { id: crypto.randomUUID(), title: "Oilaviy xarajat", amount: 480000, date: day(12), category: "Sog‘liq", type: "expense" },
    { id: crypto.randomUUID(), title: "Kafe uchrashuv", amount: 290000, date: day(14), category: "Ovqat", type: "expense" },
    { id: crypto.randomUUID(), title: "Kino va ko‘ngil ochar", amount: 350000, date: day(16), category: "Ko‘ngil ochar", type: "expense" }
  ];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(demoTransactions));
  return demoTransactions;
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatMoney(value) {
  return new Intl.NumberFormat("uz-UZ").format(value) + " so‘m";
}

function filteredTransactions() {
  return transactions
    .filter((item) => item.date.startsWith(selectedMonth))
    .sort((a, b) => b.date.localeCompare(a.date));
}

function render() {
  const items = filteredTransactions();
  const income = items.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const expense = items.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
  const balance = income - expense;

  document.querySelector("#incomeValue").textContent = formatMoney(income);
  document.querySelector("#expenseValue").textContent = formatMoney(expense);
  document.querySelector("#balanceValue").textContent = formatMoney(balance);
  document.querySelector("#balanceProgress").style.width = income ? Math.min(100, (expense / income) * 100) + "%" : "0%";

  const balanceTrend = income ? Math.round((balance / income) * 100) : 0;
  document.querySelector("#balanceTrend").textContent = balanceTrend + "%";

  renderChart();
  renderCategories(items);
  renderTables(items);
  renderCategoryCards(items);
}

function renderChart() {
  const chart = document.querySelector("#barChart");
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - i);
    months.push(date.toISOString().slice(0, 7));
  }

  const values = months.map((month) => {
    const data = transactions.filter((item) => item.date.startsWith(month));
    return {
      month,
      income: data.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0),
      expense: data.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0)
    };
  });
  const max = Math.max(...values.flatMap((item) => [item.income, item.expense]), 1);

  chart.innerHTML = values.map((item) => {
    const label = new Intl.DateTimeFormat("uz-UZ", { month: "short" }).format(new Date(item.month + "-01"));
    return `<div class="bar-group" data-label="${label}">
      <div class="bar income" title="${formatMoney(item.income)}" style="height:${(item.income / max) * 155}px"></div>
      <div class="bar expense" title="${formatMoney(item.expense)}" style="height:${(item.expense / max) * 155}px"></div>
    </div>`;
  }).join("");
}

function renderCategories(items) {
  const expenses = items.filter((item) => item.type === "expense");
  const totals = {};
  expenses.forEach((item) => totals[item.category] = (totals[item.category] || 0) + item.amount);
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const total = expenses.reduce((sum, item) => sum + item.amount, 0);
  document.querySelector("#donutTotal").textContent = total ? formatMoney(total).replace(" so‘m", "") : "0";

  let cursor = 0;
  const segments = entries.map(([name, amount]) => {
    const size = total ? (amount / total) * 100 : 0;
    const segment = `${categoryMeta[name]?.color || "#aab2ad"} ${cursor}% ${cursor + size}%`;
    cursor += size;
    return segment;
  });
  const remaining = cursor < 100 ? `#edf0ed ${cursor}% 100%` : "";
  document.querySelector("#categoryDonut").style.background =
    segments.length ? `conic-gradient(${[...segments, remaining].filter(Boolean).join(", ")})` : "conic-gradient(#edf0ed 0 100%)";

  document.querySelector("#categoryList").innerHTML = entries.length ? entries.map(([name, amount]) => `
    <div class="category-row">
      <i style="background:${categoryMeta[name]?.color || "#aab2ad"}"></i>
      <span>${name}</span>
      <strong>${formatMoney(amount)}</strong>
    </div>`).join("") : `<div class="category-row"><span>Hali xarajat yo‘q</span></div>`;
}

function tableRow(item, full = false) {
  const meta = categoryMeta[item.category] || categoryMeta.Boshqa;
  const sign = item.type === "income" ? "+" : "−";
  return `<tr>
    <td><div class="transaction-name"><span class="transaction-icon ${item.type}">${item.type === "income" ? "↗" : "↘"}</span>${escapeHtml(item.title)}</div></td>
    ${full ? `<td>${item.type === "income" ? "Kirim" : "Chiqim"}</td>` : ""}
    <td><span style="color:${meta.color}">●</span>&nbsp; ${escapeHtml(item.category)}</td>
    <td>${new Intl.DateTimeFormat("uz-UZ").format(new Date(item.date))}</td>
    <td class="amount ${item.type}">${sign}${formatMoney(item.amount)}</td>
    <td><button class="delete-button" type="button" data-delete="${item.id}" aria-label="O'chirish">×</button></td>
  </tr>`;
}

function renderTables(items) {
  document.querySelector("#recentTable").innerHTML = items.slice(0, 5).map((item) => tableRow(item)).join("")
    || `<tr><td colspan="5" style="text-align:center;color:var(--muted)">Operatsiyalar yo‘q</td></tr>`;
  document.querySelector("#allTable").innerHTML = items.map((item) => tableRow(item, true)).join("")
    || `<tr><td colspan="6" style="text-align:center;color:var(--muted)">Operatsiyalar yo‘q</td></tr>`;
}

function renderCategoryCards(items) {
  const totals = {};
  items.forEach((item) => totals[item.category] = (totals[item.category] || 0) + item.amount);
  const entries = Object.entries(categoryMeta).filter(([name]) => totals[name]);
  document.querySelector("#categoryCards").innerHTML = entries.length ? entries.map(([name, meta]) => `
    <div class="category-card">
      <div><i style="background:${meta.color}"></i><strong>${name}</strong></div>
      <strong>${formatMoney(totals[name])}</strong>
      <span>${meta.type === "income" ? "Daromad kategoriyasi" : "Xarajat kategoriyasi"}</span>
    </div>`).join("") : `<div class="category-card"><span>Tanlangan oyda kategoriya ma’lumoti yo‘q</span></div>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}

function updateCategoryOptions(type) {
  const select = document.querySelector("#categorySelect");
  const categories = Object.entries(categoryMeta).filter(([, meta]) => meta.type === type).map(([name]) => name);
  select.innerHTML = categories.map((name) => `<option>${name}</option>`).join("");
}

document.querySelectorAll('input[name="type"]').forEach((radio) => {
  radio.addEventListener("change", (event) => updateCategoryOptions(event.target.value));
});
updateCategoryOptions("income");

const dialog = document.querySelector("#transactionDialog");
function openDialog() { dialog.showModal(); }
document.querySelector("#quickAdd").addEventListener("click", openDialog);
document.querySelector("#addFromTable").addEventListener("click", openDialog);
document.querySelector("#closeDialog").addEventListener("click", () => dialog.close());

document.querySelector("#transactionForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  transactions.push({
    id: crypto.randomUUID(),
    title: form.get("title").trim(),
    amount: Number(form.get("amount")),
    date: form.get("date"),
    category: form.get("category"),
    type: form.get("type")
  });
  saveTransactions();
  dialog.close();
  event.currentTarget.reset();
  document.querySelector('input[name="date"]').value = new Date().toISOString().slice(0, 10);
  updateCategoryOptions("income");
  if (!transactions.at(-1).date.startsWith(selectedMonth)) {
    selectedMonth = transactions.at(-1).date.slice(0, 7);
    monthFilter.value = selectedMonth;
  }
  render();
});

document.addEventListener("click", (event) => {
  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) {
    transactions = transactions.filter((item) => item.id !== deleteButton.dataset.delete);
    saveTransactions();
    render();
  }
});

monthFilter.addEventListener("change", (event) => {
  selectedMonth = event.target.value;
  render();
});

document.querySelectorAll(".nav-item").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    document.querySelectorAll(".view").forEach((view) => view.classList.remove("active"));
    document.querySelector("#" + button.dataset.view + "View").classList.add("active");
    document.querySelector("#pageTitle").textContent =
      button.dataset.view === "dashboard" ? "Moliyaviy umumiy ko‘rinish" :
      button.dataset.view === "transactions" ? "Barcha operatsiyalar" : "Xarajat kategoriyalari";
  });
});

document.querySelector("[data-show-transactions]").addEventListener("click", () => {
  document.querySelector('.nav-item[data-view="transactions"]').click();
});

document.querySelector("#themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("moliya_theme", document.body.classList.contains("dark") ? "dark" : "light");
});
if (localStorage.getItem("moliya_theme") === "dark") document.body.classList.add("dark");

render();
