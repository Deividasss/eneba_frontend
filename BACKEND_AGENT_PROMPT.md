# Backend implementation prompt

Give this prompt to the AI agent implementing the separate backend project. The frontend is a React + TypeScript + Vite application. Implement the API described below in a separate Symfony/PHP project; do not move frontend files into the backend project.

---

## Role and goal

You are a senior PHP/Symfony engineer. Build a production-minded, small digital-game marketplace backend for the accompanying frontend. Use **PHP 8.3+, Symfony 7, Doctrine ORM, PostgreSQL, and a versioned JSON REST API**. The project will be deployed to Railway; the frontend will be deployed to Vercel. All payments are test/simulated only: never connect a live payment provider or charge real money.

Deliver a complete, runnable backend repository, including code, tests, `.env.example`, Railway deployment configuration/instructions, and a concise README. Follow Symfony conventions, use strict types, DTOs/validation, explicit error responses, and no broad exception swallowing. Because the assignment requires a complete AI conversation log, save the full backend-agent prompts and responses (not a summary) in `AI_CHAT_LOG.md` as you work.

## Core functional requirements

1. **Catalog and search**
   - Public, paginated product catalog with filters: `q`, `platform`, `region`, `category`, `minPrice`, `maxPrice`; sorting: `discount`, `price_asc`, `price_desc`, `rating`.
   - `q` searches product names using PostgreSQL full-text/trigram search or a documented, safe typo-tolerant approach (enable `pg_trgm` when available, with a robust partial-match fallback).
   - Product detail by slug includes the full description and seller offers, sorted by price ascending.
   - Validate page/limit, filter ranges, sort values, and query lengths. Return stable pagination metadata.

2. **Homepage**
   - `GET /api/v1/homepage` returns independently managed homepage content: hero/banner, browse categories, best sellers, and deals.
   - Store homepage blocks/placements in the database and load the product cards referenced by each block. Do not hardcode the homepage response in a controller. Return only active blocks, ordered by configured position. Seed usable demo content.
   - Each block must be independently editable in the database; a small admin UI is not required.

3. **Accounts and orders**
   - Registration, sign-in, sign-out/refresh strategy as appropriate, and authenticated order history.
   - Hash passwords with Symfony PasswordHasher. Use secure, expiring authentication; prefer an HttpOnly, Secure, SameSite=None cookie for the cross-origin Vercel/Railway deployment, with credentials-enabled CORS restricted to configured origins and a CSRF defense for state-changing requests. Ensure the cookie is scoped correctly for the deployed hostnames. Never store plaintext passwords or expose password hashes/tokens in API responses. Add basic login throttling.
   - Checkout requires an authenticated user. Accept product IDs and quantities, validate availability and stock, and calculate prices on the server from the database (never trust client-sent prices).
   - Implement a **simulated test payment** that clearly cannot charge real money. In a single database transaction, create an order, reserve/consume inventory, record the test payment, and assign unique digital keys. Do not return or log a key before successful order commit.
   - Return purchased keys to the authenticated buyer in the successful checkout response and expose them in order history. Ensure a key cannot be issued twice, including under concurrent requests.

4. **CORS and deployment**
   - Restrict CORS to configured Vercel origin(s) using an environment variable such as `CORS_ALLOW_ORIGIN`, and enable credentials only for those exact origins; support localhost for development only when explicitly configured.
   - Read the PostgreSQL DSN, application secret, JWT secrets, frontend origin, and port from environment variables. Never commit secrets.
   - Include `/api/v1/health` (do not expose secrets or database credentials).
   - Provide Railway-ready Dockerfile or Nixpacks setup and exact deployment steps. The app must listen on Railway's `$PORT` and trust the proxy only as configured.

## API contract required by the existing frontend

Use JSON and prefix every endpoint with `/api/v1`. Keep response property names compatible with the following TypeScript shapes. Use a consistent JSON error shape such as `{ "message": "...", "errors": {} }` and appropriate HTTP status codes.

### Product

```json
{
  "id": "stable-id",
  "slug": "example-game",
  "name": "Example Game",
  "edition": "Standard Edition",
  "platform": "PC",
  "region": "Global",
  "category": "Action",
  "price": 19.99,
  "oldPrice": 49.99,
  "rating": 4.8,
  "reviews": 120,
  "badge": "Great deal",
  "artwork": "art-example",
  "offers": [
    { "id": "offer-id", "seller": "Seller name", "price": 19.99, "delivery": "Instant delivery", "rating": 4.8 }
  ],
  "description": "Product description"
}
```

`badge` may be omitted or null. Use numeric JSON values for prices, ratings, and review counts. Include `offers` for product detail and provide an empty array when there are no offers.

### `GET /api/v1/homepage`

Return:

```json
{
  "hero": {
    "eyebrow": "THE NEXT LEVEL IS CALLING",
    "title": "Your next",
    "accent": "great game",
    "description": "A short hero description.",
    "image": "hero-neon",
    "actionLabel": "Explore deals",
    "actionHref": "/store?sort=discount"
  },
  "categories": [
    { "name": "PC games", "icon": "⌘", "count": "12,480+" }
  ],
  "bestSellers": [/* Product[] */],
  "deals": [/* Product[] */]
}
```

All of these values, including block copy and product placements, must come from persisted homepage configuration/catalog data (the example is illustrative, not controller fallback data).

### `GET /api/v1/products`

Query params: `q`, `platform`, `region`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, `limit`.

Return `{ "data": [/* Product[] */], "total": 0, "page": 1, "limit": 24 }`.

### `GET /api/v1/products/{slug}`

Return a single `Product`; return 404 for an unknown slug.

### `POST /api/v1/auth/register`

Request: `{ "name": "Alex Morgan", "email": "alex@example.com", "password": "..." }`.
Return an authenticated user object `{ "id": "...", "name": "...", "email": "..." }` and establish the documented secure auth mechanism (prefer the HttpOnly cookie; frontend fetch requests send credentials). Reject duplicate emails and invalid input.

### `POST /api/v1/auth/login`

Request: `{ "email": "alex@example.com", "password": "..." }`.
Return the same user object and set the HttpOnly cookie needed for subsequent authenticated requests. Do not return credential fields in the user object.

### `GET /api/v1/orders`

Requires authentication. Return `Order[]`:

```json
[
  {
    "id": "order-id",
    "createdAt": "2026-01-01T12:00:00Z",
    "total": 19.99,
    "items": [
      { "product": {/* Product */}, "quantity": 1, "key": "REDACTED-EXAMPLE-KEY" }
    ]
  }
]
```

Only the owning user may see their orders and keys.

### `POST /api/v1/orders`

Requires authentication. Request: `{ "items": [{ "productId": "stable-id", "quantity": 1 }], "paymentMethod": "test" }`.
Return the created `Order` in the same shape as above, including the purchased key(s), only after the simulated payment/order transaction succeeds. Reject an empty cart, invalid quantities, unavailable inventory, or any payment method other than the test method.

### `GET /api/v1/health`

Return a minimal status object, e.g. `{ "status": "ok" }`.

## Database and automatic table creation

Use PostgreSQL and Doctrine entities/repositories. Create a normalized schema for at least:

- users (unique email, password hash, display name, timestamps);
- products (unique slug, descriptive fields, platform, region, category, active status, timestamps);
- sellers and offers (price, delivery label, rating, offer/product/seller relations);
- inventory/digital keys (unique key value, product, availability/status; never expose keys publicly);
- orders, order items, and simulated payment records;
- homepage blocks and ordered product/category placements;
- categories or equivalent persisted category records.

Choose practical indexes and foreign keys, including uniqueness constraints for email, slug, digital key, and any relevant order/inventory relationships. Store money as integer minor units or PostgreSQL `NUMERIC`, and serialize to numeric decimal amounts consistently. Avoid floating-point arithmetic for authoritative price totals.

**Tables must be created automatically when the Railway service starts/deploys.** Implement this safely with Doctrine migrations: commit initial schema and seed migrations, and run `php bin/console doctrine:migrations:migrate --no-interaction` as a Railway pre-deploy/startup step before serving requests. Do not rely on manual database setup, `doctrine:schema:update --force` in production, or an unsafe per-request schema mutation. Make startup fail visibly if the migration command fails. Seed demo catalog, sellers/offers, homepage blocks, and enough unassigned digital keys for checkout with idempotent migrations/fixtures; never overwrite existing customer/order/key data on restart.

## Security, quality, and acceptance criteria

- Use DTOs and Symfony Validator; return helpful 400/401/403/404/409 responses without leaking internals.
- Prevent mass assignment, IDOR, SQL injection, duplicate key delivery, and price tampering. Apply ownership checks to order/key reads.
- Use Doctrine transactions and row-level locking/atomic inventory claims for checkout concurrency.
- Add focused tests for typo/partial search, filters/sorting, registration/login validation, anonymous checkout rejection, server-side price calculation, transaction rollback, and unique key assignment under competing purchases. Use PostgreSQL for integration tests where practical; document any test database requirement.
- Add fixtures with clearly fictional products and generated demo keys, not real commercial keys.
- Document initial setup, migrations/seeding, tests, environment variables, Railway deploy/start commands, CORS configuration for Vercel, API examples, and the fact that the payment flow is simulated.
- Preserve the full AI conversation history required by the assignment in `AI_CHAT_LOG.md`; do not replace the transcript with a summary.
- Do not build or modify the React frontend in this task. Ensure frontend API compatibility and clearly document any necessary contract adjustment rather than silently changing the API.

## Completion workflow

1. Inspect the repository and current Symfony/PHP versions before editing.
2. Implement the backend and keep it in its own project/repository.
3. Run formatter, static analysis if configured, and the targeted/full test suite; fix failures.
4. Report the implemented endpoints, schema/startup migration behavior, test results, environment variables, and exact Railway deployment steps.
