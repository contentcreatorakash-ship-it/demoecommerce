# NovaMart — Technical Specification

**Version:** 1.0  
**Date:** August 2026  
**Repository:** https://github.com/contentcreatorakash-ship-it/demoecommerce  
**Runtime:** Node.js 20+, TypeScript, Fastify 5  
**Default port:** 5410 (`SHOP_PORT`)

---

## 1. Architecture overview

```
Browser (public/index.html + app.js)
        │ HTTP
        ▼
Fastify server (src/index.ts)
        ├── Static files (public/)
        ├── REST API (/api/*)
        └── In-memory store (src/store.ts)
```

NovaMart is a **monolithic Node service**: one process serves both the storefront and JSON APIs. State lives in memory (users, products, carts, orders, reviews, tokens). Restart clears transactional data except seeded users/products.

## 2. Technology stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 20+ |
| Language | TypeScript (executed via `tsx`) |
| HTTP | Fastify 5 |
| CORS | `@fastify/cors` (origin: true) |
| Static UI | `@fastify/static` → `public/` |
| Persistence | In-memory Maps/arrays (demo only) |
| Auth | Bearer token in `Authorization` header |

## 3. Project structure

```
demoecommerce/
├── package.json
├── tsconfig.json
├── public/
│   ├── index.html      # Storefront shell
│   ├── app.js          # Client-side fetch calls
│   └── styles.css
└── src/
    ├── index.ts        # Routes + server bootstrap
    └── store.ts        # Seed data + helpers
```

## 4. Data model

### User
```typescript
{ id, name, email, password, role: "customer" | "admin" }
```
Public responses omit `password`.

### Product
```typescript
{ id, sku, name, description, price, stock, category, image }
```
API adds `inStock: boolean`.

### Cart
Per-user `{ userId, items: [{ productId, qty }] }`.

### Order
```typescript
{
  id, userId,
  items: [{ productId, qty, name, price }],
  coupon, discount, total,
  address: { name, line, city },
  createdAt, status: "paid"
}
```

### Review
```typescript
{ id, productId, userId, rating: 1-5, comment }
```

### Auth tokens
`Map<token, userId>` — opaque hex string, no expiry in demo.

## 5. API specification

Base URL: `/api`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | /health | none | `{ ok, service, time }` |
| POST | /auth/register | none | Body: `{ name, email, password }` → `{ token, user }` |
| POST | /auth/login | none | Body: `{ email, password }` → `{ token, user }` or 401 |
| GET | /auth/me | bearer | Current user |
| GET | /products | none | Query: `q`, `category` |
| GET | /products/:id | none | Detail + reviews; id or SKU |
| GET | /cart | bearer | Cart view with totals |
| POST | /cart/items | bearer | Body: `{ productId, qty? }` |
| PATCH | /cart/items/:productId | bearer | Body: `{ qty }` (0 removes line) |
| DELETE | /cart/items/:productId | bearer | Remove line |
| POST | /checkout | bearer | Body: `{ coupon?, address: { name, line, city } }` |
| GET | /orders | bearer | Own orders only |
| GET | /orders/:id | bearer | Own order or admin |
| GET | /admin/orders | admin | All orders |
| GET | /admin/users | admin | All users (public fields) |
| POST | /reviews | bearer | Body: `{ productId, rating, comment }` |

### Status codes (common)

- **400** — validation (empty cart, bad JSON, unknown coupon, bad rating)
- **401** — missing/invalid token
- **403** — forbidden (admin route as customer, IDOR order)
- **404** — unknown product/order/route
- **409** — conflict (duplicate email, out of stock, qty > stock)

## 6. Business rules (implementation)

1. **Stock:** Decremented only on successful checkout; cart add checks `stock > 0` and `qty <= stock`.
2. **Coupon SAVE10:** 10% of subtotal, rounded to 2 decimals; unknown codes rejected before order creation.
3. **Cart clear:** After checkout success, user's cart items array emptied.
4. **Admin role:** Only `admin@novamart.test` seed user has `role: "admin"`.
5. **Search:** Client-side filter on name, description, SKU (case-insensitive substring).

## 7. UI automation hooks (`data-testid`)

| testid | Element |
|---|---|
| nav-shop | Brand / home link |
| search-input, search-btn | Catalog search |
| product-grid, product-card | Catalog grid |
| add-to-cart | Add button on card |
| login-open | Account nav |
| email, password, login-btn | Login form |
| register-btn | Register form |
| cart-link, cart-qty | Cart nav + badge |
| coupon, checkout-btn | Checkout form |
| order-confirmation | Post-checkout message |
| flash-ok, flash-error | Status banners |

## 8. Security notes (demo)

- Passwords stored in plain text in memory (demo only — never production).
- Tokens are random 36-char hex, no refresh/expiry.
- No rate limiting on login (security tests should note this).
- CORS allows all origins for demo convenience.
- Security tests expect admin isolation and no hash leakage in JSON.

## 9. Deployment

```bash
npm install
SHOP_PORT=5410 npm start
```

**PM2 (production server):**
- Process: `novamart-shop`
- Path: `/opt/qa-multigent/shop`
- Nginx: `novamart.akashaggarwal.in` → `127.0.0.1:5410`

## 10. Environment variables

| Variable | Default | Purpose |
|---|---|---|
| SHOP_PORT | 5410 | HTTP listen port |

## 11. Git webhook integration (QA factory)

Point the QA orchestrator git field to:

`https://github.com/contentcreatorakash-ship-it/demoecommerce`

On push, `/api/webhooks/github` on the orchestrator re-runs regression/API/security smoke against the live shop URL configured in `SHOP_URL`.

## 12. Known limitations

- In-memory only — no PostgreSQL/Redis.
- No email verification or password reset.
- No pagination on product list.
- Single-server demo; not horizontally scaled.
