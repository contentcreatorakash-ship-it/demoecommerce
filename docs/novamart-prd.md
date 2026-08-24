# NovaMart — Product Requirements Document (PRD)

**Version:** 1.0  
**Date:** August 2026  
**Owner:** Akash Aggarwal  
**System under test:** NovaMart demo ecommerce  
**Live URL:** https://novamart.akashaggarwal.in  
**Source code:** https://github.com/contentcreatorakash-ship-it/demoecommerce

---

## 1. Executive summary

NovaMart is a lightweight online store for developer lifestyle goods. Shoppers browse a catalog, search products, manage a cart, apply a coupon, and place orders. Registered customers can view their order history. Admins can view all orders and users.

This product exists as a **realistic system under test** for the QA Multi-Agent Factory — a pipeline that gathers requirements, plans tests, automates them, and files bugs.

## 2. Goals & success metrics

| Goal | Success metric |
|---|---|
| Shoppers can buy a product end-to-end | ≥95% successful checkout in happy-path tests |
| Stock integrity | No oversell; out-of-stock items blocked at cart |
| Customer privacy | User A cannot read User B's orders |
| Admin isolation | Customer tokens cannot access admin APIs |
| Demo readiness | Catalog, cart, checkout usable without payment gateway |

## 3. Personas & actors

- **Guest** — browse catalog and search; must register/login to checkout.
- **Customer** — register, login, cart, checkout, view own orders, write reviews.
- **Admin** — view all orders and users; no storefront admin UI required for MVP.

## 4. User journeys

1. **Browse & buy:** Open shop → search/browse → add to cart → login → checkout with address → order confirmation.
2. **Returning shopper:** Login → add items → apply coupon SAVE10 → place order → view orders list.
3. **Negative stock:** Attempt to add SKU `NM-TEA-OS` (out of stock) → clear error, cart unchanged.
4. **Invalid coupon:** Checkout with unknown coupon → rejected with message.
5. **Authorization:** Shopper tries to open another user's order → forbidden.

## 5. Functional requirements

### 5.1 Authentication (REQ-AUTH)

| ID | Requirement | Priority |
|---|---|---|
| REQ-001 | Register with name, email, password (min 8 chars) | P0 |
| REQ-002 | Reject duplicate email on register (409) | P0 |
| REQ-003 | Login with email + password returns bearer token | P0 |
| REQ-004 | Invalid login returns 401 with generic message | P0 |
| REQ-005 | `/api/auth/me` returns current user when token valid | P1 |

### 5.2 Catalog (REQ-CAT)

| ID | Requirement | Priority |
|---|---|---|
| REQ-010 | List products with name, price, stock, category, image | P0 |
| REQ-011 | Product detail by id or SKU; 404 if missing | P0 |
| REQ-012 | Search `?q=` filters name/description/SKU (case-insensitive) | P0 |
| REQ-013 | Out-of-stock products visible but not addable to cart | P0 |

### 5.3 Cart (REQ-CART)

| ID | Requirement | Priority |
|---|---|---|
| REQ-020 | Add in-stock item to cart (auth required) | P0 |
| REQ-021 | Reject quantity > available stock (409) | P0 |
| REQ-022 | Update quantity and remove line items | P1 |
| REQ-023 | Cart shows line totals and subtotal | P0 |

### 5.4 Checkout & orders (REQ-ORD)

| ID | Requirement | Priority |
|---|---|---|
| REQ-030 | Checkout requires non-empty cart + shipping name/address/city | P0 |
| REQ-031 | Coupon `SAVE10` gives 10% discount; unknown coupon → 400 | P1 |
| REQ-032 | Successful checkout creates order, decrements stock, clears cart | P0 |
| REQ-033 | Customer lists only own orders | P0 |
| REQ-034 | Customer cannot fetch another customer's order (403/404) | P0 |
| REQ-035 | Admin lists all orders; customer gets 403 on admin route | P0 |

### 5.5 Reviews (REQ-REV)

| ID | Requirement | Priority |
|---|---|---|
| REQ-040 | Logged-in customer posts rating 1–5 + comment on a product | P2 |

## 6. Non-functional requirements

| ID | Area | Requirement |
|---|---|---|
| REQ-N01 | Performance | Catalog p95 < 800ms @ 15 VUs for 15s; error rate < 5% |
| REQ-N02 | Security | Admin routes require admin role; no password hashes in JSON |
| REQ-N03 | Security | Search must not reflect raw XSS or SQLi payloads |
| REQ-N04 | Reliability | Malformed JSON → 400; unknown route → 404 |
| REQ-N05 | Usability | Flash errors on failed login/checkout |
| REQ-N06 | Accessibility | Inputs labeled; primary actions use `data-testid` |
| REQ-N07 | Compatibility | Responsive layout for desktop and mobile |

## 7. Out of scope

Payment gateway integration, email notifications, tax engine, multi-currency, warehouse WMS, native mobile apps, inventory replenishment UI.

## 8. Seed & test data

| Email | Password | Role |
|---|---|---|
| shopper@novamart.test | Shopper123! | customer |
| shopper2@novamart.test | Shopper123! | customer |
| admin@novamart.test | Admin123! | admin |

- Coupon: **SAVE10** (10% off)  
- Out-of-stock SKU: **NM-TEA-OS**

## 9. UI surfaces

Home/catalog, account (login/register), cart, checkout, orders list, flash messages. All interactive elements expose `data-testid` for automation.

## 10. Acceptance criteria (release)

- [ ] All P0 requirements have automated API coverage  
- [ ] Happy-path user flow completes without manual DB edits  
- [ ] IDOR and admin isolation tests pass  
- [ ] Performance smoke meets REQ-N01 thresholds on demo server  
- [ ] Security smoke (headers, authz, injection) passes
