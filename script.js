
/* ==========================================
   PANKAJ HOTEL - ORDER MANAGEMENT
   Mobile POS + Google Sheets Sync
========================================== */


/* ==========================================
   CONFIGURATION
========================================== */

const GOOGLE_SHEETS_URL = "https://script.google.com/macros/s/AKfycbzwXMwYicWSEf-rjOgTPloJCP6TAipK26MDoTv_MZFRcctzu5uZRbqobckgDtT-xu_S6g/exec";

const GOOGLE_SHEETS_SECRET = "PANKAJ_HOTEL_2026_SECRET";

const ORDERS_KEY = "pankajHotel_orders";
const SALES_KEY = "pankajHotel_sales";

let menuItems = [];
let activeCategory = "All";
let selectedTable = null;
let cart = [];
let currentPage = "orders";

let orders = loadStorage(ORDERS_KEY, {});
let sales = loadStorage(SALES_KEY, []);


/* ==========================================
   BASIC HELPERS
========================================== */

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

function loadStorage(key, fallback) {
    try {
        const data = JSON.parse(localStorage.getItem(key));
        return data ?? fallback;
    } catch (error) {
        console.error("Storage error:", error);
        return fallback;
    }
}

function saveOrders() {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

function saveSales() {
    localStorage.setItem(SALES_KEY, JSON.stringify(sales));
}

function money(amount) {
    return "₹" + Number(amount || 0).toFixed(0);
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


/* ==========================================
   GOOGLE SHEETS CONNECTION
========================================== */

async function sendBillToGoogleSheets(sale) {
    try {
        await fetch(GOOGLE_SHEETS_URL, {
            method: "POST",
            mode: "no-cors",
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify({
                secret: GOOGLE_SHEETS_SECRET,
                id: sale.id,
                date: sale.date,
                table: sale.table,
                items: sale.items,
                total: sale.total
            })
        });

        console.log("Google Sheets request submitted:", sale.id);

        // no-cors does not confirm that Google Sheets saved the bill.
        return true;

    } catch (error) {
        console.error("Google Sheets connection error:", error);
        return false;
    }
}


/* ==========================================
   MENU.TXT LOADING
   Format:
   [Biriyani]
   Chicken Biriyani Full | 180
========================================== */

async function loadMenu() {
    const menuContainer = $("#foodMenu");

    try {
        const response = await fetch("menu.txt");

        if (!response.ok) {
            throw new Error("menu.txt not found: " + response.status);
        }

        const text = await response.text();

        let currentCategory = "";

        menuItems = [];

        text.split(/\r?\n/).forEach(line => {
            line = line.trim();

            if (!line || line.startsWith("#")) return;

            // Category heading
            if (line.startsWith("[") && line.endsWith("]")) {
                currentCategory = line.slice(1, -1).trim();
                return;
            }

            // Item and price
            const parts = line.split("|");

            if (parts.length < 2 || !currentCategory) return;

            const name = parts[0].trim();
            const price = Number(parts[1].trim());

            if (name && Number.isFinite(price)) {
                menuItems.push({
                    category: currentCategory,
                    name: name,
                    price: price
                });
            }
        });

        console.log("Menu loaded:", menuItems);

        if (menuItems.length === 0) {
            throw new Error("No menu items found in menu.txt");
        }

        activeCategory = "All";

        renderCategories();
        renderMenu();

    } catch (error) {
        console.error("Menu loading error:", error);

        if (menuContainer) {
            menuContainer.innerHTML = `
                <p class="error-message">
                    Menu loading failed. Please check menu.txt.
                </p>
            `;
        }
    }
}


/* ==========================================
   MENU CATEGORIES
========================================== */

function renderCategories() {
    const container = $("#menuCategories");

    if (!container) return;

    const categories = [
        "All",
        ...new Set(menuItems.map(item => item.category))
    ];

    container.innerHTML = categories.map(category => `
        <button
            class="category-btn ${category === activeCategory ? "active" : ""}"
            data-category="${escapeHTML(category)}"
            type="button">
            ${escapeHTML(category)}
        </button>
    `).join("");

    $$(".category-btn").forEach(button => {
        button.addEventListener("click", () => {
            activeCategory = button.dataset.category;

            renderCategories();
            renderMenu();
        });
    });
}


/* ==========================================
   MENU DISPLAY + SEARCH
========================================== */

function renderMenu() {
    const container = $("#foodMenu");

    if (!container) return;

    const search = ($("#menuSearch")?.value || "")
        .trim()
        .toLowerCase();

    const filteredItems = menuItems.filter(item => {
        const categoryMatch =
            activeCategory === "All" ||
            item.category === activeCategory;

        const searchMatch =
            item.name.toLowerCase().includes(search) ||
            item.category.toLowerCase().includes(search);

        return categoryMatch && searchMatch;
    });

    if (filteredItems.length === 0) {
        container.innerHTML = `
            <p class="empty-message">No items found.</p>
        `;
        return;
    }

    container.innerHTML = filteredItems.map(item => `
        <button
            class="food-item"
            type="button"
            data-menu-index="${menuItems.indexOf(item)}">

            <span class="food-item-name">
                ${escapeHTML(item.name)}
            </span>

            <span class="food-item-price">
                ${money(item.price)}
            </span>

        </button>
    `).join("");

    $$(".food-item").forEach(button => {
        button.addEventListener("click", () => {
            const item = menuItems[Number(button.dataset.menuIndex)];

            if (item) addToCart(item);
        });
    });
}


/* ==========================================
   TABLE SELECTION
========================================== */

function selectTable(tableName) {
    if (!tableName) return;

    selectedTable = tableName;

    // Load saved order if table is occupied.
    cart = orders[tableName]
        ? orders[tableName].map(item => ({ ...item }))
        : [];

    $$(".floor-table").forEach(table => {
        table.classList.toggle(
            "selected",
            table.dataset.table === tableName
        );
    });

    const title = $("#selectedTableTitle");

    if (title) {
        title.textContent = tableName;
    }

    $("#floorView")?.setAttribute("hidden", "");
    $("#orderingSection")?.removeAttribute("hidden");

    renderMenu();
    renderCart();
    updateTableStatus();
}


function backToFloor() {
    selectedTable = null;
    cart = [];

    $("#orderingSection")?.setAttribute("hidden", "");
    $("#floorView")?.removeAttribute("hidden");

    $$(".floor-table").forEach(table => {
        table.classList.remove("selected");
    });

    updateTableStatus();
}


/* ==========================================
   CART MANAGEMENT
========================================== */

function addToCart(item) {
    if (!selectedTable) return;

    const existing = cart.find(
        cartItem => cartItem.name === item.name
    );

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            name: item.name,
            price: item.price,
            quantity: 1
        });
    }

    renderCart();
}


function changeQuantity(index, change) {
    if (!cart[index]) return;

    cart[index].quantity += change;

    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }

    renderCart();
}


function getCartTotal() {
    return cart.reduce(
        (total, item) =>
            total + item.price * item.quantity,
        0
    );
}


/* ==========================================
   RENDER CART
========================================== */

function renderCart() {
    const count = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const total = getCartTotal();

    if ($("#cartCount")) {
        $("#cartCount").textContent = count;
    }

    if ($("#cartBarTotal")) {
        $("#cartBarTotal").textContent = money(total);
    }

    const cartBar = $("#cartBar");

    if (cartBar) {
        cartBar.hidden = count === 0;
    }

    const orderItems = $("#orderItems");

    if (orderItems) {
        if (cart.length === 0) {
            orderItems.innerHTML = `
                <p class="empty-message">
                    No items added yet.
                </p>
            `;
        } else {
            orderItems.innerHTML = cart.map((item, index) => `
                <div class="bill-item">

                    <div class="bill-item-info">
                        <strong>${escapeHTML(item.name)}</strong>
                        <small>${money(item.price)} each</small>
                    </div>

                    <div class="quantity-control">

                        <button
                            type="button"
                            data-index="${index}"
                            data-change="-1">
                            −
                        </button>

                        <span>${item.quantity}</span>

                        <button
                            type="button"
                            data-index="${index}"
                            data-change="1">
                            +
                        </button>

                    </div>

                    <strong>
                        ${money(item.price * item.quantity)}
                    </strong>

                </div>
            `).join("");

            $$(".quantity-control button").forEach(button => {
                button.addEventListener("click", () => {
                    changeQuantity(
                        Number(button.dataset.index),
                        Number(button.dataset.change)
                    );
                });
            });
        }
    }

    if ($("#subtotal")) {
        $("#subtotal").textContent = money(total);
    }

    if ($("#grandTotal")) {
        $("#grandTotal").textContent = money(total);
    }
}


/* ==========================================
   BILL PANEL
========================================== */

function openBill() {
    if (!selectedTable) return;

    renderCart();

    if ($("#billTableName")) {
        $("#billTableName").textContent = selectedTable;
    }

    $("#billBackdrop")?.classList.add("active");
    $("#billPanel")?.classList.add("active");
}


function closeBill() {
    $("#billBackdrop")?.classList.remove("active");
    $("#billPanel")?.classList.remove("active");
}


/* ==========================================
   SAVE ACTIVE ORDER
========================================== */

function saveCurrentOrder() {
    if (!selectedTable) return;

    if (cart.length === 0) {
        alert("Please add items first.");
        return;
    }

    orders[selectedTable] = cart.map(item => ({ ...item }));

    saveOrders();

    updateTableStatus();
    closeBill();

    alert("Order saved successfully!");
}


/* ==========================================
   COMPLETE BILL
========================================== */

async function completeBill() {
    if (!selectedTable || cart.length === 0) {
        alert("Please add items before completing the bill.");
        return;
    }

    const completedSale = {
        id: "PH-" + Date.now(),
        date: new Date().toISOString(),
        table: selectedTable,
        items: cart.map(item => ({ ...item })),
        total: getCartTotal()
    };

    // Save completed sale locally.
    sales.unshift(completedSale);
    saveSales();

    // Release table.
    delete orders[selectedTable];
    saveOrders();

    const tableName = selectedTable;

    closeBill();

    selectedTable = null;
    cart = [];

    $("#orderingSection")?.setAttribute("hidden", "");
    $("#floorView")?.removeAttribute("hidden");

    renderSales();
    renderCart();
    updateTableStatus();

    const sent = await sendBillToGoogleSheets(completedSale);

    if (sent) {
        alert(
            "Bill completed!\n" +
            "Table: " + tableName + "\n" +
            "Total: " + money(completedSale.total) +
            "\n\nGoogle Sheets request submitted. " +
            "Please verify the Sales sheet."
        );
    } else {
        alert(
            "Bill completed and saved on this device.\n" +
            "Google Sheets connection failed."
        );
    }
}


/* ==========================================
   TABLE STATUS
========================================== */

function updateTableStatus() {
    $$(".floor-table").forEach(table => {
        const name = table.dataset.table;

        const occupied = Boolean(
            orders[name] && orders[name].length > 0
        );

        table.classList.toggle("occupied", occupied);

        table.classList.toggle(
            "selected",
            name === selectedTable
        );
    });

    const tableNames = [
        ...new Set(
            $$(".floor-table").map(table => table.dataset.table)
        )
    ];

    const totalTables = tableNames.length;

    const occupiedTables = tableNames.filter(name =>
        orders[name] && orders[name].length > 0
    ).length;

    if ($("#totalTables")) {
        $("#totalTables").textContent = totalTables;
    }

    if ($("#occupiedTables")) {
        $("#occupiedTables").textContent = occupiedTables;
    }

    if ($("#availableTables")) {
        $("#availableTables").textContent =
            totalTables - occupiedTables;
    }
}


/* ==========================================
   SALES HISTORY
========================================== */

function renderSales() {
    const container = $("#salesHistory");

    if (!container) return;

    const today = new Date().toDateString();

    const todaysSales = sales.filter(sale =>
        new Date(sale.date).toDateString() === today
    );

    const total = todaysSales.reduce(
        (sum, sale) => sum + Number(sale.total || 0),
        0
    );

    if ($("#todaySales")) {
        $("#todaySales").textContent = money(total);
    }

    if ($("#completedOrders")) {
        $("#completedOrders").textContent =
            todaysSales.length;
    }

    if (sales.length === 0) {
        container.innerHTML = `
            <p class="empty-message">
                No completed sales yet.
            </p>
        `;
        return;
    }

    container.innerHTML = sales.map(sale => `
        <details class="sale-card">

            <summary>
                <div>
                    <strong>${escapeHTML(sale.table)}</strong>
                    <small>
                        ${new Date(sale.date).toLocaleString()}
                    </small>
                </div>

                <strong>${money(sale.total)}</strong>
            </summary>

            <div class="sale-details">

                ${(sale.items || []).map(item => `
                    <div class="sale-item">
                        <span>
                            ${escapeHTML(item.name)} × ${item.quantity}
                        </span>

                        <strong>
                            ${money(item.price * item.quantity)}
                        </strong>
                    </div>
                `).join("")}

                <div class="sale-total">
                    <strong>Grand Total</strong>
                    <strong>${money(sale.total)}</strong>
                </div>

            </div>

        </details>
    `).join("");
}


/* ==========================================
   CLEAR SALES
========================================== */

function openClearConfirmation() {
    $("#confirmBackdrop")?.classList.add("active");
}


function closeClearConfirmation() {
    $("#confirmBackdrop")?.classList.remove("active");
}


function clearSales() {
    sales = [];

    saveSales();
    renderSales();

    closeClearConfirmation();

    alert("Sales history cleared.");
}


/* ==========================================
   PAGE NAVIGATION
========================================== */

function showPage(pageName) {
    currentPage = pageName;

    $$(".page").forEach(page => {
        page.classList.toggle(
            "active",
            page.id === pageName
        );
    });

    $$(".nav-btn").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

    if (pageName === "sales") {
        renderSales();
    }

    if (pageName === "tables") {
        updateTableStatus();
    }
}


/* ==========================================
   EVENT LISTENERS
========================================== */

function setupEventListeners() {

    // Table selection
    $$(".floor-table").forEach(table => {
        table.addEventListener("click", () => {
            selectTable(table.dataset.table);
        });
    });

    // Back to floor
    $("#backToFloorBtn")?.addEventListener(
        "click",
        backToFloor
    );

    // Menu search
    $("#menuSearch")?.addEventListener(
        "input",
        renderMenu
    );

    // View order
    $("#viewOrderBtn")?.addEventListener(
        "click",
        openBill
    );

    // Close bill
    $("#closeBillBtn")?.addEventListener(
        "click",
        closeBill
    );

    $("#billBackdrop")?.addEventListener(
        "click",
        closeBill
    );

    // Save order
    $("#saveOrderBtn")?.addEventListener(
        "click",
        saveCurrentOrder
    );

    // Complete bill
    $("#completeBillBtn")?.addEventListener(
        "click",
        completeBill
    );

    // Navigation
    $$(".nav-btn").forEach(button => {
        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });
    });

    // Clear sales
    $("#clearSalesBtn")?.addEventListener(
        "click",
        openClearConfirmation
    );

    $("#cancelClearSalesBtn")?.addEventListener(
        "click",
        closeClearConfirmation
    );

    $("#confirmClearSalesBtn")?.addEventListener(
        "click",
        clearSales
    );

    $("#confirmBackdrop")?.addEventListener("click", event => {
        if (event.target.id === "confirmBackdrop") {
            closeClearConfirmation();
        }
    });
}


/* ==========================================
   INITIALIZE APP
========================================== */

function initializeApp() {

    // Current date
    const dateElement = $("#currentDate");

    if (dateElement) {
        dateElement.textContent =
            new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric"
            });
    }

    setupEventListeners();

    loadMenu();

    renderSales();

    updateTableStatus();
}

document.addEventListener(
    "DOMContentLoaded",
    initializeApp
);
