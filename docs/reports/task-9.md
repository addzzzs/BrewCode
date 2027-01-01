# Task 9: Sales reports and best sellers

## 1. Status
Complete.

## 2. What was built
- Added an admin-only sales report for a Manila day, Monday-to-Sunday week, month, year, or specific date.
- Reports use MongoDB aggregation, exclude voided orders, and show total sales, order count, and top products.
- Product sales subtract line discounts and remain in integer centavos on the server.
- Added the last-30-days best sellers to the public menu without exposing sales figures.

## 3. Files changed

| Full path | Purpose |
|---|---|
| `C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md` | Mark Task 9 complete. |
| `C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.css` | Style the sales report and menu section. |
| `C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.jsx` | Render best sellers and the admin report screen. |
| `C:\Users\Acer\Documents\Projects\BrewCode\client\src\SalesReports.jsx` | Add date and period filters, report summary, and product ranking. |
| `C:\Users\Acer\Documents\Projects\BrewCode\server\src\app.js` | Register report routes. |
| `C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\menuController.js` | Aggregate and safely expose public best sellers. |
| `C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\reportController.js` | Generate authorized sales reports. |
| `C:\Users\Acer\Documents\Projects\BrewCode\server\src\routes\reports.js` | Restrict sales reports to admins. |
| `C:\Users\Acer\Documents\Projects\BrewCode\server\src\utils\manilaDates.js` | Validate dates and calculate Manila period boundaries. |
| `C:\Users\Acer\Documents\Projects\BrewCode\server\src\utils\sales.js` | Share product sales aggregation stages. |
| `C:\Users\Acer\Documents\Projects\BrewCode\server\test\menu.test.js` | Verify safe public best sellers and void/archived exclusion. |
| `C:\Users\Acer\Documents\Projects\BrewCode\server\test\reports.test.js` | Test authorization, aggregation, discounts, validation, and Manila boundaries. |
| `C:\Users\Acer\Documents\Projects\BrewCode\docs\reports\task-9.md` | Document Task 9 implementation and verification. |

## 4. Setup steps
Run these commands in Windows Command Prompt from the project root:

```cmd
cd /d C:\Users\Acer\Documents\Projects\BrewCode\server
npm install
npm test
cd /d C:\Users\Acer\Documents\Projects\BrewCode\client
npm install
npm run build
```

## 5. How to test
- Run `npm test` in `server` to test report aggregation, authorization, void exclusion, and Manila date boundaries.
- Run `npm run build` in `client` to verify the report and best-seller UI compiles.

## 6. Test results
- Server: 8 test files passed; 38 tests passed.
- Client: production build passed.
- `git diff --check` passed.

## 7. Problems or next steps
None for Task 9.
