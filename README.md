# NovaMart — Demo Ecommerce

Dummy ecommerce storefront + REST API used as the system under test for the QA Multi-Agent Factory.

## Run

```bash
npm install
npm start
```

Opens on `http://127.0.0.1:5410` (override with `SHOP_PORT`).

## Seed accounts

| Email | Password | Role |
|---|---|---|
| shopper@novamart.test | Shopper123! | customer |
| shopper2@novamart.test | Shopper123! | customer |
| admin@novamart.test | Admin123! | admin |

Coupon: `SAVE10` · SKU `NM-TEA-OS` is out of stock.

## Main APIs

- `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me`
- `GET /api/products` · `GET /api/products/:id`
- Cart, checkout, orders, admin orders/users, reviews
- `GET /api/health`

## Stack

Node.js, Fastify, TypeScript (`tsx`), static UI in `public/`.

## Requirements docs

PRD and technical specification (PDF + markdown) live in [`docs/`](./docs/):

- [NovaMart PRD](./docs/novamart-prd.md) · [PDF](./docs/NovaMart-PRD.pdf)
- [Tech spec](./docs/novamart-tech-spec.md) · [PDF](./docs/NovaMart-Tech-Spec.pdf)

These are the sample documents for the QA Multi-Agent Factory intake flow.
