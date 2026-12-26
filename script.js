// part one
const STORAGE_KEY = "expenseTrackerTransactions";
const CURRENCY_KEY = "expenseTrackerCurrency";

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let editingTransactionId = null;
let selectedCurrency = localStorage.getItem(CURRENCY_KEY) || "USD";

const form = document.querySelector(".transaction-form");
const descriptionInput = document.getElementById("transaction-description");
const amountInput = document.getElementById("transaction-amount");
const categoryInput = document.getElementById("transaction-category");
const dateInput = document.getElementById("transaction-date");

const tableBody = document.querySelector(".transactions-table tbody");
const searchInput = document.querySelector(".search-box input");
const filterSelects = document.querySelectorAll(".transactions-controls select");

const submitButton = document.querySelector(".submit-transaction-btn");
const resetButton = document.querySelector(".reset-btn");
const clearRecordsButton = document.querySelector(".clear-records-btn");

const currencySelect = document.querySelector(".setting-control select");

const categories = [
    "Salary",
    "Business",
    "Food",
    "Transport",
    "Shopping",
    "Bills",
    "Education",
    "Healthcare",
    "Freelance",
    "Entertainment",
    "Other"
];

const categoryColors = [
    "#5145E8",
    "#3B82F6",
    "#16A34A",
    "#F59E0B",
    "#EC4899",
    "#8B5CF6",
    "#06B6D4",
    "#EF4444",
    "#14B8A6",
    "#A855F7",
    "#64748B"
];

let feedback = document.createElement("p");

feedback.className = "form-feedback";
feedback.setAttribute("aria-live", "polite");

feedback.style.color = "#16A34A";
feedback.style.fontSize = "13px";
feedback.style.marginTop = "12px";

form.appendChild(feedback);

// part two
function saveTransactions() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(transactions)
    );
}


function formatCurrency(amount) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: selectedCurrency
    }).format(amount);
}


function getTransactionType() {
    return document.querySelector(
        'input[name="transaction-type"]:checked'
    ).value;
}


function showMessage(message, color = "#16A34A") {
    feedback.textContent = message;
    feedback.style.color = color;
}


function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


function setDefaultDate() {
    const today = new Date();
    const localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    );

    dateInput.value = localDate.toISOString().split("T")[0];
}


function setupCategories() {
    categoryInput.innerHTML = `
        <option value="" disabled selected>Select category</option>
        ${categories.map(category => `
            <option value="${category}">${category}</option>
        `).join("")}
    `;

    const categoryFilter = filterSelects[1];

    categoryFilter.innerHTML = `
        <option value="">All Categories</option>
        ${categories.map(category => `
            <option value="${category}">${category}</option>
        `).join("")}
    `;
}


function renderDashboard() {
    const totalIncome = transactions
        .filter(transaction => transaction.type === "income")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const totalExpenses = transactions
        .filter(transaction => transaction.type === "expense")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const remainingBalance = totalIncome - totalExpenses;

    document.getElementById("total-balance").textContent =
        formatCurrency(remainingBalance);

    document.getElementById("total-income").textContent =
        formatCurrency(totalIncome);

    document.getElementById("total-expenses").textContent =
        formatCurrency(totalExpenses);

    document.getElementById("summary-income").textContent =
        formatCurrency(totalIncome);

    document.getElementById("summary-expenses").textContent =
        formatCurrency(totalExpenses);

    document.getElementById("summary-remaining").textContent =
        formatCurrency(remainingBalance);
}


function renderTransactionHistory() {
    const searchTerm = searchInput.value.toLowerCase();

    const selectedType = filterSelects[0].value;
    const selectedCategory = filterSelects[1].value;

    const filteredTransactions = transactions.filter(transaction => {

        const matchesSearch =
            transaction.description.toLowerCase().includes(searchTerm);

        const matchesType =
            selectedType === "" || transaction.type === selectedType;

        const matchesCategory =
            selectedCategory === "" ||
            transaction.category === selectedCategory;

        return matchesSearch && matchesType && matchesCategory;
    });

    if (filteredTransactions.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center; padding:30px;">
                    No transactions found.
                </td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = filteredTransactions
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .map(transaction => {

            const isIncome = transaction.type === "income";

            const formattedDate = new Date(
                transaction.date + "T00:00:00"
            ).toLocaleDateString("en-US", {
                month: "short",
                day: "2-digit",
                year: "numeric"
            });

            return `
                <tr>
                    <td>${escapeHTML(transaction.description)}</td>

                    <td>${escapeHTML(transaction.category)}</td>

                    <td>${formattedDate}</td>

                    <td>
                        <span class="${isIncome ? "income-badge" : "expense-badge"}">
                            ${isIncome ? "Income" : "Expense"}
                        </span>
                    </td>

                    <td class="${isIncome ? "income-amount" : "expense-amount"}">
                        ${isIncome ? "+" : "-"}${formatCurrency(transaction.amount)}
                    </td>

                    <td>
                        <button
                            type="button"
                            class="edit-btn"
                            data-action="edit"
                            data-id="${escapeHTML(transaction.id)}">
                            Edit
                        </button>

                        <button
                            type="button"
                            class="delete-btn"
                            data-action="delete"
                            data-id="${escapeHTML(transaction.id)}">
                            Delete
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
}


function resetTransactionForm() {
    editingTransactionId = null;

    form.reset();

    document.querySelector(
        'input[name="transaction-type"][value="income"]'
    ).checked = true;

    setDefaultDate();

    submitButton.innerHTML = `
        <span>＋</span>
        Add Transaction
    `;

    document.querySelector(".transaction-heading h2").textContent =
        "Add Transaction";

    feedback.textContent = "";
}


function addOrUpdateTransaction(event) {
    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const category = categoryInput.value;
    const date = dateInput.value;
    const type = getTransactionType();

    if (!description || !category || !date || amount <= 0 || !Number.isFinite(amount)) {
        showMessage("Please enter valid transaction details.", "#EF4444");
        return;
    }

    if (editingTransactionId !== null) {

        transactions = transactions.map(transaction => {

            if (transaction.id === editingTransactionId) {
                return {
                    ...transaction,
                    description,
                    amount,
                    category,
                    date,
                    type
                };
            }

            return transaction;
        });

        showMessage("Transaction updated successfully!");

    } else {

        const newTransaction = {
            id: Date.now().toString() + Math.random().toString(16).slice(2),
            description,
            amount,
            category,
            date,
            type
        };

        transactions.push(newTransaction);

        showMessage("Transaction added successfully!");
    }

    saveTransactions();

    renderApplication();

    resetTransactionForm();
}


function editTransaction(id) {
    const transaction = transactions.find(
        item => item.id === id
    );

    if (!transaction) return;

    editingTransactionId = id;

    descriptionInput.value = transaction.description;
    amountInput.value = transaction.amount;
    categoryInput.value = transaction.category;
    dateInput.value = transaction.date;

    document.querySelector(
        `input[name="transaction-type"][value="${transaction.type}"]`
    ).checked = true;

    submitButton.innerHTML = `
        <span>✓</span>
        Update Transaction
    `;

    document.querySelector(".transaction-heading h2").textContent =
        "Edit Transaction";

    feedback.textContent = "You are editing an existing transaction.";

    feedback.style.color = "#5145E8";

    document.getElementById("transactions").scrollIntoView({
        behavior: "smooth"
    });

    descriptionInput.focus();
}


function deleteTransaction(id) {
    transactions = transactions.filter(
        transaction => transaction.id !== id
    );

    if (editingTransactionId === id) {
        resetTransactionForm();
    }

    saveTransactions();

    renderApplication();

    showMessage("Transaction deleted successfully!");
}


function handleTableActions(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit") {
        editTransaction(id);
    }

    if (action === "delete") {
        deleteTransaction(id);
    }
}


function getCurrentMonthTransactions() {
    const today = new Date();

    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    return transactions.filter(transaction => {
        const transactionDate = new Date(
            transaction.date + "T00:00:00"
        );

        return (
            transactionDate.getMonth() === currentMonth &&
            transactionDate.getFullYear() === currentYear
        );
    });
}


function renderAnalytics() {
    const monthlyTransactions = getCurrentMonthTransactions();

    const monthlyIncome = monthlyTransactions
        .filter(transaction => transaction.type === "income")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const monthlyExpenses = monthlyTransactions
        .filter(transaction => transaction.type === "expense")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const monthlySummary = document.querySelectorAll(
        ".monthly-summary .summary-card h2"
    );

    monthlySummary[0].textContent = formatCurrency(monthlyIncome);
    monthlySummary[1].textContent = formatCurrency(monthlyExpenses);
    monthlySummary[2].textContent =
        formatCurrency(monthlyIncome - monthlyExpenses);

    renderCharts(monthlyTransactions);
    renderCategorySpending(monthlyTransactions);
}


function renderCharts(monthlyTransactions) {
    const incomeTransactions = monthlyTransactions.filter(
        transaction => transaction.type === "income"
    );

    const expenseTransactions = monthlyTransactions.filter(
        transaction => transaction.type === "expense"
    );

    updateChart(".income-chart", incomeTransactions);
    updateChart(".expense-chart", expenseTransactions);
}


function updateChart(selector, data) {
    const chart = document.querySelector(selector);

    const totals = {};

    data.forEach(transaction => {
        totals[transaction.category] =
            (totals[transaction.category] || 0) + transaction.amount;
    });

    const total = Object.values(totals).reduce(
        (sum, amount) => sum + amount,
        0
    );

    if (total === 0) {
        chart.style.background = "#E2E8F0";
        return;
    }

    let currentPercentage = 0;

    const gradients = Object.entries(totals).map(([category, amount]) => {

        const categoryIndex = categories.indexOf(category);
        const color = categoryColors[categoryIndex] || "#64748B";

        const percentage = (amount / total) * 100;

        const start = currentPercentage;
        currentPercentage += percentage;

        return `${color} ${start}% ${currentPercentage}%`;
    });

    chart.style.background = `conic-gradient(${gradients.join(", ")})`;
}


function renderCategorySpending(monthlyTransactions) {
    const spendingContainer = document.querySelector(".category-spending");

    const expenses = monthlyTransactions.filter(
        transaction => transaction.type === "expense"
    );

    const spending = {};

    expenses.forEach(transaction => {
        spending[transaction.category] =
            (spending[transaction.category] || 0) + transaction.amount;
    });

    const sortedSpending = Object.entries(spending)
        .sort((a, b) => b[1] - a[1]);

    const totalExpenses = expenses.reduce(
        (total, transaction) => total + transaction.amount,
        0
    );

    if (sortedSpending.length === 0) {
        spendingContainer.innerHTML = `
            <p style="color:#64748B; font-size:14px;">
                No expenses recorded this month.
            </p>
        `;

        return;
    }

    spendingContainer.innerHTML = sortedSpending.map(
        ([category, amount]) => {

            const percentage = totalExpenses > 0
                ? (amount / totalExpenses) * 100
                : 0;

            const categoryIndex = categories.indexOf(category);
            const color = categoryColors[categoryIndex] || "#64748B";

            return `
                <div class="spending-item">

                    <div class="spending-info">
                        <span>${escapeHTML(category)}</span>
                        <span>${formatCurrency(amount)}</span>
                    </div>

                    <div class="progress-bar">
                        <div class="progress"
                            style="width:${percentage}%; background-color:${color};">
                        </div>
                    </div>

                </div>
            `;
        }
    ).join("");
}


function changeCurrency() {
    selectedCurrency = currencySelect.value;

    localStorage.setItem(CURRENCY_KEY, selectedCurrency);

    renderApplication();

    showMessage("Currency updated successfully!");
}


function clearAllRecords() {
    transactions = [];

    saveTransactions();

    resetTransactionForm();

    renderApplication();

    showMessage("All financial records have been cleared!");
}


function renderApplication() {
    renderDashboard();
    renderTransactionHistory();
    renderAnalytics();
}


// Event Listeners

form.addEventListener("submit", addOrUpdateTransaction);

form.addEventListener("reset", () => {
    editingTransactionId = null;

    setTimeout(() => {
        submitButton.innerHTML = `
            <span>＋</span>
            Add Transaction
        `;

        document.querySelector(".transaction-heading h2").textContent =
            "Add Transaction";

        feedback.textContent = "";
        setDefaultDate();
    }, 0);
});

tableBody.addEventListener("click", handleTableActions);

searchInput.addEventListener("input", renderTransactionHistory);

filterSelects.forEach(select => {
    select.addEventListener("change", renderTransactionHistory);
});

resetButton.addEventListener("click", () => {
    resetTransactionForm();
});

clearRecordsButton.addEventListener("click", clearAllRecords);

currencySelect.addEventListener("change", changeCurrency);


// Initialize Application

setupCategories();

currencySelect.value = selectedCurrency;

setDefaultDate();

renderApplication();
