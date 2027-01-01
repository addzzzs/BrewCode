# Task 6: Senior and PWD discount

## 1. Status

Complete. Task 6 is checked off in `TASKS.md`. Task 7 was not started.

## 2. What was built

- Added a `VAT_REGISTERED` environment setting. It accepts `true` or `false`; when omitted it defaults to `false`.
- Added senior and PWD discounts per order line, with an eligible quantity from zero up to that line's quantity. Only eligible units receive the discount.
- The server calculates discounts in integer centavos. With VAT registration, it rounds `price / 1.12` to the nearest centavo, then applies and rounds the 20% discount. Without VAT registration, it rounds the 20% reduction directly.
- Rounding is nearest centavo; half-centavo ties round up at each calculation step. This rule and the per-item discount breakdown appear on the order slip.
- Discount type, recipient name and ID number are required for discounted units. Names and ID numbers are stored but excluded from default database reads and removed from order API responses. They are not sent to public or barista APIs or written to application logs.
- Added cashier-only access to the VAT setting so the cashier screen can show an accurate estimated total and change.
- Added tests for both VAT settings, mixed eligible/non-eligible items, partially eligible quantities, rounding and privacy.

## 3. Files changed

| Full path | Purpose |
|---|---|
| C:\Users\Acer\Documents\Projects\BrewCode\.env.example | Adds the `VAT_REGISTERED` setting with a false default. |
| C:\Users\Acer\Documents\Projects\BrewCode\README.md | Documents per-item discounts and the rounding rule. |
| C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md | Checks off Task 6 after verification. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\config\tax.js | Validates and reads the VAT setting. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\server.js | Validates the VAT setting at startup. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\models\Order.js | Stores VAT status, discount totals and per-item eligible quantities; protects discount identity fields from default reads. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\orderController.js | Computes discounts and final totals in integer centavos, validates required identity fields and omits them from responses. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\routes\orders.js | Adds a cashier-only VAT configuration endpoint. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\test\orders.test.js | Tests VAT modes, mixed orders, partial quantities, rounding, permissions and privacy. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\CashierPage.jsx | Adds discount inputs, per-line eligible quantities, estimates and slip breakdown. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.css | Styles discount controls and slip rounding details. |
| C:\Users\Acer\Documents\Projects\BrewCode\docs\reports\task-6.md | Records implementation and verification results. |

## 4. Setup steps

From Windows Command Prompt:

1. Start MongoDB and configure `.env` from `.env.example` if needed. Set `VAT_REGISTERED=true` or `VAT_REGISTERED=false`; keep credentials private.
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode
   if not exist .env copy .env.example .env
   ```
2. Install dependencies and run the server tests:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\server
   npm install
   npm test
   ```
3. Start the server and client in separate Command Prompt windows:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\server
   npm run dev
   ```
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\client
   npm install
   npm run dev
   ```

## 5. How to test

- Run `npm test` from the `server` folder. Tests use in-memory MongoDB and cover both VAT settings, mixed orders, a single eligible unit within a multi-unit line, half-up rounding, required identity fields and access restrictions.
- Run `npm run build` from the `client` folder.
- In the cashier screen, enable a senior or PWD discount, enter the recipient details, and set eligible quantities per line. The resulting slip shows subtotal, line discounts, total and rounding rule without printing the recipient's name or ID.

## 6. Test results

- Server: 5 test files passed; 29 tests passed.
- Client production build: passed.
- `git diff --check`: passed.

## 7. Problems or next steps

- No blocking issues found. Task 7 remains unchecked and untouched.
