# Task 7: Barista queue

## 1. Status

Complete. Task 7 is checked off in `TASKS.md`. Task 8 was not started.

## 2. What was built

- Added a barista-only active-order queue, oldest first.
- Queue responses include order items, size, temperature, add-ons and notes, but omit payment and discount fields.
- Added the server-enforced status flow `Pending → Preparing → Ready → Completed`.
- Status updates require the expected current status and use an atomic conditional update. A concurrent stale click receives a conflict instead of applying twice or skipping a step.
- Replaced the barista placeholder page with a live queue that polls again five seconds after each request finishes, preventing overlapping polls. Polling and its pending request stop when leaving the page.
- Added a visible warning when the queue connection is lost; polling retries automatically.
- Added tests for role restrictions, sanitized oldest-first results, complete transitions and simultaneous updates.

## 3. Files changed

| Full path | Purpose |
|---|---|
| C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md | Checks off Task 7 after verification. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\models\Order.js | Allows the barista workflow statuses. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\queueController.js | Lists sanitized active orders and atomically advances status. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\routes\orders.js | Restricts queue read/update endpoints to baristas. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\test\queue.test.js | Tests queue permissions, privacy, ordering and concurrent transitions. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.jsx | Routes baristas to the queue screen. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\BaristaQueue.jsx | Displays and polls the active queue and sends status updates. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.css | Styles the barista queue and connection warning. |
| C:\Users\Acer\Documents\Projects\BrewCode\docs\reports\task-7.md | Records implementation and verification results. |

## 4. Setup steps

From Windows Command Prompt:

1. Start MongoDB and ensure the root `.env` file is configured.
2. Start the server:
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
4. Sign in with an active barista account and open the dashboard.

## 5. How to test

- Run `npm test` from the `server` folder. Tests use in-memory MongoDB.
- Run `npm run build` from the `client` folder.
- Verify that pending, preparing and ready orders appear oldest first, advance in order, and disappear when completed.
- Simultaneously submit the same transition twice; one update should succeed and the stale update should receive a conflict.

## 6. Test results

- Server: 6 test files passed; 31 tests passed.
- Focused queue tests: 2 tests passed.
- Client production build: passed.
- `git diff --check`: passed.

## 7. Problems or next steps

- No blocking issues found. Task 8 remains unchecked and untouched.
