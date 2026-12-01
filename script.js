
/* ==========================================
   PANKAJ HOTEL
   ORDER & BILLING MANAGEMENT SYSTEM
   MENU SOURCE: menu.txt
========================================== */

// SETTINGS

const TOTAL_TABLES = 15;
const STORAGE_KEY = "pankajHotelData";


// APPLICATION DATA

let menuItems = [];
let orders = {};
let sales = [];

let selectedTable = null;
let activeCategory = "All";


// LOAD SAVED DATA

function loadData() {
    try {
        const savedData = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        if (savedData) {
            orders = savedData.orders || {};
            sales = Array.isArray(savedData.sales)
                ? savedData.sales : [];
        }

    } catch (error) {
        console.error("Could not load saved data:", error);
    }

    // Initialize all 15 tables
    for (let i = 1; i <= TOTAL_TABLES; i++) {
        if (!Array.isArray(orders[i])) {
            orders[i] = [];
        }
    }
}


// SAVE DATA

function saveData() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({
                orders,
                sales
            })
        );

    } catch (error) {
        alert("Unable to save data. Check browser storage.");
        console.error(error);
    }
}


// LOAD MENU FROM TEXT FILE

async function loadMenuFromText() {

    try {
        const response = await fetch(
            "./menu.txt?v=" + Date.now()
        );

        if (!response.ok) {
            throw new Error("Could not load menu.txt");
        }

        const text = await response.text();

        const items = [];
        let category = "Other";

        text.split(/\r?\n/).forEach(line => {

            line = line.trim();

            if (!line) return;

            // Read category
            if (
                line.startsWith("[") &&
                line.endsWith("]")
            ) {
                category = line.slice(1, -1).trim();
                return;
            }

            // Read item and price
            const parts = line.split("|");

            if (parts.length !== 2) return;

            const name = parts[0].trim();
            const price = Number(parts[1].trim());

            if (
                name &&
                Number.isFinite(price) &&
                price > 0
            ) {
                items.push({
                    name,
                    price,
                    category
                });
            }
        });

        if (items.length === 0) {
            throw new Error("No valid menu items found.");
        }

        menuItems = items;

        console.log(
            "Menu loaded successfully:",
            menuItems.length,
            "items"
        );

    } catch (error) {

        menuItems = [];

        console.error("Menu loading failed:", error);

        alert(
            "Menu loading failed!\n\n" +
            "Please check whether menu.txt is uploaded " +
            "to the GitHub repository root."
        );
    }
}


// SECURITY HELPER

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// MONEY FORMAT

function formatMoney(amount) {
    return "₹" + Number(amount).toFixed(2);
}


// DATE

function updateDate() {

    const dateElement =
        document.getElementById("currentDate");

    if (!dateElement) return;

    dateElement.textContent =
        new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}


// NAVIGATION

function setupNavigation() {

    const buttons = document.querySelectorAll(".nav-btn");

    buttons.forEach(button => {

        button.addEventListener("click", () => {

            const pageName = button.dataset.page;

            document.querySelectorAll(".nav-btn")
                .forEach(btn => btn.classList.remove("active"));

            document.querySelectorAll(".page")
                .forEach(page => page.classList.remove("active"));

            button.classList.add("active");

            const targetPage =
                document.getElementById(pageName);

            if (targetPage) {
                targetPage.classList.add("active");
            }

            if (pageName === "orders") {
                renderOrders();
            }

            if (pageName === "menu") {
                renderAdminMenu();
            }

            if (pageName === "tables") {
                renderTableManagement();
            }

            if (pageName === "sales") {
                renderSales();
            }
        });
    });
}


// TABLE SELECTION - 15 TABLE CARDS

function renderTableSelection() {

    const container =
        document.getElementById("tableSelection");

    if (!container) return;

    container.innerHTML = "";

    for (let i = 1; i <= TOTAL_TABLES; i++) {

        const isOccupied = orders[i].length > 0;

        const card = document.createElement("button");

        card.type = "button";

        card.className =
            "table-card" +
            (selectedTable === i ? " active" : "") +
            (isOccupied ? " occupied" : "");

        card.innerHTML = `
            <p>Table ${i}</p>
            <span>
                ${isOccupied ? "Occupied" : "Available"}
            </span>
        `;

        card.addEventListener("click", () => {
            selectedTable = i;
            renderOrders();
        });

        container.appendChild(card);
    }
}


// FOOD CATEGORIES

function renderCategories() {

    const container =
        document.getElementById("menuCategories");

    if (!container) return;

    const categories = [
        "All",
        ...new Set(menuItems.map(item => item.category))
    ];

    if (!categories.includes(activeCategory)) {
        activeCategory = "All";
    }

    container.innerHTML = "";

    categories.forEach(category => {

        const button = document.createElement("button");

        button.className =
            "category-btn" +
            (activeCategory === category ? " active" : "");

        button.textContent = category;

        button.addEventListener("click", () => {
            activeCategory = category;
            renderMenu();
        });

        container.appendChild(button);
    });
}


// DISPLAY FOOD MENU + SEARCH

function renderMenu() {

    renderCategories();

    const container =
        document.getElementById("foodMenu");

    const searchInput =
        document.getElementById("menuSearch");

    if (!container) return;

    const searchText = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    container.innerHTML = "";

    let filteredItems;

    // Search across all categories
    if (searchText) {

        filteredItems = menuItems.filter(item =>
            item.name.toLowerCase().includes(searchText) ||
            item.category.toLowerCase().includes(searchText)
        );

    } else {

        filteredItems = activeCategory === "All"
            ? menuItems
            : menuItems.filter(
                item => item.category === activeCategory
            );
    }

    if (filteredItems.length === 0) {

        container.innerHTML = searchText
            ? "<p>No matching food items found.</p>"
            : "<p>No food items available.</p>";

        return;
    }

    filteredItems.forEach(item => {

        const index = menuItems.indexOf(item);

        const card = document.createElement("div");

        card.className = "food-card";

        card.innerHTML = `
            <h4>${escapeHTML(item.name)}</h4>

            <p class="price">
                ${formatMoney(item.price)}
            </p>

            <button data-add-item="${index}">
                + Add to Order
            </button>
        `;

        container.appendChild(card);
    });
}


// ADD FOOD TO ORDER

function addItem(index) {

    if (!selectedTable) {
        alert("Please select a table first.");
        return;
    }

    const item = menuItems[index];

    if (!item) return;

    const cart = orders[selectedTable];

    const existingItem = cart.find(
        product => product.name === item.name
    );

    if (existingItem) {

        existingItem.qty++;

    } else {

        cart.push({
            name: item.name,
            price: item.price,
            category: item.category,
            qty: 1
        });
    }

    saveData();
    renderOrders();
}


// CHANGE QUANTITY

function changeQty(index, amount) {

    if (!selectedTable) return;

    const cart = orders[selectedTable];

    if (!cart[index]) return;

    cart[index].qty += amount;

    if (cart[index].qty <= 0) {
        cart.splice(index, 1);
    }

    saveData();
    renderOrders();
}


// CALCULATE TOTAL

function calculateTotal(tableNumber) {

    return orders[tableNumber].reduce(
        (total, item) =>
            total + item.price * item.qty,
        0
    );
}


// DISPLAY CURRENT BILL

function renderBill() {

    const title =
        document.getElementById("selectedTableTitle");

    const container =
        document.getElementById("orderItems");

    const subtotalElement =
        document.getElementById("subtotal");

    const totalElement =
        document.getElementById("grandTotal");

    if (!selectedTable) {

        title.textContent = "Select a Table";

        container.textContent =
            "Please select a table.";

        subtotalElement.textContent = formatMoney(0);
        totalElement.textContent = formatMoney(0);

        return;
    }

    title.textContent =
        `Table ${selectedTable} - Current Bill`;

    const cart = orders[selectedTable];

    container.innerHTML = "";

    if (cart.length === 0) {
        container.textContent = "No items added yet.";
    }

    cart.forEach((item, index) => {

        const div = document.createElement("div");

        div.className = "order-item";

        div.innerHTML = `
            <div>
                <h4>${escapeHTML(item.name)}</h4>

                <p>
                    ${formatMoney(item.price)} × ${item.qty}
                </p>
            </div>

            <div class="quantity-controls">

                <button
                    data-quantity="${index}"
                    data-amount="-1">
                    −
                </button>

                <span>${item.qty}</span>

                <button
                    data-quantity="${index}"
                    data-amount="1">
                    +
                </button>

            </div>
        `;

        container.appendChild(div);
    });

    const total = calculateTotal(selectedTable);

    subtotalElement.textContent = formatMoney(total);
    totalElement.textContent = formatMoney(total);
}


// RENDER ORDERS PAGE

function renderOrders() {

    renderTableSelection();
    renderMenu();
    renderBill();
}


// SAVE ORDER

function saveOrder() {

    if (!selectedTable) {
        alert("Select a table first.");
        return;
    }

    if (orders[selectedTable].length === 0) {
        alert("Add food items before saving.");
        return;
    }

    saveData();

    alert(
        `Table ${selectedTable} order saved successfully!`
    );

    renderOrders();
}


// COMPLETE BILL

function checkout() {

    if (!selectedTable) {
        alert("Please select a table.");
        return;
    }

    const cart = orders[selectedTable];

    if (cart.length === 0) {
        alert("No items in this bill!");
        return;
    }

    const total = calculateTotal(selectedTable);

    const confirmed = confirm(
        `PANKAJ HOTEL\n\n` +
        `Table: ${selectedTable}\n` +
        `Total Bill: ${formatMoney(total)}\n\n` +
        `Confirm payment and close this bill?`
    );

    if (!confirmed) return;

    sales.push({
        id: Date.now(),
        table: selectedTable,
        items: JSON.parse(JSON.stringify(cart)),
        total: total,
        date: new Date().toISOString()
    });

    orders[selectedTable] = [];

    saveData();

    alert(
        `Payment completed!\n\n` +
        `Table ${selectedTable} is now available.`
    );

    renderOrders();
}


// ADMIN MENU FORM

function setupAdminForm() {

    const form =
        document.getElementById("addFoodForm");

    if (!form) return;

    form.addEventListener("submit", event => {

        event.preventDefault();

        alert(
            "Menu is managed through menu.txt.\n\n" +
            "Edit menu.txt in your GitHub repository " +
            "to add, change or remove food items."
        );
    });
}


// ADMIN - DISPLAY MENU

function renderAdminMenu() {

    const container =
        document.getElementById("adminFoodList");

    if (!container) return;

    container.innerHTML = "";

    if (menuItems.length === 0) {

        container.innerHTML =
            "<p>No menu items loaded from menu.txt.</p>";

        return;
    }

    menuItems.forEach(item => {

        const div = document.createElement("div");

        div.className = "admin-food-item";

        div.innerHTML = `
            <div>
                <h4>${escapeHTML(item.name)}</h4>

                <p>
                    ${escapeHTML(item.category)} ·
                    ${formatMoney(item.price)}
                </p>
            </div>
        `;

        container.appendChild(div);
    });
}


// TABLE MANAGEMENT - 15 TABLE CARDS

function renderTableManagement() {

    const container =
        document.getElementById("tableManagementGrid");

    if (!container) return;

    container.innerHTML = "";

    let occupied = 0;

    for (let i = 1; i <= TOTAL_TABLES; i++) {

        const isOccupied = orders[i].length > 0;

        if (isOccupied) occupied++;

        const card = document.createElement("button");

        card.type = "button";

        card.className =
            "table-card" +
            (isOccupied ? " occupied" : "");

        card.innerHTML = `
            <p>Table ${i}</p>

            <span>
                ${isOccupied ? "Occupied" : "Available"}
            </span>

            ${isOccupied
                ? `<span>${formatMoney(calculateTotal(i))}</span>`
                : ""}
        `;

        card.addEventListener("click", () => {

            selectedTable = i;

            document.querySelector(
                '[data-page="orders"]'
            ).click();
        });

        container.appendChild(card);
    }

    document.getElementById("totalTables").textContent =
        TOTAL_TABLES;

    document.getElementById("occupiedTables").textContent =
        occupied;

    document.getElementById("availableTables").textContent =
        TOTAL_TABLES - occupied;
}


// SALES MANAGEMENT

function renderSales() {

    const today = new Date().toDateString();

    const todayTransactions = sales.filter(
        sale =>
            new Date(sale.date).toDateString() === today
    );

    const revenue = todayTransactions.reduce(
        (sum, sale) => sum + sale.total,
        0
    );

    document.getElementById("todaySales").textContent =
        formatMoney(revenue);

    document.getElementById("completedOrders").textContent =
        todayTransactions.length;

    const container =
        document.getElementById("salesHistory");

    container.innerHTML = "";

    if (sales.length === 0) {
        container.textContent = "No transactions yet.";
        return;
    }

    [...sales].reverse().forEach(sale => {

        const div = document.createElement("div");

        div.className = "admin-food-item";

        const date =
            new Date(sale.date).toLocaleString("en-IN");

        div.innerHTML = `
            <div>
                <h4>Table ${sale.table}</h4>

                <p>${date}</p>

                <p>
                    ${sale.items.map(item =>
                        `${escapeHTML(item.name)} × ${item.qty}`
                    ).join(", ")}
                </p>
            </div>

            <strong>${formatMoney(sale.total)}</strong>
        `;

        container.appendChild(div);
    });
}


// EVENT LISTENERS

function setupEventListeners() {

    // Add food to order

    document.getElementById("foodMenu")
        .addEventListener("click", event => {

            const button =
                event.target.closest("[data-add-item]");

            if (button) {
                addItem(Number(button.dataset.addItem));
            }
        });


    // Change item quantity

    document.getElementById("orderItems")
        .addEventListener("click", event => {

            const button =
                event.target.closest("[data-quantity]");

            if (button) {

                changeQty(
                    Number(button.dataset.quantity),
                    Number(button.dataset.amount)
                );
            }
        });


    // MENU SEARCH

    const searchInput =
        document.getElementById("menuSearch");

    if (searchInput) {

        searchInput.addEventListener("input", () => {
            renderMenu();
        });
    }


    // Save order

    document.getElementById("saveOrderBtn")
        .addEventListener("click", saveOrder);


    // Complete bill

    document.getElementById("completeBillBtn")
        .addEventListener("click", checkout);
}


// APPLICATION START

async function initApp() {

    // Load saved orders and sales
    loadData();

    // Load menu from menu.txt
    await loadMenuFromText();

    // Start application
    updateDate();

    setupNavigation();

    setupAdminForm();

    setupEventListeners();

    renderOrders();

    renderAdminMenu();

    renderTableManagement();

    renderSales();

    console.log(
        "Pankaj Hotel system initialized successfully with 15 tables."
    );
}


// RUN APPLICATION

initApp();
