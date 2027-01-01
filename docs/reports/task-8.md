# Task 8: Voids

## 1. Status

Complete. Task 8 is checked off in `TASKS.md`. Task 9 was not started.

## 2. What was built

- Added cashier void requests with a required reason and a record of who requested and reviewed them.
- Added admin-only approval and rejection. Approved orders become `Voided`; rejected orders keep their existing status.
- Cashiers can request voids for their own pending, preparing, ready or completed orders.
- A pending void request temporarily hides the order from the barista queue and prevents barista status changes. Void requests and barista transitions use conditional atomic updates so a race returns a conflict rather than overwriting an update.
- Added recent-order and void-request screens for cashiers and an approval/rejection screen for admins.
- Added tests for completed-order voids, permissions, rejection, reason validation and races with barista updates.

## 3. Files changed

| Full path | Purpose |
|---|---|
| C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md | Checks off Task 8 after verification. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\models\Order.js | Adds void request/review fields and the `Voided` status. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\voidController.js | Implements cashier requests, admin review and sanitized order listings. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\queueController.js | Prevents barista updates while a void request is pending and hides those orders from the queue. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\routes\orders.js | Adds cashier and admin void endpoints with role restrictions. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\test\voids.test.js | Tests void request and review behavior. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\VoidRequests.jsx | Adds cashier request and admin review screens. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\CashierPage.jsx | Shows cashiers their recent orders and void request controls. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.jsx | Adds the admin void review screen. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.css | Styles cashier and admin void controls. |
| C:\Users\Acer\Documents\Projects\BrewCode\docs\reports\task-8.md | Records implementation and verification results. |

## 4. Setup steps

From Windows Command Prompt:

1. Start MongoDB and ensure the root `.env` file is configured.
2. In one Command Prompt, start the server:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\server
   npm install
   npm run dev
   ```
3. In another Command Prompt, start the client:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\client
   npm install
   npm run dev
   ```
4. Sign in as a cashier to request a void, or as an admin to approve or reject pending requests.

## 5. How to test

- Run `npm test` from the `server` folder. Tests use in-memory MongoDB.
- Run `npm run build` from the `client` folder.
- Request a void for a completed order and approve it as an admin.
- Reject another request and verify its order stays in its prior status.
- Submit a cashier void request and barista transition at the same time; one should succeed and the stale action should conflict.

## 6. Test results

- Server: 7 test files passed; 35 tests passed.
- Focused void and queue tests: 6 tests passed.
- Client production build: passed.
- `git diff --check`: passed.

## 7. Problems or next steps

- No blocking issues found. Task 9 remains unchecked and untouched.
