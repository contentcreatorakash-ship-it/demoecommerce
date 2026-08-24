import Fastify from "fastify";
import cors from "@fastify/cors";
import staticFiles from "@fastify/static";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  users,
  products,
  orders,
  reviews,
  tokens,
  coupons,
  publicUser,
  productPublic,
  cartOf,
  nextOrderId,
  nextUserId,
  type User,
} from "./store.ts";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.SHOP_PORT || 5410);

function tokenFor(userId: string) {
  const t = randomBytes(18).toString("hex");
  tokens.set(t, userId);
  return t;
}

function userFromAuth(header?: string): User | null {
  const m = /^Bearer\s+(.+)$/i.exec(header || "");
  if (!m) return null;
  const uid = tokens.get(m[1]);
  if (!uid) return null;
  return users.find((u) => u.id === uid) || null;
}

function cartView(userId: string) {
  const cart = cartOf(userId);
  const items = cart.items.map((l) => {
    const p = products.find((x) => x.id === l.productId)!;
    return {
      productId: l.productId,
      sku: p.sku,
      name: p.name,
      image: p.image,
      qty: l.qty,
      price: p.price,
      lineTotal: p.price * l.qty,
      stock: p.stock,
    };
  });
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  return { items, subtotal, count: items.reduce((s, i) => s + i.qty, 0) };
}

const app = Fastify({ logger: false });
await app.register(cors, { origin: true });
await app.register(staticFiles, { root: join(__dirname, "../public") });

app.get("/api/health", async () => ({ ok: true, service: "novamart", time: new Date().toISOString() }));

app.post<{ Body: { name: string; email: string; password: string } }>("/api/auth/register", async (req, reply) => {
  const { name, email, password } = req.body || ({} as { name?: string; email?: string; password?: string });
  if (!name || !email || !password) return reply.code(400).send({ error: "name, email, password required" });
  if (password.length < 8) return reply.code(400).send({ error: "password must be at least 8 characters" });
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return reply.code(409).send({ error: "email already registered" });
  }
  const user: User = { id: nextUserId(), name, email, password, role: "customer" };
  users.push(user);
  return { token: tokenFor(user.id), user: publicUser(user) };
});

app.post<{ Body: { email: string; password: string } }>("/api/auth/login", async (req, reply) => {
  const { email, password } = req.body || ({} as { email?: string; password?: string });
  const user = users.find((u) => u.email.toLowerCase() === String(email || "").toLowerCase() && u.password === password);
  if (!user) return reply.code(401).send({ error: "Invalid email or password" });
  return { token: tokenFor(user.id), user: publicUser(user) };
});

app.get("/api/auth/me", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  return { user: publicUser(u) };
});

app.get<{ Querystring: { q?: string; category?: string } }>("/api/products", async (req) => {
  const q = (req.query.q || "").toLowerCase();
  const cat = (req.query.category || "").toLowerCase();
  return products
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
    .filter((p) => !cat || p.category === cat)
    .map(productPublic);
});

app.get<{ Params: { id: string } }>("/api/products/:id", async (req, reply) => {
  const p = products.find((x) => x.id === req.params.id || x.sku === req.params.id);
  if (!p) return reply.code(404).send({ error: "product not found" });
  return { ...productPublic(p), reviews: reviews.filter((r) => r.productId === p.id) };
});

app.get("/api/cart", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  return cartView(u.id);
});

app.post<{ Body: { productId: string; qty?: number } }>("/api/cart/items", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  const productId = req.body?.productId;
  const qty = Number(req.body?.qty ?? 1);
  const p = products.find((x) => x.id === productId);
  if (!p) return reply.code(404).send({ error: "product not found" });
  if (p.stock <= 0) return reply.code(409).send({ error: "out of stock" });
  const cart = cartOf(u.id);
  const line = cart.items.find((i) => i.productId === p.id);
  const nextQty = (line?.qty || 0) + qty;
  if (nextQty < 1) return reply.code(400).send({ error: "qty must be >= 1" });
  if (nextQty > p.stock) return reply.code(409).send({ error: "quantity exceeds stock" });
  if (line) line.qty = nextQty;
  else cart.items.push({ productId: p.id, qty: nextQty });
  return cartView(u.id);
});

app.patch<{ Params: { productId: string }; Body: { qty: number } }>("/api/cart/items/:productId", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  const cart = cartOf(u.id);
  const line = cart.items.find((i) => i.productId === req.params.productId);
  if (!line) return reply.code(404).send({ error: "line not in cart" });
  const p = products.find((x) => x.id === line.productId)!;
  const qty = Number(req.body?.qty);
  if (qty === 0) {
    cart.items = cart.items.filter((i) => i.productId !== line.productId);
    return cartView(u.id);
  }
  if (qty > p.stock) return reply.code(409).send({ error: "quantity exceeds stock" });
  line.qty = qty;
  return cartView(u.id);
});

app.delete<{ Params: { productId: string } }>("/api/cart/items/:productId", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  const cart = cartOf(u.id);
  cart.items = cart.items.filter((i) => i.productId !== req.params.productId);
  return cartView(u.id);
});

app.post<{ Body: { coupon?: string; address?: { name: string; line: string; city: string } } }>("/api/checkout", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  const view = cartView(u.id);
  if (!view.items.length) return reply.code(400).send({ error: "cart is empty" });
  const addr = req.body?.address;
  if (!addr?.name || !addr?.line || !addr?.city) return reply.code(400).send({ error: "shipping name, line, city required" });
  const code = (req.body?.coupon || "").trim().toUpperCase();
  let discount = 0;
  if (code) {
    const rate = coupons[code];
    if (!rate) return reply.code(400).send({ error: "unknown coupon" });
    discount = Math.round(view.subtotal * rate * 100) / 100;
  }
  for (const line of view.items) {
    const p = products.find((x) => x.id === line.productId)!;
    if (line.qty > p.stock) return reply.code(409).send({ error: `insufficient stock for ${p.sku}` });
  }
  for (const line of view.items) {
    const p = products.find((x) => x.id === line.productId)!;
    p.stock -= line.qty;
  }
  const order = {
    id: nextOrderId(),
    userId: u.id,
    items: view.items.map((i) => ({ productId: i.productId, qty: i.qty, name: i.name, price: i.price })),
    coupon: code || null,
    discount,
    total: Math.round((view.subtotal - discount) * 100) / 100,
    address: addr,
    createdAt: new Date().toISOString(),
    status: "paid" as const,
  };
  orders.push(order);
  cartOf(u.id).items = [];
  return { order };
});

app.get("/api/orders", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  return orders.filter((o) => o.userId === u.id);
});

app.get<{ Params: { id: string } }>("/api/orders/:id", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  const o = orders.find((x) => x.id === req.params.id);
  if (!o) return reply.code(404).send({ error: "order not found" });
  if (o.userId !== u.id && u.role !== "admin") return reply.code(403).send({ error: "forbidden" });
  return { order: o };
});

app.get("/api/admin/orders", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  if (u.role !== "admin") return reply.code(403).send({ error: "admin only" });
  return orders;
});

app.get("/api/admin/users", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  if (u.role !== "admin") return reply.code(403).send({ error: "admin only" });
  return users.map(publicUser);
});

app.post<{ Body: { productId: string; rating: number; comment: string } }>("/api/reviews", async (req, reply) => {
  const u = userFromAuth(req.headers.authorization);
  if (!u) return reply.code(401).send({ error: "unauthorized" });
  const { productId, rating, comment } = req.body || ({} as { productId?: string; rating?: number; comment?: string });
  const p = products.find((x) => x.id === productId);
  if (!p) return reply.code(404).send({ error: "product not found" });
  const r = Number(rating);
  if (r < 1 || r > 5) return reply.code(400).send({ error: "rating 1-5" });
  const review = { id: `rv-${reviews.length + 1}`, productId, userId: u.id, rating: r, comment: String(comment || "").slice(0, 500) };
  reviews.push(review);
  return { review };
});

app.setNotFoundHandler((req, reply) => {
  if (req.url.startsWith("/api/")) return reply.code(404).send({ error: "not found" });
  return reply.sendFile("index.html");
});

await app.listen({ port: PORT, host: "0.0.0.0" });
console.log(`NovaMart shop http://127.0.0.1:${PORT}`);
