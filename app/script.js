"use strict";

const products = [
  { id: 1, name: "Wireless Headphones", category: "Electronics", price: 2499, emoji: "🎧", description: "Comfortable sound for everyday listening." },
  { id: 2, name: "Smart Watch", category: "Electronics", price: 3299, emoji: "⌚", description: "A smart companion for your day." },
  { id: 3, name: "Bluetooth Speaker", category: "Electronics", price: 1799, emoji: "🔊", description: "Portable sound with rich audio." },
  { id: 4, name: "Everyday Backpack", category: "Fashion", price: 1199, emoji: "🎒", description: "A practical bag for work and travel." },
  { id: 5, name: "Classic Sneakers", category: "Fashion", price: 2199, emoji: "👟", description: "Casual comfort for daily use." },
  { id: 6, name: "Desk Lamp", category: "Home", price: 899, emoji: "💡", description: "A simple lamp for your workspace." },
  { id: 7, name: "Coffee Mug Set", category: "Home", price: 599, emoji: "☕", description: "A neat set for your kitchen." },
  { id: 8, name: "Learning JavaScript", category: "Books", price: 499, emoji: "📘", description: "A beginner-friendly programming book." }
];

const $ = (id) => document.getElementById(id);

const money = (amount) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2
}).format(amount);

let cart = JSON.parse(localStorage.getItem("novaCart") || "[]");
let orders = JSON.parse(localStorage.getItem("novaOrders") || "[]");
let account = JSON.parse(localStorage.getItem("novaAccount") || "null");
let activeCategory = "All";
let searchTerm = "";
let toastTimer;

function saveState() {
  localStorage.setItem("novaCart", JSON.stringify(cart));
  localStorage.setItem("novaOrders", JSON.stringify(orders));
  localStorage.setItem("novaAccount", JSON.stringify(account));
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function showView(name) {
  document.querySelectorAll(".view").forEach(view => {
    view.classList.add("hidden");
  });

  const target = $(name + "View");

  if (target) {
    target.classList.remove("hidden");
  }

  if (name === "cart") renderCart();
  if (name === "checkout") renderCheckoutSummary();
  if (name === "orders") renderOrders();
  if (name === "dashboard") renderDashboard();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderProducts() {
  const grid = $("productGrid");
  if (!grid) return;

  let filtered = products.filter(product => {
    const categoryMatch =
      activeCategory === "All" || product.category === activeCategory;

    const text = (
      product.name + " " +
      product.category + " " +
      product.description
    ).toLowerCase();

    return categoryMatch && text.includes(searchTerm.toLowerCase());
  });

  const sort = $("sortSelect").value;

  if (sort === "low") {
    filtered.sort((a, b) => a.price - b.price);
  }

  if (sort === "high") {
    filtered.sort((a, b) => b.price - a.price);
  }

  grid.innerHTML = filtered.length
    ? filtered.map(product => `
      <article class="product-card">
        <div class="product-image" aria-hidden="true">${product.emoji}</div>
        <div class="product-info">
          <h3>${product.name}</h3>
          <p>${product.description}</p>
          <p>${product.category}</p>
          <div class="product-price">${money(product.price)}</div>
          <button class="button primary add-to-cart" data-id="${product.id}">
            Add to cart
          </button>
        </div>
      </article>
    `).join("")
    : `<div class="empty-state">No products match your search.</div>`;
}

function addToCart(id) {
  const item = cart.find(entry => entry.id === id);

  if (item) {
    item.quantity += 1;
  } else {
    cart.push({ id, quantity: 1 });
  }

  saveState();
  updateCartCount();
  showToast("Added to your cart.");
}

function updateCartCount() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  $("cartCount").textContent = count;
  $("dashboardCartCount").textContent = count;
}

function cartTotals() {
  const subtotal = cart.reduce((sum, item) => {
    const product = products.find(p => p.id === item.id);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);

  const delivery = subtotal > 0 ? (subtotal >= 999 ? 0 : 49) : 0;

  return {
    subtotal,
    delivery,
    total: subtotal + delivery
  };
}

function renderCart() {
  const host = $("cartItems");

  if (!cart.length) {
    host.innerHTML = `
      <div class="empty-state">
        <h2>Your cart is empty</h2>
        <p>Add a product to get started.</p>
        <button class="button primary" data-view="home">Explore products</button>
      </div>
    `;
  } else {
    host.innerHTML = cart.map(item => {
      const product = products.find(p => p.id === item.id);
      if (!product) return "";

      return `
        <div class="cart-row">
          <div class="cart-emoji">${product.emoji}</div>
          <div class="cart-details">
            <h3>${product.name}</h3>
            <p>${money(product.price)} each</p>
            <div class="quantity-controls">
              <button data-action="decrease" data-id="${item.id}" aria-label="Decrease quantity">−</button>
              <strong>${item.quantity}</strong>
              <button data-action="increase" data-id="${item.id}" aria-label="Increase quantity">+</button>
              <button class="remove-button" data-action="remove" data-id="${item.id}">Remove</button>
            </div>
          </div>
          <strong>${money(product.price * item.quantity)}</strong>
        </div>
      `;
    }).join("");
  }

  const totals = cartTotals();

  $("cartSubtotal").textContent = money(totals.subtotal);
  $("deliveryFee").textContent = money(totals.delivery);
  $("cartTotal").textContent = money(totals.total);

  updateCartCount();
}

function changeCart(id, action) {
  const item = cart.find(entry => entry.id === id);
  if (!item) return;

  if (action === "increase") {
    item.quantity += 1;
  }

  if (action === "decrease") {
    item.quantity -= 1;
  }

  if (action === "remove" || item.quantity <= 0) {
    cart = cart.filter(entry => entry.id !== id);
  }

  saveState();
  renderCart();
}

function renderCheckoutSummary() {
  const host = $("checkoutSummary");

  host.innerHTML = cart.map(item => {
    const product = products.find(p => p.id === item.id);

    return product
      ? `<div class="summary-line">
           <span>${product.name} × ${item.quantity}</span>
           <strong>${money(product.price * item.quantity)}</strong>
         </div>`
      : "";
  }).join("") || `<p class="muted">Your cart is empty.</p>`;

  $("checkoutTotal").textContent = money(cartTotals().total);
}

function renderOrders() {
  const host = $("ordersList");

  if (!orders.length) {
    host.innerHTML = `
      <div class="panel empty-state">
        <h2>No orders yet</h2>
        <p>Your placed demo orders will appear here.</p>
        <button class="button primary" data-view="home">Start shopping</button>
      </div>
    `;
    return;
  }

  host.innerHTML = orders.map(order => `
    <article class="order-card">
      <h3>Order ${order.id}</h3>
      <p>Placed: ${order.date}</p>
      <p>Items: ${order.items.map(item =>
        `${item.name} × ${item.quantity}`
      ).join(", ")}</p>
      <p>Payment: ${order.payment}</p>
      <p>Total: <strong>${money(order.total)}</strong></p>
      <span class="status">Order confirmed (demo)</span>
    </article>
  `).join("");
}

function renderDashboard() {
  $("accountName").textContent = account ? account.name : "Guest";
  $("accountEmail").textContent = account ? account.email : "Not signed in";
  $("avatarInitial").textContent = account
    ? account.name.charAt(0).toUpperCase()
    : "G";

  $("orderCount").textContent = orders.length;

  updateCartCount();
}

function placeOrder(event) {
  event.preventDefault();

  if (!cart.length) {
    showToast("Your cart is empty.");
    showView("cart");
    return;
  }

  const name = $("customerName").value.trim();
  const phone = $("customerPhone").value.trim();
  const address = $("customerAddress").value.trim();

  if (!/^[0-9]{10}$/.test(phone)) {
    showToast("Enter a valid 10-digit mobile number.");
    $("customerPhone").focus();
    return;
  }

  const payment = document.querySelector(
    'input[name="payment"]:checked'
  ).value;

  const items = cart.map(item => {
    const product = products.find(p => p.id === item.id);

    return {
      name: product.name,
      quantity: item.quantity,
      price: product.price
    };
  });

  const order = {
    id: "NM" + Date.now().toString().slice(-8),
    date: new Date().toLocaleString("en-IN"),
    customer: name,
    phone,
    address,
    payment,
    items,
    total: cartTotals().total
  };

  orders.unshift(order);
  cart = [];

  saveState();

  $("checkoutForm").reset();
  updateCartCount();
  renderOrders();

  showToast("Order confirmed! Thank you for shopping.");
  showView("orders");
}

function register(event) {
  event.preventDefault();

  const name = $("registerName").value.trim();
  const email = $("registerEmail").value.trim().toLowerCase();
  const password = $("registerPassword").value;

  account = { name, email, password };

  saveState();

  $("registerForm").reset();

  showToast("Demo account created.");
  showView("dashboard");
}

function login(event) {
  event.preventDefault();

  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;

  if (!account || account.email !== email || account.password !== password) {
    showToast("Demo account not found. Create an account first.");
    return;
  }

  $("loginForm").reset();

  showToast("Welcome back!");
  showView("dashboard");
}

function logout() {
  account = null;

  saveState();

  showToast("You have signed out.");
  showView("home");
}

/* Navigation and product/cart buttons */
document.addEventListener("click", event => {
  const viewButton = event.target.closest("[data-view]");

  if (viewButton) {
    showView(viewButton.dataset.view);
    return;
  }

  const addButton = event.target.closest(".add-to-cart");

  if (addButton) {
    addToCart(Number(addButton.dataset.id));
    return;
  }

  const cartButton = event.target.closest("[data-action]");

  if (cartButton) {
    changeCart(
      Number(cartButton.dataset.id),
      cartButton.dataset.action
    );
  }
});

$("searchForm").addEventListener("submit", event => {
  event.preventDefault();

  searchTerm = $("searchInput").value.trim();

  renderProducts();
  showView("home");

  $("productsSection").scrollIntoView({ behavior: "smooth" });
});

$("searchInput").addEventListener("input", event => {
  searchTerm = event.target.value.trim();
  renderProducts();
});

$("sortSelect").addEventListener("change", renderProducts);

$("categoryRow").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;

  activeCategory = button.dataset.category;

  document.querySelectorAll(".category").forEach(item => {
    item.classList.remove("active");
  });

  button.classList.add("active");
  renderProducts();
});

$("shopNowBtn").addEventListener("click", () => {
  $("productsSection").scrollIntoView({ behavior: "smooth" });
});

$("showLoginBtn").addEventListener("click", () => showView("login"));
$("showRegisterBtn").addEventListener("click", () => showView("register"));
$("loginToRegister").addEventListener("click", () => showView("register"));
$("registerToLogin").addEventListener("click", () => showView("login"));

$("loginForm").addEventListener("submit", login);
$("registerForm").addEventListener("submit", register);
$("logoutBtn").addEventListener("click", logout);

$("checkoutBtn").addEventListener("click", () => {
  if (!cart.length) {
    showToast("Add products before checkout.");
    return;
  }

  showView("checkout");
});

$("checkoutForm").addEventListener("submit", placeOrder);

$("themeToggle").addEventListener("change", event => {
  document.body.classList.toggle("light-theme", !event.target.checked);

  localStorage.setItem(
    "novaGalaxyTheme",
    event.target.checked ? "on" : "off"
  );
});

$("notificationToggle").addEventListener("change", event => {
  localStorage.setItem(
    "novaNotifications",
    event.target.checked ? "on" : "off"
  );

  showToast("Notification preference saved.");
});

/* Initial setup */
const savedTheme = localStorage.getItem("novaGalaxyTheme");

if (savedTheme === "off") {
  document.body.classList.add("light-theme");
  $("themeToggle").checked = false;
}

const savedNotifications = localStorage.getItem("novaNotifications");

if (savedNotifications === "off") {
  $("notificationToggle").checked = false;
}

renderProducts();
updateCartCount();
renderDashboard();