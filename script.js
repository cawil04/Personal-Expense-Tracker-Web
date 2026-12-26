
/* ==========================================
   1. SELECT HTML ELEMENTS
========================================== */

const transactionForm = document.querySelector(".transaction-form");

const descriptionInput = document.getElementById("transaction-description");
const amountInput = document.getElementById("transaction-amount");
const categoryInput = document.getElementById("transaction-category");
const dateInput = document.getElementById("transaction-date");

const transactionTable = document.querySelector(".transactions-table tbody");

const searchInput = document.querySelector(".search-box input");
const filterSelects = document.querySelectorAll(".transactions-controls select");

const clearRecordsBtn = document.querySelector(".clear-records-btn");
const resetBtn = document.querySelector(".reset-btn");
const submitBtn = document.querySelector(".submit-transaction-btn");

const currencySelect = document.querySelector(".setting-control select");


/* ==========================================
   2. LOCAL STORAGE
   Save and retrieve transactions from browser
========================================== */

// Get previously saved transactions from Local Storage
let transactions = JSON.parse(
    localStorage.getItem("expenseTrackerTransactions")
) || [];

// Save all transactions into Local Storage
function saveTransactions() {

    localStorage.setItem(
        "expenseTrackerTransactions",
        JSON.stringify(transactions)
    );

}


/* ==========================================
   3. EDIT TRANSACTION TRACKING
========================================== */

// Store the ID of the transaction being edited
let editingTransactionId = null;


/* ==========================================
   4. FORMAT CURRENCY
========================================== */

function formatCurrency(amount) {

    const currency = currencySelect.value;

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency
    }).format(amount);

}


/* ==========================================
   5. SET TODAY'S DATE
========================================== */

const today = new Date();

const localDate =
    today.getFullYear() + "-" +
    String(today.getMonth() + 1).padStart(2, "0") + "-" +
    String(today.getDate()).padStart(2, "0");

dateInput.value = localDate;


/* ==========================================
   6. ADD NEW TRANSACTION
========================================== */

transactionForm.addEventListener("submit", function (event) {

    // Prevent the page from refreshing
    event.preventDefault();

    // Get the selected transaction type
    const selectedType = document.querySelector(
        'input[name="transaction-type"]:checked'
    );

    // Collect transaction information
    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const category = categoryInput.value;
    const date = dateInput.value;
    const type = selectedType.value;

    // Check transaction information
    if (!description || amount <= 0 || !category || !date) {
        return;
    }

    // EDIT EXISTING TRANSACTION
    if (editingTransactionId !== null) {

        transactions = transactions.map(function (transaction) {

            if (transaction.id === editingTransactionId) {

                return {
                    ...transaction,
                    description: description,
                    amount: amount,
                    category: category,
                    date: date,
                    type: type
                };

            }

            return transaction;

        });

        // Return form to Add Transaction mode
        editingTransactionId = null;
        submitBtn.innerHTML = "<span>＋</span> Add Transaction";

    }

    // ADD NEW TRANSACTION
    else {

        const newTransaction = {

            id: crypto.randomUUID(),

            description: description,

            amount: amount,

            category: category,

            date: date,

            type: type

        };

        // Add new transaction to the array
        transactions.push(newTransaction);

    }

    // Save changes to Local Storage
    saveTransactions();

    // Update transaction history
    displayTransactions();

    // Update dashboard calculations
    updateDashboard();

    // Clear form fields
    transactionForm.reset();

    // Set today's date again
    dateInput.value = localDate;

});


/* ==========================================
   7. DISPLAY TRANSACTION HISTORY
========================================== */

function displayTransactions() {

    // Remove old table rows
    transactionTable.innerHTML = "";

    // Get current search and filter values
    const searchValue = searchInput.value.toLowerCase();

    const typeValue = filterSelects[0].value.toLowerCase();

    const categoryValue = filterSelects[1].value.toLowerCase();

    // Filter transactions
    const filteredTransactions = transactions.filter(function (transaction) {

        const matchesSearch =
            transaction.description.toLowerCase().includes(searchValue);

        const matchesType =
            typeValue === "" || transaction.type === typeValue;

        const normalizedCategory = transaction.category.toLowerCase();

        const matchesCategory =
            categoryValue === "" ||
            normalizedCategory === categoryValue ||
            (categoryValue === "transport" && normalizedCategory === "transportation");

        return matchesSearch && matchesType && matchesCategory;

    });

    // Display empty message when no transactions exist
    if (filteredTransactions.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 6;

        cell.textContent = "No transactions found.";

        cell.style.textAlign = "center";

        row.appendChild(cell);

        transactionTable.appendChild(row);

        return;

    }

    // Display every matching transaction
    filteredTransactions.forEach(function (transaction) {

        const row = document.createElement("tr");

        const descriptionCell = document.createElement("td");
        descriptionCell.textContent = transaction.description;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = transaction.category;

        const dateCell = document.createElement("td");
        dateCell.textContent = new Date(
            transaction.date + "T00:00:00"
        ).toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric"
        });

        const typeCell = document.createElement("td");

        const typeBadge = document.createElement("span");

        typeBadge.textContent =
            transaction.type === "income" ? "Income" : "Expense";

        typeBadge.className =
            transaction.type === "income"
                ? "income-badge"
                : "expense-badge";

        typeCell.appendChild(typeBadge);

        const amountCell = document.createElement("td");

        amountCell.textContent =
            (transaction.type === "income" ? "+" : "-") +
            formatCurrency(transaction.amount);

        amountCell.className =
            transaction.type === "income"
                ? "income-amount"
                : "expense-amount";

        const actionsCell = document.createElement("td");

        // Create Edit button
        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.className = "edit-btn";

        editButton.type = "button";

        editButton.dataset.action = "edit";

        editButton.dataset.id = transaction.id;

        // Create Delete button
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-btn";

        deleteButton.type = "button";

        deleteButton.dataset.action = "delete";

        deleteButton.dataset.id = transaction.id;

        actionsCell.appendChild(editButton);

        actionsCell.appendChild(deleteButton);

        // Add all cells to the table row
        row.appendChild(descriptionCell);

        row.appendChild(categoryCell);

        row.appendChild(dateCell);

        row.appendChild(typeCell);

        row.appendChild(amountCell);

        row.appendChild(actionsCell);

        // Add the row to transaction history
        transactionTable.appendChild(row);

    });

}


/* ==========================================
   8. EDIT AND DELETE TRANSACTIONS
========================================== */

transactionTable.addEventListener("click", function (event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const transactionId = button.dataset.id;

    const action = button.dataset.action;

    const transaction = transactions.find(function (item) {

        return item.id === transactionId;

    });

    if (!transaction) return;


    // EDIT TRANSACTION
    if (action === "edit") {

        editingTransactionId = transaction.id;

        // Put existing information into the form
        descriptionInput.value = transaction.description;

        amountInput.value = transaction.amount;

        categoryInput.value = transaction.category;

        dateInput.value = transaction.date;

        document.querySelector(
            `input[name="transaction-type"][value="${transaction.type}"]`
        ).checked = true;

        // Change button text
        submitBtn.innerHTML = "<span>✓</span> Update Transaction";

        // Move to transaction form
        transactionForm.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    }


    // DELETE TRANSACTION
    if (action === "delete") {

        const confirmDelete = confirm(
            "Are you sure you want to delete this transaction?"
        );

        if (!confirmDelete) return;

        // Remove only the selected transaction
        transactions = transactions.filter(function (item) {

            return item.id !== transactionId;

        });

        // Save updated records
        saveTransactions();

        // Refresh history and dashboard
        displayTransactions();

        updateDashboard();

    }

});


/* ==========================================
   9. UPDATE DASHBOARD
========================================== */

function updateDashboard() {

    // Calculate total income
    const totalIncome = transactions
        .filter(item => item.type === "income")
        .reduce((total, item) => total + item.amount, 0);

    // Calculate total expenses
    const totalExpenses = transactions
        .filter(item => item.type === "expense")
        .reduce((total, item) => total + item.amount, 0);

    // Calculate remaining balance
    const remainingBalance = totalIncome - totalExpenses;

    // Update dashboard cards
    document.getElementById("total-income").textContent =
        formatCurrency(totalIncome);

    document.getElementById("total-expenses").textContent =
        formatCurrency(totalExpenses);

    document.getElementById("total-balance").textContent =
        formatCurrency(remainingBalance);

    // Update financial summary
    document.getElementById("summary-income").textContent =
        formatCurrency(totalIncome);

    document.getElementById("summary-expenses").textContent =
        formatCurrency(totalExpenses);

    document.getElementById("summary-remaining").textContent =
        formatCurrency(remainingBalance);

}


/* ==========================================
   10. SEARCH TRANSACTIONS
========================================== */

searchInput.addEventListener("input", function () {

    displayTransactions();

});


/* ==========================================
   11. FILTER TRANSACTIONS
========================================== */

filterSelects.forEach(function (select) {

    select.addEventListener("change", function () {

        displayTransactions();

    });

});


/* ==========================================
   12. CLEAR FORM
========================================== */

resetBtn.addEventListener("click", function () {

    editingTransactionId = null;

    submitBtn.innerHTML = "<span>＋</span> Add Transaction";

    setTimeout(function () {

        dateInput.value = localDate;

    }, 0);

});


/* ==========================================
   13. CLEAR ALL FINANCIAL RECORDS
========================================== */

clearRecordsBtn.addEventListener("click", function () {

    const confirmClear = confirm(
        "Are you sure you want to delete ALL financial records?"
    );

    if (!confirmClear) return;

    // Remove every transaction from the array
    transactions = [];

    // Update Local Storage with an empty array
    saveTransactions();

    // Refresh history and dashboard
    displayTransactions();

    updateDashboard();

    // Reset the form
    transactionForm.reset();

    editingTransactionId = null;

    submitBtn.innerHTML = "<span>＋</span> Add Transaction";

    dateInput.value = localDate;

});


/* ==========================================
   14. CHANGE CURRENCY
========================================== */

currencySelect.addEventListener("change", function () {

    updateDashboard();

    displayTransactions();

});


/* ==========================================
   15. LOAD SAVED DATA WHEN PROJECT OPENS
========================================== */

// Retrieve and display saved transactions
displayTransactions();

// Calculate dashboard using saved transactions
updateDashboard();
