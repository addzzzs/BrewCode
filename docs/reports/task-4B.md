# Task 4B: Menu Customization (Admin)

## 1. Status

Complete. Task 4B is checked off in `TASKS.md`. Task 5 was not started.

## 2. What was built

- Added a single-document settings model with default menu colors and background image.
- Added a public settings read API and admin-only save/reset APIs.
- Added an admin screen with four color pickers, three preset themes, a live preview, Save and Reset to default.
- Added a contrast warning when text/background contrast is below 4.5:1.
- Added server-side six-digit hex validation and image signature/size checks for JPG, PNG and WebP up to 2 MB.
- Renamed uploaded images with generated UUID filenames, served them from `server/uploads/`, and removed prior images after replacement or reset.
- Applied saved colors to the public menu and added a dark overlay over menu and preview background images for readability.
- Added `server/uploads/` to `.gitignore` and installed Multer for bounded in-memory upload parsing.

## 3. Files changed

| Full path | Purpose |
|---|---|
| C:\Users\Acer\Documents\Projects\BrewCode\.gitignore | Ignores uploaded background images. |
| C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md | Checked off Task 4B after verification. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.jsx | Applies public settings and adds the admin settings editor and live preview. |
| C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.css | Styles the settings editor, mobile layout and readable image overlays. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\package.json | Adds Multer as a server dependency. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\package-lock.json | Locks the server dependency installation. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\app.js | Serves uploaded images and registers settings routes. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\models\Settings.js | Defines the singleton settings document and defaults. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\controllers\settingsController.js | Validates and stores settings, checks image signatures/size, renames uploads, and deletes replaced/reset images. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\src\routes\settings.js | Exposes public reads and restricts setting changes to admins. |
| C:\Users\Acer\Documents\Projects\BrewCode\server\test\settings.test.js | Tests permissions, color/image validation, supported formats, replacement cleanup, reset and size limits. |
| C:\Users\Acer\Documents\Projects\BrewCode\docs\reports\task-4B.md | Records Task 4B implementation and verification. |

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
- Sign in as an admin and open the admin dashboard to preview and save menu themes or reset them.
- Read `GET /api/settings` without a token; attempts to update or reset settings without an admin token must be denied.

## 6. Test results

- Server: 4 test files passed; 18 tests passed.
- Client production build: passed.
- `git diff --check`: passed.
- No deprecated Mongoose `new: true` options remain under `server/src`.

## 7. Problems or next steps

- No blocking issues found. Task 5 remains unchecked and untouched.
