let token = localStorage.getItem("nm_token") || "";

function headers() {
  const h = { "Content-Type": "application/json" };
  if (token) h.Authorization = "Bearer " + token;
  return h;
}

function flash(msg, ok) {
  const el = document.getElementById("flash");
  el.hidden = false;
  el.className = "flash " + (ok ? "ok" : "bad");
  el.textContent = msg;
}

function show(name) {
  for (const s of document.querySelectorAll("main > section")) s.hidden = true;
  document.getElementById("view-" + name).hidden = false;
  if (name === "cart") renderCart();
  if (name === "orders") renderOrders();
}

async function loadProducts(q) {
  const url = q ? `/api/products?q=${encodeURIComponent(q)}` : "/api/products";
  const list = await fetch(url).then((r) => r.json());
  const grid = document.getElementById("grid");
  grid.innerHTML = list
    .map(
      (p) => `<article class="pcard" data-testid="product-card" data-id="${p.id}">
      <div class="emo">${p.image}</div>
      <h3>${p.name}</h3>
      <p>${p.description}</p>
      <div class="price">$${p.price}</div>
      ${p.stock ? `<button data-testid="add-to-cart" data-id="${p.id}">Add to cart</button>` : `<div class="stockout">Out of stock</div>`}
    </article>`
    )
    .join("");
  grid.querySelectorAll("[data-testid=add-to-cart]").forEach((btn) => {
    btn.addEventListener("click", () => add(btn.getAttribute("data-id")));
  });
}

async function add(id) {
  const res = await fetch("/api/cart/items", { method: "POST", headers: headers(), body: JSON.stringify({ productId: id, qty: 1 }) });
  const data = await res.json();
  if (!res.ok) return flash(data.error || "login required", false);
  document.getElementById("cartQty").textContent = data.count;
  flash("Added to cart", true);
}

async function refreshCartCount() {
  if (!token) return;
  const res = await fetch("/api/cart", { headers: headers() });
  if (!res.ok) return;
  const data = await res.json();
  document.getElementById("cartQty").textContent = data.count;
}

async function renderCart() {
  const box = document.getElementById("cartBox");
  if (!token) {
    box.innerHTML = "<p>Log in to see your cart.</p>";
    return;
  }
  const data = await fetch("/api/cart", { headers: headers() }).then((r) => r.json());
  document.getElementById("cartQty").textContent = data.count;
  box.innerHTML = data.items.length
    ? data.items.map((i) => `<div class="card"><strong>${i.name}</strong> × ${i.qty} — $${i.lineTotal}</div>`).join("") + `<p>Subtotal $${data.subtotal}</p>`
    : "<p>Cart is empty.</p>";
}

async function renderOrders() {
  const box = document.getElementById("orderBox");
  if (!token) {
    box.innerHTML = "<p>Log in to see orders.</p>";
    return;
  }
  const res = await fetch("/api/orders", { headers: headers() });
  const data = await res.json();
  if (!res.ok) return flash(data.error, false);
  box.innerHTML = (data || []).map((o) => `<div class="card"><strong>${o.id}</strong> · $${o.total} · ${o.status}</div>`).join("") || "<p>No orders yet.</p>";
}

document.getElementById("btnAuth").onclick = () => show("auth");
document.getElementById("btnCart").onclick = () => show("cart");
document.getElementById("btnOrders").onclick = () => show("orders");
document.querySelector("[data-testid=nav-shop]").onclick = (e) => {
  e.preventDefault();
  show("shop");
};
document.getElementById("searchForm").onsubmit = (e) => {
  e.preventDefault();
  loadProducts(document.getElementById("q").value);
  show("shop");
};
document.getElementById("loginForm").onsubmit = async (e) => {
  e.preventDefault();
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      email: document.getElementById("email").value,
      password: document.getElementById("password").value,
    }),
  });
  const data = await res.json();
  if (!res.ok) return flash(data.error, false);
  token = data.token;
  localStorage.setItem("nm_token", token);
  flash("Welcome " + data.user.name, true);
  await refreshCartCount();
  show("shop");
};
document.getElementById("registerForm").onsubmit = async (e) => {
  e.preventDefault();
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      name: document.getElementById("rname").value,
      email: document.getElementById("remail").value,
      password: document.getElementById("rpass").value,
    }),
  });
  const data = await res.json();
  if (!res.ok) return flash(data.error, false);
  token = data.token;
  localStorage.setItem("nm_token", token);
  flash("Account created", true);
  show("shop");
};
document.getElementById("checkoutForm").onsubmit = async (e) => {
  e.preventDefault();
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      coupon: document.getElementById("coupon").value,
      address: {
        name: document.getElementById("cname").value,
        line: document.getElementById("cline").value,
        city: document.getElementById("ccity").value,
      },
    }),
  });
  const data = await res.json();
  if (!res.ok) return flash(data.error, false);
  flash("Order " + data.order.id + " placed", true);
  document.getElementById("cartQty").textContent = "0";
  const conf = document.createElement("div");
  conf.dataset.testid = "order-confirmation";
  conf.textContent = "Confirmed " + data.order.id;
  document.getElementById("cartBox").prepend(conf);
};

loadProducts();
refreshCartCount();
