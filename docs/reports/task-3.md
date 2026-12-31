# Task 3: Categories and Products (Admin)

## 1. Status

Complete. Task 3 is checked off in `TASKS.md`. Task 4 was not started.

Recovery inspection before completing the task:

- **Finished:** catalog models, admin-protected APIs, and product create/archive/availability controls were present.
- **Partial:** the admin screens did not let staff edit categories or products; tests did not yet cover edits or denied mutation requests.
- **Missing:** the Task 3 completion report and Task 3 checkbox.
- **Corrupted:** no empty or cut-off files were found in the changed or untracked project files inspected.

## 2. What was built

- Added category and product editing to the admin screens.
- Preserved a product's availability when its other fields are edited.
- Returned clear validation errors for malformed catalog IDs and product options.
- Added tests for category and product edits, validation, archiving, availability and non-admin access.

## 3. Files changed

| Full path | Purpose |
|---|---|
| C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md | Checked off Task 3 after its completion criteria were met. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.jsx | Added admin category and product editing flows. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\app.js | Registers category and product API routes. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\categoryController.js | Validates and handles category create, edit, list and delete requests. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\productController.js | Validates and handles product create, edit, availability and archive requests. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\models\Category.js | Defines the category model. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\models\Product.js | Defines product fields, options, prices and timestamps. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\routes\categories.js | Restricts category APIs to admins. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\routes\products.js | Restricts product APIs to admins. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\utils\money.js | Converts peso inputs to integer centavos and formats API prices. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\test\catalog.test.js | Covers catalog validation, edits, archive/availability behavior and role restrictions. |
| C:\Users\Acer\Documents\Projects\BrewCode\docs\reports\task-3.md | Records Task 3 status, setup and verification results. |

## 4. Setup steps

From Windows Command Prompt:

1. Install server dependencies and run the server tests:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\server
   npm install
   npm test
   ```
2. In a separate Command Prompt, install client dependencies and build the client:
   ```bat
   cd /d C:\Users\Acer\Documents\Projects\BrewCode\client
   npm install
   npm run build
   ```

## 5. How to test

- Run `npm test` from the `server` folder. The catalog tests use an in-memory MongoDB instance.
- Run `npm run build` from the `client` folder to verify the admin UI compiles.
- Automated tests check that non-admins receive HTTP 403 for category and product reads and mutations.

## 6. Test results

- Server: 2 test files passed; 12 tests passed.
- Client production build: passed.
- `git diff --check`: passed.

## 7. Problems or next steps

- Mongoose emitted deprecation warnings for the existing `new` option used by update queries; the tests still passed.
- Admin flows were verified by automated API tests and a client production build, not a manual browser session.
