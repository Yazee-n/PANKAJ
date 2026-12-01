
/* ==========================================
   PANKAJ HOTEL - ORDER MANAGEMENT
========================================== */

const STORAGE_KEYS = {
    orders: "pankajHotel_orders",
    sales: "pankajHotel_sales"
};

const TABLE_NAMES = [
    "Rectangle 1",
    "Rectangle 2",
    "Rectangle 3",
    "Round 1",
    "Round 2",
    "Round 3",
    "Round 4",
    "Round 5",
    "Square 1"
];


// ==========================================
// DATA
// ==========================================

let orders = loadData(STORAGE_KEYS.orders, {});
let sales = loadData(STORAGE_KEYS.sales, []);

let menuItems = [];
let selectedTable = null;
let activeCategory = "All";
let searchText = "";


// ==========================================
// ELEMENTS
// ==========================================

const floorView = document.getElementById("floorView");
const orderingSection = document.getElementById("orderingSection");

const selectedTableTitle = document.getElementById("selectedTableTitle");
const backToFloorBtn = document.getElementById("backToFloorBtn");

const menuCategories = document.getElementById("menuCategories");
const foodMenu = document.getElementById("foodMenu");
const menuSearch = document.getElementById("menuSearch");

const cartCount = document.getElementById("cartCount");
const cartBarTotal = document.getElementById("cartBarTotal");

const billPanel = document.getElementById("billPanel");
const billBackdrop = document.getElementById("billBackdrop");
const viewOrderBtn = document.getElementById("viewOrderBtn");
const closeBillBtn = document.getElementById("closeBillBtn");

const billTableName = document.getElementById("billTableName");
const orderItems = document.getElementById("orderItems");

const subtotal = document.getElementById("subtotal");
const grandTotal = document.getElementById("grandTotal");

const saveOrderBtn = document.getElementById("saveOrderBtn");
const completeBillBtn = document.getElementById("completeBillBtn");

const todaySales = document.getElementById("todaySales");
const completedOrders = document.getElementById("completedOrders");
const salesHistory = document.getElementById("salesHistory");

const clearSalesBtn = document.getElementById("clearSalesBtn");
const confirmBackdrop = document.getElementById("confirmBackdrop");
const cancelClearSalesBtn = document.getElementById("cancelClearSalesBtn");
const confirmClearSalesBtn = document.getElementById("confirmClearSalesBtn");


// ==========================================
// STORAGE FUNCTIONS
// ==========================================

function loadData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch (error) {
        console.error("Storage loading error:", error);
        return fallback;
    }
}


function saveOrders() {
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
}


function saveSales() {
    localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales));
}


function formatPrice(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}


function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// ==========================================
// DATE
// ==========================================

function updateDate() {
    const dateElement = document.getElementById("currentDate");

    if (!dateElement) return;

    dateElement.textContent = new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


// ==========================================
// MENU.TXT LOADING
// ==========================================

async function loadMenu() {
    try {
        const response = await fetch("./menu.txt?v=" + Date.now());

        if (!response.ok) {
            throw new Error("menu.txt not found");
        }

        const text = await response.text();

        menuItems = parseMenu(text);

        if (menuItems.length === 0) {
            foodMenu.innerHTML = `
                <div class="menu-empty">
                    No menu items found in menu.txt
                </div>
            `;
            return;
        }

        renderCategories();
        renderMenu();

    } catch (error) {
        console.error("Menu loading error:", error);

        foodMenu.innerHTML = `
            <div class="menu-empty">
                Unable to load menu.txt.
                Check that it is in the same folder as index.html.
            </div>
        `;
    }
}


// ==========================================
// MENU.TXT PARSER
// Expected format:
//
// [Biriyani]
// Chicken Biriyani Full | 180
// Chicken Biriyani Half | 120
//
// [Juices]
// Fresh Lime | 30
// ==========================================

function parseMenu(text) {
    const items = [];
    let currentCategory = "Other";

    const lines = text.split(/\r?\n/);

    lines.forEach(line => {
        line = line.trim();

        if (!line || line.startsWith("#")) return;

        // Category
        const categoryMatch = line.match(/^\[(.+)\]$/);

        if (categoryMatch) {
            currentCategory = categoryMatch[1].trim();
            return;
        }

        // Item and price
        const parts = line.split("|");

        if (parts.length < 2) return;

        const name = parts[0].trim();

        const price = Number(
            parts.slice(1).join("|")
                .replace(/[₹,\s]/g, "")
        );

        if (!name || !Number.isFinite(price) || price < 0) {
            return;
        }

        items.push({
            id: "menu-" + items.length,
            name,
            price,
            category: currentCategory
        });
    });

    return items;
}


// ==========================================
// MENU CATEGORIES
// ==========================================

function renderCategories() {
    const categories = [
        "All",
        ...new Set(menuItems.map(item => item.category))
    ];

    menuCategories.innerHTML = categories.map(category => `
        <button
            type="button"
            class="category-btn ${category === activeCategory ? "active" : ""}"
            data-category="${escapeHTML(category)}">
            ${escapeHTML(category)}
        </button>
    `).join("");
}


menuCategories.addEventListener("click", event => {
    const button = event.target.closest("[data-category]");

    if (!button) return;

    activeCategory = button.dataset.category;

    renderCategories();
    renderMenu();
});


// ==========================================
// MENU DISPLAY
// ==========================================

function renderMenu() {
    const filteredItems = menuItems.filter(item => {
        const matchesCategory =
            activeCategory === "All" ||
            item.category === activeCategory;

        const matchesSearch =
            item.name.toLowerCase().includes(searchText.toLowerCase());

        return matchesCategory && matchesSearch;
    });

    if (filteredItems.length === 0) {
        foodMenu.innerHTML = `
            <div class="menu-empty">
                No matching items found.
            </div>
        `;
        return;
    }

    foodMenu.innerHTML = filteredItems.map(item => `
        <article class="food-card">

            <div>
                <h3>${escapeHTML(item.name)}</h3>
                <div class="food-price">${formatPrice(item.price)}</div>
            </div>

            <button
                type="button"
                class="add-item-btn"
                data-add-item="${escapeHTML(item.id)}">
                + Add
            </button>

        </article>
    `).join("");
}


menuSearch.addEventListener("input", event => {
    searchText = event.target.value.trim();
    renderMenu();
});


foodMenu.addEventListener("click", event => {
    const button = event.target.closest("[data-add-item]");

    if (!button || !selectedTable) return;

    const item = menuItems.find(
        menuItem => menuItem.id === button.dataset.addItem
    );

    if (!item) return;

    addItemToOrder(item);
});


// ==========================================
// TABLE SELECTION
// ==========================================

document.addEventListener("click", event => {
    const tableButton = event.target.closest(".floor-table");

    if (!tableButton) return;

    const tableName = tableButton.dataset.table;

    if (!TABLE_NAMES.includes(tableName)) return;

    openTable(tableName);
});


function openTable(tableName) {
    selectedTable = tableName;

    if (!orders[selectedTable]) {
        orders[selectedTable] = [];
    }

    floorView.hidden = true;
    orderingSection.hidden = false;

    selectedTableTitle.textContent = selectedTable;

    activeCategory = "All";
    searchText = "";
    menuSearch.value = "";

    renderCategories();
    renderMenu();

    updateBill();
    updateTableStatus();
}


// ==========================================
// BACK TO FLOOR
// ==========================================

backToFloorBtn.addEventListener("click", () => {
    closeBill();

    selectedTable = null;

    orderingSection.hidden = true;
    floorView.hidden = false;

    updateTableStatus();
});


// ==========================================
// ORDER FUNCTIONS
// ==========================================

function getCurrentOrder() {
    if (!selectedTable) return [];

    return orders[selectedTable] || [];
}


function addItemToOrder(item) {
    const currentOrder = getCurrentOrder();

    const existingItem = currentOrder.find(
        orderItem => orderItem.id === item.id
    );

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        currentOrder.push({
            id: item.id,
            name: item.name,
            price: item.price,
            quantity: 1
        });
    }

    orders[selectedTable] = currentOrder;

    saveOrders();
    updateBill();
    updateTableStatus();
}


// ==========================================
// QUANTITY CONTROLS
// ==========================================

function changeQuantity(itemId, change) {
    if (!selectedTable) return;

    const currentOrder = getCurrentOrder();

    const item = currentOrder.find(
        orderItem => orderItem.id === itemId
    );

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        orders[selectedTable] = currentOrder.filter(
            orderItem => orderItem.id !== itemId
        );
    }

    saveOrders();
    updateBill();
    updateTableStatus();
}


orderItems.addEventListener("click", event => {
    const button = event.target.closest("[data-quantity-action]");

    if (!button) return;

    const itemId = button.dataset.itemId;
    const action = button.dataset.quantityAction;

    changeQuantity(itemId, action === "plus" ? 1 : -1);
});


// ==========================================
// TOTAL CALCULATION
// ==========================================

function calculateTotal() {
    return getCurrentOrder().reduce((total, item) => {
        return total + item.price * item.quantity;
    }, 0);
}


// ==========================================
// UPDATE BILL
// ==========================================

function updateBill() {
    const currentOrder = getCurrentOrder();

    const total = calculateTotal();

    const totalItems = currentOrder.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    cartCount.textContent =
        totalItems + (totalItems === 1 ? " item" : " items");

    cartBarTotal.textContent = formatPrice(total);

    billTableName.textContent = selectedTable || "Table";

    subtotal.textContent = formatPrice(total);
    grandTotal.textContent = formatPrice(total);

    if (currentOrder.length === 0) {
        orderItems.innerHTML = `
            <div class="empty-state">
                <p>No items added yet</p>
            </div>
        `;
        return;
    }

    orderItems.innerHTML = currentOrder.map(item => `
        <div class="bill-item">

            <div class="bill-item-info">
                <strong>${escapeHTML(item.name)}</strong>
                <small>
                    ${formatPrice(item.price)} × ${item.quantity}
                </small>
            </div>

            <div class="quantity-controls">

                <button
                    type="button"
                    data-quantity-action="minus"
                    data-item-id="${escapeHTML(item.id)}">
                    −
                </button>

                <span>${item.quantity}</span>

                <button
                    type="button"
                    data-quantity-action="plus"
                    data-item-id="${escapeHTML(item.id)}">
                    +
                </button>

            </div>

            <div class="bill-item-price">
                ${formatPrice(item.price * item.quantity)}
            </div>

        </div>
    `).join("");
}


// ==========================================
// BILL DRAWER
// ==========================================

function openBill() {
    if (!selectedTable) return;

    billPanel.hidden = false;
    billBackdrop.hidden = false;

    updateBill();

    requestAnimationFrame(() => {
        billPanel.classList.add("open");
        billBackdrop.classList.add("show");
    });
}


function closeBill() {
    billPanel.classList.remove("open");
    billBackdrop.classList.remove("show");

    setTimeout(() => {
        if (!billPanel.classList.contains("open")) {
            billPanel.hidden = true;
            billBackdrop.hidden = true;
        }
    }, 300);
}


viewOrderBtn.addEventListener("click", openBill);

closeBillBtn.addEventListener("click", closeBill);

billBackdrop.addEventListener("click", closeBill);


// ==========================================
// SAVE ORDER
// ==========================================

saveOrderBtn.addEventListener("click", () => {
    if (!selectedTable) return;

    if (getCurrentOrder().length === 0) {
        alert("Please add items before saving.");
        return;
    }

    saveOrders();

    alert("Order saved for " + selectedTable + ".");
    closeBill();
});


// ==========================================
// COMPLETE BILL
// ==========================================

completeBillBtn.addEventListener("click", () => {
    if (!selectedTable) return;

    const currentOrder = getCurrentOrder();

    if (currentOrder.length === 0) {
        alert("Please add items before completing the bill.");
        return;
    }

    const total = calculateTotal();

    const confirmed = confirm(
        "Complete bill for " + selectedTable +
        "?\nTotal: " + formatPrice(total)
    );

    if (!confirmed) return;

    const completedSale = {
        id: Date.now(),
        table: selectedTable,
        items: currentOrder.map(item => ({ ...item })),
        total,
        date: new Date().toISOString()
    };

    sales.unshift(completedSale);

    // Release table
    delete orders[selectedTable];

    saveOrders();
    saveSales();

    closeBill();

    selectedTable = null;

    orderingSection.hidden = true;
    floorView.hidden = false;

    updateTableStatus();
    renderSales();

    alert("Bill completed successfully!");
});


// ==========================================
// TABLE STATUS
// ==========================================

function updateTableStatus() {
    const occupiedCount = TABLE_NAMES.filter(tableName => {
        return orders[tableName] && orders[tableName].length > 0;
    }).length;

    const availableCount = TABLE_NAMES.length - occupiedCount;

    document.querySelectorAll(".floor-table").forEach(button => {
        const tableName = button.dataset.table;

        const occupied =
            orders[tableName] && orders[tableName].length > 0;

        button.classList.toggle("occupied", Boolean(occupied));

        button.classList.toggle(
            "selected",
            tableName === selectedTable
        );
    });

    document.getElementById("totalTables").textContent =
        TABLE_NAMES.length;

    document.getElementById("occupiedTables").textContent =
        occupiedCount;

    document.getElementById("availableTables").textContent =
        availableCount;
}


// ==========================================
// BOTTOM NAVIGATION
// ==========================================

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        const pageName = button.dataset.page;

        // Close bill and clear active table view when changing pages
        closeBill();

        document.querySelectorAll(".page").forEach(page => {
            page.classList.remove("active");
        });

        document.getElementById(pageName).classList.add("active");

        document.querySelectorAll(".nav-btn").forEach(navButton => {
            navButton.classList.remove("active");
        });

        button.classList.add("active");

        if (pageName === "orders") {
            if (selectedTable) {
                floorView.hidden = true;
                orderingSection.hidden = false;
            } else {
                floorView.hidden = false;
                orderingSection.hidden = true;
            }
        } else {
            selectedTable = null;
            floorView.hidden = false;
            orderingSection.hidden = true;
        }

        updateTableStatus();

        if (pageName === "sales") {
            renderSales();
        }
    });
});


// ==========================================
// SALES DISPLAY
// ==========================================

function renderSales() {
    const totalSales = sales.reduce(
        (sum, sale) => sum + Number(sale.total || 0),
        0
    );

    todaySales.textContent = formatPrice(totalSales);
    completedOrders.textContent = sales.length;

    if (sales.length === 0) {
        salesHistory.innerHTML = `
            <div class="empty-state">
                <span>₹</span>
                <p>No sales recorded yet</p>
            </div>
        `;
        return;
    }

    salesHistory.innerHTML = sales.map(sale => {
        const date = new Date(sale.date);

        const formattedDate = date.toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });

        return `
            <div class="sales-history-item">

                <div>
                    <strong>${escapeHTML(sale.table)}</strong>
                    <small>${formattedDate}</small>
                </div>

                <span class="sale-amount">
                    ${formatPrice(sale.total)}
                </span>

            </div>
        `;
    }).join("");
}


// ==========================================
// CLEAR SALES CONFIRMATION
// ==========================================

clearSalesBtn.addEventListener("click", () => {
    confirmBackdrop.hidden = false;
    confirmBackdrop.classList.add("show");
});


cancelClearSalesBtn.addEventListener("click", () => {
    confirmBackdrop.classList.remove("show");
    confirmBackdrop.hidden = true;
});


confirmClearSalesBtn.addEventListener("click", () => {
    sales = [];

    saveSales();
    renderSales();

    confirmBackdrop.classList.remove("show");
    confirmBackdrop.hidden = true;
});


confirmBackdrop.addEventListener("click", event => {
    if (event.target === confirmBackdrop) {
        confirmBackdrop.classList.remove("show");
        confirmBackdrop.hidden = true;
    }
});


// ==========================================
// INITIALIZE
// ==========================================

function initializeApp() {
    // Keep overlays hidden until opened
    billPanel.hidden = true;
    billBackdrop.hidden = true;
    confirmBackdrop.hidden = true;

    // Start with floor layout only
    floorView.hidden = false;
    orderingSection.hidden = true;

    updateDate();
    updateTableStatus();
    renderSales();

    loadMenu();
}

initializeApp();
