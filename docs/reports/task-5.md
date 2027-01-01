# Task 5: Cashier ordering

## 1. Status

Complete. Task 5 is checked off in `TASKS.md`. Task 6 was not started.

## 2. What was built

- Added an order model with order items, payment details, cashier, status and timestamps.
- Added a MongoDB-backed atomic order number counter.
- Added cashier-only order creation. The server checks product availability and options, snapshots names and prices, and calculates totals and change in integer centavos.
- Added idempotency keys so repeat or concurrent submissions do not create duplicate orders.
- Added a cashier screen to select products, sizes, temperatures and add-ons; review estimated totals; record cash, GCash or Maya; and see change.
- Added a printable order slip with the required notice: “Order slip, not an official invoice”.
- Added tests for pricing, snapshots, unavailable products, cash shortfalls, duplicate submissions, order number uniqueness and payment methods.

## 3. Files changed

| Full path | Purpose |
|---|---|
| C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md | Checks off Task 5 after tests and build passed. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\app.js | Registers the order API. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\orderController.js | Validates orders, prices items from catalog data, rejects unavailable items and short cash, assigns order numbers, and prevents duplicate submissions. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\models\Order.js | Stores order details and price snapshots in centavos. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\models\OrderCounter.js | Stores the atomic sequence used for order numbers. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\routes\orders.js | Restricts order creation to authenticated cashiers. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\test\orders.test.js | Covers Task 5 order API behavior and edge cases. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.jsx | Routes the cashier dashboard to the ordering screen. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\CashierPage.jsx | Provides item selection, payment entry and printable order slips. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.css | Styles the cashier screen, order slip and print layout. |
| C:\Users\Acer\Documents\Projects\BrewCode\docs\reports\task-5.md | Records implementation and verification results. |

## 4. Setup steps

From Windows Command Prompt:

1. Start MongoDB and configure the root `.env` file using `.env.example` as a guide. Keep real credentials private.
2. Install and start the server:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\server
   npm install
   npm run seed:admin
   npm run dev
   ```
3. In another Command Prompt, install and start the client:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\client
   npm install
   npm run dev
   ```
4. Sign in as an admin, create a cashier account, then sign in as that cashier to use the order screen.

## 5. How to test

- Run `npm test` from the `server` folder. Tests use an in-memory MongoDB.
- Run `npm run build` from the `client` folder.
- In the app, add items, select cash/GCash/Maya, record payment, and print the resulting order slip.
- Verify the slip says “Order slip, not an official invoice”.

## 6. Test results

- Server: 5 test files passed; 23 tests passed.
- Client production build: passed.
- `git diff --check`: passed.

## 7. Problems or next steps

- No blocking Task 5 issues found. Task 6 remains unchecked and untouched.
