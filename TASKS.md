# Brew Code: Build Tasks

## Rules for every task
- Read `README.md` and this file first.
- Do only the task asked. Do not start the next one.
- Stack: React (Vite), Node.js, Express, MongoDB (Mongoose), JWT. JavaScript only.
- Folders: `client/` and `server/` (`models/`, `controllers/`, `routes/`, `middleware/`).
- Store money as integer centavos. Compute all totals on the server.
- Group report dates in `Asia/Manila`.
- Validate input and return clear error messages.
- When finished, list the files changed and how to test, then check off the task.

## [x] Task 1: Project setup
- Create the Vite React app in `client/` and the Express server in `server/`.
- Connect MongoDB using `.env`; add `.env.example` and `.gitignore`.
- Add `GET /api/health` and a dev proxy from client to server.

**Done when:** both apps run and the health route responds.

## [x] Task 2: Authentication and roles
- User model: name, username, passwordHash (bcrypt), role (`admin`, `cashier`, `barista`), isActive.
- Login route, JWT middleware and role middleware.
- Seed script for the first admin, reading the password from `.env`.
- Login page and protected routes.
- Admin screen to add and deactivate staff. Deactivated users lose access.

**Done when:** each role reaches only its own pages and APIs.

## [x] Task 3: Categories and products (admin)
- Category model: name.
- Product model: name, category, sizes with prices, addOns with prices, temperature options, isAvailable, isArchived, timestamps.
- Admin API and screens to add, edit, archive and set availability. No hard delete of products.

**Done when:** the admin can manage products and others get 403 on those APIs.

## [x] Task 4: Customer menu
- Public page with no login: products by category.
- Show unavailable items as unavailable; hide archived ones.
- New products section (added within 30 days).

**Done when:** admin changes appear on the menu after a refresh.

## [x] Task 4B: Menu customization (admin)
- Settings model (one document): primaryColor, accentColor, textColor, backgroundColor, backgroundImage.
- Admin-only API to update settings; public API to read them.
- Admin screen with color pickers, background image upload, preset themes, live preview, Save and Reset to default.
- Apply colors to the menu with CSS variables.
- Accept only JPG, PNG or WebP up to 2 MB, and valid hex colors.
- Warn when text and background contrast is too low.
- Add a readable overlay on top of background images.
- Store images in `server/uploads/` (add to `.gitignore`). Use cloud storage if hosted online.

**Done when:** saved changes appear on the public menu after a refresh, and non-admins cannot change them.

## [x] Task 5: Cashier ordering
- Order model: orderNumber, items (productId, name, size, temperature, addOns, unitPrice, quantity, notes), discount, total, paymentMethod, status, voidReason, cashier, timestamps.
- Snapshot names and prices into each order item.
- Atomic counter for order numbers.
- Cashier screen: select items, see total, enter cash, see change. Methods: cash, GCash, Maya.
- An order is created only once payment is recorded, with status `Pending`.
- Printable receipt.

**Done when:** an order saves with correct totals and unavailable items are rejected.

## [x] Task 6: Senior and PWD discount
- Apply per item, only to what the senior or PWD consumes.
- Add a `VAT_REGISTERED` setting. If true: price / 1.12, then less 20%. If false: less 20%.
- Record discount type, name and ID number on the order. Restrict access to these.

**Done when:** tests cover both settings and a mixed order.

## [x] Task 7: Barista queue
- List active orders, oldest first, polling every 5 seconds.
- Status flow: `Pending → Preparing → Ready → Completed`. No skipping.

**Done when:** a new cashier order appears without a page refresh.

## [x] Task 8: Voids
- Cashier requests a void with a reason.
- Admin approves or rejects. Approved orders become `Voided`.
- Add the fields needed to track the request.

**Done when:** only an admin can approve, and voided orders leave the queue.

## [x] Task 9: Sales reports and best sellers
- Admin report by day, week, month, year or specific date: total sales, order count, top products.
- Use MongoDB aggregation; exclude voided orders.
- Add best sellers (last 30 days) to the customer menu, without showing sales figures.

**Done when:** tests confirm totals, including orders near midnight Manila time.

## [ ] Task 10: Testing and cleanup
- Test auth, order totals, voids and reports.
- Add loading, empty and error states.
- Update `README.md` with setup steps.

**Done when:** tests pass and a fresh clone runs by following the README.