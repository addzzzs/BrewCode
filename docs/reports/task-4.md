# Task 4: Customer Menu

## 1. Status

Complete. Task 4 is checked off in `TASKS.md`. Task 4B was not started.

## 2. What was built

- Added the public, unauthenticated `GET /api/menu` endpoint.
- Limited menu responses to public product, category, price, availability and creation-date fields.
- Grouped active products by category, excluded archived products and included products added in the last 30 days in a new-products section.
- Replaced the customer home-page placeholder with a view-only menu. Unavailable products are clearly labeled.
- Added responsive layouts, loading/empty/error states, and CSS color variables for future theme customization.
- Replaced all deprecated Mongoose `new: true` update options with `returnDocument: "after"`.

## 3. Files changed

| Full path | Purpose |
|---|---|
| C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md | Checked off Task 4 after verification. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.jsx | Added the public customer menu and its loading, empty and error states. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.css | Added responsive menu styles and theme-ready CSS variables. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\app.js | Registered the public menu route. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\menuController.js | Queries non-archived products and returns only safe public fields grouped by category. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\routes\menu.js | Exposes the unauthenticated menu endpoint. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\categoryController.js | Uses the non-deprecated Mongoose return-document option. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\productController.js | Uses the non-deprecated Mongoose return-document option. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\userController.js | Uses the non-deprecated Mongoose return-document option. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\test\menu.test.js | Tests public access, safe fields, archived/unavailable products, new products and empty results. |
| C:\Users\Acer\Documents\Projects\BrewCode\docs\reports\task-4.md | Records Task 4 implementation and verification. |

## 4. Setup steps

From Windows Command Prompt:

1. Install server dependencies and run server tests:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\server
   npm install
   npm test
   ```
2. In a separate Command Prompt, install client dependencies and build:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\client
   npm install
   npm run build
   ```

## 5. How to test

- Run `npm test` from the `server` folder. Tests use an in-memory MongoDB instance.
- Run `npm run build` from the `client` folder.
- Open the client at `/` to view the public menu. Use its Refresh menu button to fetch current catalog data.

## 6. Test results

- Server: 3 test files passed; 14 tests passed.
- Client production build: passed.
- `git diff --check`: passed.
- Search found no remaining `new: true` options under `server/src`.

## 7. Problems or next steps

- No blocking issues found. Public menu testing was automated; no manual browser session was used.
