
/* ==========================================
   PANKAJ HOTEL - ORDER MANAGEMENT
   Mobile Touch + Google Sheets Sync
========================================== */


/* ==========================================
   GOOGLE SHEETS CONNECTION
========================================== */

const GOOGLE_SHEETS_URL = "https://script.google.com/macros/s/AKfycbxgimEL0Vvn3jf6l0t7Hs_ydMPktk6AqHWiSc0fo0wXvOPMy99_yz_UjMP30h9PKZDpZA/exec";

const GOOGLE_SHEETS_SECRET = "PANKAJ_HOTEL_2026_SECRET";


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

        console.log(
            "Google Sheets request sent:",
            sale.id
        );

        return true;

    } catch (error) {
        console.error(
            "Google Sheets connection error:",
            error
        );

        return false;
    }
}


/* ==========================================
   STORAGE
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


/* ==========================================
   DATA
========================================== */

function loadData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);

        return saved
            ? JSON.parse(saved)
            : fallback;

    } catch (error) {
        console.error("Storage error:", error);
        return fallback;
    }
}


let orders = loadData(
    STORAGE_KEYS.orders,
    {}
);

let sales = loadData(
    STORAGE_KEYS.sales,
    []
);


let menuItems = [];

let selectedTable = null;

let activeCategory = "All";

let searchText = "";


/* ==========================================
   ELEMENTS
========================================== */

const $ = id => document.getElementById(id);


const floorView = $("floorView");

const orderingSection = $("orderingSection");


const selectedTableTitle = $("selectedTableTitle");

const backToFloorBtn = $("backToFloorBtn");


const menuCategories = $("menuCategories");

const foodMenu = $("foodMenu");

const menuSearch = $("menuSearch");


const cartCount = $("cartCount");

const cartBarTotal = $("cartBarTotal");


const billPanel = $("billPanel");

const billBackdrop = $("billBackdrop");

const viewOrderBtn = $("viewOrderBtn");

const closeBillBtn = $("closeBillBtn");


const billTableName = $("billTableName");

const orderItems = $("orderItems");


const subtotal = $("subtotal");

const grandTotal = $("grandTotal");


const saveOrderBtn = $("saveOrderBtn");

const completeBillBtn = $("completeBillBtn");


const todaySales = $("todaySales");

const completedOrders = $("completedOrders");

const salesHistory = $("salesHistory");


const clearSalesBtn = $("clearSalesBtn");

const confirmBackdrop = $("confirmBackdrop");

const cancelClearSalesBtn = $("cancelClearSalesBtn");

const confirmClearSalesBtn = $("confirmClearSalesBtn");


/* ==========================================
   HELPERS
========================================== */

function saveOrders() {
    localStorage.setItem(
        STORAGE_KEYS.orders,
        JSON.stringify(orders)
    );
}


function saveSales() {
    localStorage.setItem(
        STORAGE_KEYS.sales,
        JSON.stringify(sales)
    );
}


function formatPrice(amount) {
    return "₹" + Number(amount || 0).toLocaleString(
        "en-IN",
        {
            maximumFractionDigits: 2
        }
    );
}


function escapeHTML(value) {
    return String(value).replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]
    );
}


function updateDate() {
    const dateElement = $("currentDate");

    if (dateElement) {
        dateElement.textContent =
            new Date().toLocaleDateString(
                "en-IN",
                {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                }
            );
    }
}


/* ==========================================
   MENU.TXT
========================================== */

async function loadMenu() {
    try {
        const response = await fetch(
            "./menu.txt?v=" + Date.now()
        );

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
        console.error(
            "Menu loading error:",
            error
        );

        foodMenu.innerHTML = `
            <div class="menu-empty">
                Unable to load menu.txt.
                Check that it is in the same folder as index.html.
            </div>
        `;
    }
}


function parseMenu(text) {
    const items = [];

    let currentCategory = "Other";

    text.split(/\r?\n/).forEach(line => {

        line = line.trim();

        if (!line || line.startsWith("#")) {
            return;
        }

        const categoryMatch = line.match(
            /^\[(.+)\]$/
        );

        if (categoryMatch) {
            currentCategory = categoryMatch[1].trim();
            return;
        }

        const parts = line.split("|");

        if (parts.length < 2) {
            return;
        }

        const name = parts[0].trim();

        const price = Number(
            parts
                .slice(1)
                .join("|")
                .replace(/[₹,\s]/g, "")
        );

        if (
            !name ||
            !Number.isFinite(price) ||
            price < 0
        ) {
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


/* ==========================================
   MENU CATEGORIES
========================================== */

function renderCategories() {

    const categories = [
        "All",
        ...new Set(
            menuItems.map(item => item.category)
        )
    ];

    menuCategories.innerHTML = categories.map(
        category => `
            <button
                type="button"
                class="category-btn ${
                    category === activeCategory
                        ? "active"
                        : ""
                }"
                data-category="${escapeHTML(category)}">

                ${escapeHTML(category)}

            </button>
        `
    ).join("");
}


menuCategories.addEventListener(
    "click",
    event => {

        const button = event.target.closest(
            "[data-category]"
        );

        if (!button) return;

        activeCategory = button.dataset.category;

        renderCategories();

        renderMenu();

    }
);


/* ==========================================
   MENU DISPLAY
========================================== */

function renderMenu() {

    const filteredItems = menuItems.filter(item => {

        const matchesCategory =
            activeCategory === "All" ||
            item.category === activeCategory;

        const matchesSearch =
            item.name.toLowerCase().includes(
                searchText.toLowerCase()
            );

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


    foodMenu.innerHTML = filteredItems.map(
        item => `
            <article class="food-card">

                <div>
                    <h3>${escapeHTML(item.name)}</h3>

                    <div class="food-price">
                        ${formatPrice(item.price)}
                    </div>
                </div>

                <button
                    type="button"
                    class="add-item-btn"
                    data-add-item="${escapeHTML(item.id)}">

                    + Add

                </button>

            </article>
        `
    ).join("");
}


menuSearch.addEventListener(
    "input",
    event => {

        searchText = event.target.value.trim();

        renderMenu();

    }
);


foodMenu.addEventListener(
    "click",
    event => {

        const button = event.target.closest(
            "[data-add-item]"
        );

        if (!button || !selectedTable) {
            return;
        }

        const item = menuItems.find(
            menuItem =>
                menuItem.id === button.dataset.addItem
        );

        if (!item) return;

        addItemToOrder(item);

    }
);


/* ==========================================
   TABLE SELECTION
========================================== */

function setupTableButtons() {

    document.querySelectorAll(
        ".floor-table"
    ).forEach(button => {

        button.addEventListener(
            "click",
            function () {

                const tableName = this.dataset.table;

                if (!TABLE_NAMES.includes(tableName)) {
                    return;
                }

                openTable(tableName);

            }
        );

    });
}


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


    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


/* ==========================================
   BACK TO FLOOR
========================================== */

backToFloorBtn.addEventListener(
    "click",
    () => {

        closeBill();

        selectedTable = null;

        orderingSection.hidden = true;

        floorView.hidden = false;

        updateTableStatus();


        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    }
);


/* ==========================================
   ORDER FUNCTIONS
========================================== */

function getCurrentOrder() {

    if (!selectedTable) {
        return [];
    }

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


orderItems.addEventListener(
    "click",
    event => {

        const button = event.target.closest(
            "[data-quantity-action]"
        );

        if (!button) return;


        const itemId = button.dataset.itemId;

        const action = button.dataset.quantityAction;


        changeQuantity(
            itemId,
            action === "plus" ? 1 : -1
        );

    }
);


/* ==========================================
   TOTALS
========================================== */

function calculateTotal() {

    return getCurrentOrder().reduce(
        (total, item) => {

            return total +
                item.price * item.quantity;

        },
        0
    );

}


function updateBill() {

    const currentOrder = getCurrentOrder();

    const total = calculateTotal();


    const totalItems = currentOrder.reduce(
        (sum, item) => sum + item.quantity,
        0
    );


    cartCount.textContent =
        totalItems +
        (totalItems === 1 ? " item" : " items");


    cartBarTotal.textContent = formatPrice(total);

    billTableName.textContent =
        selectedTable || "Table";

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


    orderItems.innerHTML = currentOrder.map(
        item => `

            <div class="bill-item">

                <div class="bill-item-info">

                    <strong>
                        ${escapeHTML(item.name)}
                    </strong>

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

                    ${formatPrice(
                        item.price * item.quantity
                    )}

                </div>

            </div>

        `
    ).join("");

}


/* ==========================================
   BILL DRAWER
========================================== */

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


viewOrderBtn.addEventListener(
    "click",
    openBill
);

closeBillBtn.addEventListener(
    "click",
    closeBill
);

billBackdrop.addEventListener(
    "click",
    closeBill
);


/* ==========================================
   SAVE ORDER
========================================== */

saveOrderBtn.addEventListener(
    "click",
    () => {

        if (!selectedTable) return;

        if (getCurrentOrder().length === 0) {

            alert("Please add items before saving.");

            return;
        }


        saveOrders();

        alert(
            "Order saved for " +
            selectedTable +
            "."
        );

        closeBill();

    }
);


/* ==========================================
   COMPLETE BILL + GOOGLE SHEETS
========================================== */

completeBillBtn.addEventListener(
    "click",
    async () => {

        if (!selectedTable) return;

        const currentOrder = getCurrentOrder();


        if (currentOrder.length === 0) {

            alert(
                "Please add items before completing the bill."
            );

            return;
        }


        const total = calculateTotal();


        const confirmed = confirm(
            "Complete bill for " +
            selectedTable +
            "?\nTotal: " +
            formatPrice(total)
        );


        if (!confirmed) return;


        // Create completed bill

        const completedSale = {

            id: Date.now(),

            table: selectedTable,

            items: currentOrder.map(
                item => ({ ...item })
            ),

            total: total,

            date: new Date().toISOString()

        };


        // Save local sales history

        sales.unshift(completedSale);


        // Remove active table order

        delete orders[selectedTable];


        saveOrders();

        saveSales();


        // Disable button during sync

        completeBillBtn.disabled = true;

        const originalButtonText =
            completeBillBtn.textContent;

        completeBillBtn.textContent = "Syncing...";


        // Send bill to Google Sheets

        const syncSent =
            await sendBillToGoogleSheets(completedSale);


        // Restore button

        completeBillBtn.disabled = false;

        completeBillBtn.textContent =
            originalButtonText;


        // Return to floor

        closeBill();

        selectedTable = null;

        orderingSection.hidden = true;

        floorView.hidden = false;


        updateTableStatus();

        renderSales();


        if (syncSent) {

            alert(
                "Bill completed successfully!\n\n" +
                "Google Sheets request sent.\n" +
                "Please verify the Google Sheet."
            );

        } else {

            alert(
                "Bill completed and saved locally.\n\n" +
                "Google Sheets connection failed.\n" +
                "Please check your internet connection."
            );

        }

    }
);


/* ==========================================
   TABLE STATUS
========================================== */

function updateTableStatus() {

    const occupiedCount = TABLE_NAMES.filter(
        tableName => {

            return orders[tableName] &&
                orders[tableName].length > 0;

        }
    ).length;


    const availableCount =
        TABLE_NAMES.length - occupiedCount;


    document.querySelectorAll(
        ".floor-table"
    ).forEach(button => {

        const tableName = button.dataset.table;


        const occupied =
            orders[tableName] &&
            orders[tableName].length > 0;


        button.classList.toggle(
            "occupied",
            Boolean(occupied)
        );


        button.classList.toggle(
            "selected",
            tableName === selectedTable
        );

    });


    $("totalTables").textContent =
        TABLE_NAMES.length;

    $("occupiedTables").textContent =
        occupiedCount;

    $("availableTables").textContent =
        availableCount;

}


/* ==========================================
   BOTTOM NAVIGATION
========================================== */

document.querySelectorAll(
    ".nav-btn"
).forEach(button => {

    button.addEventListener(
        "click",
        () => {

            const pageName = button.dataset.page;

            const targetPage = $(pageName);


            if (!targetPage) return;


            closeBill();


            document.querySelectorAll(
                ".page"
            ).forEach(page => {

                page.classList.remove("active");

            });


            targetPage.classList.add("active");


            document.querySelectorAll(
                ".nav-btn"
            ).forEach(navButton => {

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


            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });

        }
    );

});


/* ==========================================
   SALES DISPLAY
   Expandable completed bills
========================================== */

function renderSales() {

    const totalSales = sales.reduce(
        (sum, sale) => {

            return sum +
                Number(sale.total || 0);

        },
        0
    );


    todaySales.textContent =
        formatPrice(totalSales);

    completedOrders.textContent =
        sales.length;


    if (sales.length === 0) {

        salesHistory.innerHTML = `
            <div class="empty-state">
                <span>₹</span>
                <p>No sales recorded yet</p>
            </div>
        `;

        return;
    }


    salesHistory.innerHTML = sales.map(
        sale => {

            const date = new Date(sale.date);


            const formattedDate =
                date.toLocaleString(
                    "en-IN",
                    {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                    }
                );


            const itemsHTML =
                (sale.items || []).map(
                    item => `

                        <div class="completed-bill-item">

                            <div>

                                <strong>
                                    ${escapeHTML(item.name)}
                                </strong>

                                <small>
                                    ${formatPrice(item.price)} × ${item.quantity}
                                </small>

                            </div>


                            <strong>
                                ${formatPrice(
                                    item.price * item.quantity
                                )}
                            </strong>

                        </div>

                    `
                ).join("");


            return `

                <details class="completed-sale">

                    <summary class="completed-sale-summary">

                        <div class="completed-sale-info">

                            <strong>
                                ${escapeHTML(sale.table)}
                            </strong>

                            <small>
                                ${formattedDate}
                            </small>

                        </div>


                        <div class="completed-sale-total">

                            <strong>
                                ${formatPrice(sale.total)}
                            </strong>

                            <span>
                                View Bill ⌄
                            </span>

                        </div>

                    </summary>


                    <div class="completed-sale-details">

                        <div class="completed-sale-heading">

                            <strong>Order Details</strong>

                            <span>
                                ${(sale.items || []).length} items
                            </span>

                        </div>


                        ${itemsHTML || `
                            <div class="empty-state">
                                <p>Item details not available</p>
                            </div>
                        `}


                        <div class="completed-sale-grand-total">

                            <span>Grand Total</span>

                            <strong>
                                ${formatPrice(sale.total)}
                            </strong>

                        </div>

                    </div>

                </details>

            `;

        }
    ).join("");

}


/* ==========================================
   CLEAR SALES
========================================== */

clearSalesBtn.addEventListener(
    "click",
    () => {

        confirmBackdrop.hidden = false;

        confirmBackdrop.classList.add("show");

    }
);


cancelClearSalesBtn.addEventListener(
    "click",
    () => {

        confirmBackdrop.classList.remove("show");

        confirmBackdrop.hidden = true;

    }
);


confirmClearSalesBtn.addEventListener(
    "click",
    () => {

        sales = [];

        saveSales();

        renderSales();


        confirmBackdrop.classList.remove("show");

        confirmBackdrop.hidden = true;

    }
);


confirmBackdrop.addEventListener(
    "click",
    event => {

        if (event.target === confirmBackdrop) {

            confirmBackdrop.classList.remove("show");

            confirmBackdrop.hidden = true;

        }

    }
);


/* ==========================================
   INITIALIZE
========================================== */

function initializeApp() {

    billPanel.hidden = true;

    billBackdrop.hidden = true;

    confirmBackdrop.hidden = true;


    floorView.hidden = false;

    orderingSection.hidden = true;


    setupTableButtons();

    updateDate();

    updateTableStatus();

    renderSales();

    loadMenu();

}


initializeApp();
