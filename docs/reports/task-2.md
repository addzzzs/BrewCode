# Task 2: Authentication and Roles

## 1. Status

Complete. Task 2 is checked off in `TASKS.md`. Task 3 was not started.

## 2. What was built

- Added a Mongoose user model with name, username, password hash, role and active status.
- Added bcrypt password hashing and bcrypt password verification.
- Added login and current-user API routes.
- Added JWT authentication and server-side role authorization.
- Added admin-only routes to list users, create staff and activate or deactivate users.
- Added a first-admin seed script that reads credentials from the environment.
- Added login, protected role routes and admin staff management in the React app.
- Added login tests covering successful login, wrong passwords, inactive users and wrong roles.
- Password hashes are never included in API responses.

## 3. Files changed

| Full path | Purpose |
|---|---|
| C:\Users\Acer\Documents\Projects\BrewCode\.env.example | Added environment placeholders for JWT and admin seed credentials. |
| C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md | Checked off Task 2. |
| C:\Users\Acer\Documents\Projects\BrewCode\client/package.json | Added React Router dependency and lockfile updates. |
| C:\Users\Acer\Documents\Projects\BrewCode\client/src/App.jsx | Added login, protected role routes and admin staff management. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/package.json | Added authentication dependencies, seed script and test script. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/src/app.js | Registered authentication and user routes. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/src/models/User.js | Added the staff user Mongoose model. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/src/middleware/auth.js | Added JWT verification and role authorization middleware. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/src/controllers/authController.js | Added login and current-user logic. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/src/controllers/userController.js | Added staff listing, creation and activation/deactivation logic. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/src/routes/auth.js | Added login and current-user endpoints. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/src/routes/users.js | Added admin-only staff endpoints. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/src/scripts/seedAdmin.js | Added the first-admin seed script. |
| C:\Users\Acer\Documents\Projects\BrewCode\server/test/auth.test.js | Added authentication and role tests. |

## 4. Setup steps (Windows Command Prompt)

1. Open Command Prompt at `C:\Users\Acer\Documents\Projects\BrewCode`.
2. Copy the environment template:
   ```bat
   copy .env.example .env
   ```
3. Edit `.env` and replace every placeholder with real local values.
4. Install server dependencies:
   ```bat
   cd server
   npm install
   ```
5. Seed the first admin:
   ```bat
   npm run seed:admin
   ```
6. Start the API:
   ```bat
   npm run dev
   ```
7. Open a second Command Prompt, return to the project root and install/start the client:
   ```bat
   cd C:\Users\Acer\Documents\Projects\BrewCode\client
   npm install
   npm run dev
   ```

## 5. How to test

1. Run `npm test` from `C:\Users\Acer\Documents\Projects\BrewCode\server`. It should pass four authentication and role tests.
2. Open `http://localhost:5173/login` and sign in as the seeded admin. It should redirect to `/admin`.
3. Create a cashier in the admin staff screen. It should appear in the staff list.
4. Log out and sign in as the cashier. It should redirect to `/cashier`; `/admin` and admin APIs should be denied.
5. Create a barista as admin, then sign in as the barista. It should redirect to `/barista`; it should not reach `/admin` or `/cashier`.
6. As admin, deactivate a staff account, then try to log in with that account. The login should be rejected.
7. Call `GET /api/users` with a cashier or barista token. The server should return HTTP 403 even if the React route hides the page.
8. Log in with an incorrect password. The API should return HTTP 401 and the login page should show an error.

## 6. Test results

- Authentication test suite: 1 test file passed.
- Authentication tests: 4 passed, 0 failed.
- Covered behavior: successful login, wrong password, inactive/deactivated user and wrong role.
- Client production build: passed.
- Server and client dependency audits: passed with zero reported vulnerabilities.

## 7. Problems or next steps

- The seed script and live login need MongoDB plus a real `.env`.
- The seed was not run during test execution because the automated tests use an isolated in-memory MongoDB database.
- Browser-based role testing was not performed with a shared browser session.
- Task 3 can add category and product administration with the existing admin authorization pattern.
