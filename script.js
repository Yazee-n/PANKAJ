
/* ==========================================
   PANKAJ HOTEL
   ORDER & BILLING MANAGEMENT SYSTEM
========================================== */

// SETTINGS

const TOTAL_TABLES = 8;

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
            menuItems = Array.isArray(savedData.menuItems)
                ? savedData.menuItems : [];

            orders = savedData.orders || {};

            sales = Array.isArray(savedData.sales)
                ? savedData.sales : [];
        }
    } catch (error) {
        console.error("Could not load saved data:", error);
    }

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
                menuItems,
                orders,
                sales
            })
        );
    } catch (error) {
        alert("Unable to save data. Check browser storage.");
        console.error(error);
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
    const dateElement = document.getElementById("currentDate");

    dateElement.textContent = new Date().toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "short",
            year: "numeric"
        }
    );
}


// NAVIGATION

function setupNavigation() {
    const buttons = document.querySelectorAll(".nav-btn");

    buttons.forEach(button => {
        button.addEventListener("click", () => {

            const pageName = button.dataset.page;

            document.querySelectorAll(".nav-btn").forEach(btn => {
                btn.classList.remove("active");
            });

            document.querySelectorAll(".page").forEach(page => {
                page.classList.remove("active");
            });

            button.classList.add("active");

            document.getElementById(pageName).classList.add("active");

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


// TABLE SELECTION

function renderTableSelection() {
    const container = document.getElementById("tableSelection");

    container.innerHTML = "";

    for (let i = 1; i <= TOTAL_TABLES; i++) {

        const isOccupied = orders[i].length > 0;

        const card = document.createElement("button");

        card.className =
            "table-card" +
            (selectedTable === i ? " active" : "") +
            (isOccupied ? " occupied" : "");

        card.innerHTML = `
            <p>Table ${i}</p>
            <span>${isOccupied ? "Occupied" : "Available"}</span>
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

    const container = document.getElementById("menuCategories");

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


// DISPLAY FOOD MENU

function renderMenu() {

    renderCategories();

    const container = document.getElementById("foodMenu");

    container.innerHTML = "";

    const filteredItems = activeCategory === "All"
        ? menuItems
        : menuItems.filter(item => item.category === activeCategory);

    if (filteredItems.length === 0) {
        container.innerHTML = "<p>No food items available.</p>";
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
        (total, item) => total + item.price * item.qty,
        0
    );
}


// DISPLAY CURRENT BILL

function renderBill() {

    const title = document.getElementById("selectedTableTitle");

    const container = document.getElementById("orderItems");

    const subtotalElement = document.getElementById("subtotal");

    const totalElement = document.getElementById("grandTotal");

    if (!selectedTable) {

        title.textContent = "Select a Table";

        container.textContent = "Please select a table.";

        subtotalElement.textContent = formatMoney(0);

        totalElement.textContent = formatMoney(0);

        return;
    }

    title.textContent = `Table ${selectedTable} - Current Bill`;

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

                <button data-quantity="${index}" data-amount="-1">
                    −
                </button>

                <span>${item.qty}</span>

                <button data-quantity="${index}" data-amount="1">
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

    alert(`Table ${selectedTable} order saved successfully!`);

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


// ADMIN - ADD FOOD

function setupAdminForm() {

    const form = document.getElementById("addFoodForm");

    form.addEventListener("submit", event => {

        event.preventDefault();

        const name = document.getElementById("foodName").value.trim();

        const price = Number(
            document.getElementById("foodPrice").value
        );

        const category = document.getElementById("foodCategory").value.trim();

        if (!name || !category || !Number.isFinite(price) || price <= 0) {
            alert("Please enter valid food details.");
            return;
        }

        const duplicate = menuItems.some(
            item => item.name.toLowerCase() === name.toLowerCase()
        );

        if (duplicate) {
            alert("This food item already exists.");
            return;
        }

        menuItems.push({
            name,
            price,
            category
        });

        saveData();

        form.reset();

        activeCategory = "All";

        renderAdminMenu();

        alert(`${name} added successfully!`);
    });
}


// ADMIN - DISPLAY MENU

function renderAdminMenu() {

    const container = document.getElementById("adminFoodList");

    container.innerHTML = "";

    if (menuItems.length === 0) {

        container.innerHTML = "<p>No menu items added yet.</p>";

        return;
    }

    menuItems.forEach((item, index) => {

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

            <div class="admin-actions">

                <button data-edit-item="${index}">
                    Edit
                </button>

                <button class="delete-btn" data-delete-item="${index}">
                    Delete
                </button>

            </div>
        `;

        container.appendChild(div);
    });
}


// ADMIN - EDIT FOOD

function editFood(index) {

    const item = menuItems[index];

    if (!item) return;

    const newName = prompt("Enter food name:", item.name);

    if (newName === null) return;

    const name = newName.trim();

    if (!name) {
        alert("Food name cannot be empty.");
        return;
    }

    const newPrice = prompt("Enter food price:", item.price);

    if (newPrice === null) return;

    const price = Number(newPrice);

    if (!Number.isFinite(price) || price <= 0) {
        alert("Enter a valid price.");
        return;
    }

    const newCategory = prompt("Enter category:", item.category);

    if (newCategory === null) return;

    const category = newCategory.trim();

    if (!category) {
        alert("Category cannot be empty.");
        return;
    }

    menuItems[index] = {
        name,
        price,
        category
    };

    // Update prices in existing unpaid orders
    for (let i = 1; i <= TOTAL_TABLES; i++) {
        orders[i].forEach(orderItem => {
            if (orderItem.name === item.name) {
                orderItem.name = name;
                orderItem.price = price;
                orderItem.category = category;
            }
        });
    }

    saveData();

    renderAdminMenu();
    renderOrders();
}


// ADMIN - DELETE FOOD

function deleteFood(index) {

    const item = menuItems[index];

    if (!item) return;

    const confirmed = confirm(
        `Delete ${item.name} from the menu?`
    );

    if (!confirmed) return;

    menuItems.splice(index, 1);

    saveData();

    renderAdminMenu();
    renderOrders();
}


// TABLE MANAGEMENT

function renderTableManagement() {

    const container = document.getElementById("tableManagementGrid");

    container.innerHTML = "";

    let occupied = 0;

    for (let i = 1; i <= TOTAL_TABLES; i++) {

        const isOccupied = orders[i].length > 0;

        if (isOccupied) occupied++;

        const card = document.createElement("button");

        card.className =
            "table-card" + (isOccupied ? " occupied" : "");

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

            document.querySelector('[data-page="orders"]').click();
        });

        container.appendChild(card);
    }

    document.getElementById("totalTables").textContent = TOTAL_TABLES;

    document.getElementById("occupiedTables").textContent = occupied;

    document.getElementById("availableTables").textContent =
        TOTAL_TABLES - occupied;
}


// SALES MANAGEMENT

function renderSales() {

    const today = new Date().toDateString();

    const todayTransactions = sales.filter(
        sale => new Date(sale.date).toDateString() === today
    );

    const revenue = todayTransactions.reduce(
        (sum, sale) => sum + sale.total,
        0
    );

    document.getElementById("todaySales").textContent =
        formatMoney(revenue);

    document.getElementById("completedOrders").textContent =
        todayTransactions.length;

    const container = document.getElementById("salesHistory");

    container.innerHTML = "";

    if (sales.length === 0) {
        container.textContent = "No transactions yet.";
        return;
    }

    [...sales].reverse().forEach(sale => {

        const div = document.createElement("div");

        div.className = "admin-food-item";

        const date = new Date(sale.date).toLocaleString("en-IN");

        div.innerHTML = `
            <div>
                <h4>Table ${sale.table}</h4>

                <p>${date}</p>

                <p>${sale.items.map(item =>
                    `${escapeHTML(item.name)} × ${item.qty}`
                ).join(", ")}</p>
            </div>

            <strong>${formatMoney(sale.total)}</strong>
        `;

        container.appendChild(div);
    });
}


// EVENT LISTENERS

function setupEventListeners() {

    // Add food to order
    document.getElementById("foodMenu").addEventListener("click", event => {

        const button = event.target.closest("[data-add-item]");

        if (button) {
            addItem(Number(button.dataset.addItem));
        }
    });


    // Change item quantity
    document.getElementById("orderItems").addEventListener("click", event => {

        const button = event.target.closest("[data-quantity]");

        if (button) {
            changeQty(
                Number(button.dataset.quantity),
                Number(button.dataset.amount)
            );
        }
    });


    // Admin edit and delete
    document.getElementById("adminFoodList").addEventListener("click", event => {

        const editButton = event.target.closest("[data-edit-item]");

        const deleteButton = event.target.closest("[data-delete-item]");

        if (editButton) {
            editFood(Number(editButton.dataset.editItem));
        }

        if (deleteButton) {
            deleteFood(Number(deleteButton.dataset.deleteItem));
        }
    });


    // Save order
    document.getElementById("saveOrderBtn").addEventListener(
        "click",
        saveOrder
    );

    // Complete bill
    document.getElementById("completeBillBtn").addEventListener(
        "click",
        checkout
    );
}


// APPLICATION START

function initApp() {

    loadData();

    updateDate();

    setupNavigation();

    setupAdminForm();

    setupEventListeners();

    renderOrders();

    renderAdminMenu();

    renderTableManagement();

    renderSales();

    console.log("Pankaj Hotel system initialized successfully.");
}

initApp();
