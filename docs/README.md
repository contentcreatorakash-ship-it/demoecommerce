# NovaMart requirements & technical specification

Documents used as sample intake for the [QA Multi-Agent Factory](https://github.com/contentcreatorakash-ship-it/demoecommerce) system under test.

| Document | PDF | Markdown |
|---|---|---|
| Product Requirements (PRD) | [NovaMart-PRD.pdf](./NovaMart-PRD.pdf) | [novamart-prd.md](./novamart-prd.md) |
| Technical Specification | [NovaMart-Tech-Spec.pdf](./NovaMart-Tech-Spec.pdf) | [novamart-tech-spec.md](./novamart-tech-spec.md) |

## PRD highlights

- Personas: shopper, admin, guest
- Requirements **REQ-001** through **REQ-N07** (functional + non-functional)
- Seed accounts, coupon `SAVE10`, out-of-stock SKU `NM-TEA-OS`
- Acceptance criteria for cart, checkout, auth, admin, reviews

## Tech spec highlights

- Fastify + TypeScript REST API on port **5410**
- Endpoints: auth, products, cart, checkout, orders, admin, reviews, health
- In-memory store, plain-text passwords (demo only)
- GitHub: https://github.com/contentcreatorakash-ship-it/demoecommerce

Use these files with the agent factory portal: upload both PDFs, paste this repo URL, and run the pipeline.
