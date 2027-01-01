# Task 10: Testing and cleanup

## 1. Status
Complete.

## 2. What was built
- Documented Windows setup, every `.env` variable using placeholders, and MongoDB plus upload backup and restore.
- Added loading and empty states for staff and catalog lists.
- Added visible login submission feedback and disabled duplicate login submission while waiting.
- Confirmed the existing server tests cover authentication, order totals, voids, and sales reports.

## 3. Files changed

| Full path | Purpose |
|---|---|
| `C:\Users\Acer\Documents\Projects\BrewCode\README.md` | Add Windows setup, environment variable reference, and backup/restore instructions. |
| `C:\Users\Acer\Documents\Projects\BrewCode\TASKS.md` | Mark Task 10 complete. |
| `C:\Users\Acer\Documents\Projects\BrewCode\client\src\App.jsx` | Add loading and empty states to admin lists and login loading feedback. |
| `C:\Users\Acer\Documents\Projects\BrewCode\docs\reports\task-10.md` | Document Task 10 implementation and verification. |

## 4. Setup steps
Run in Windows Command Prompt:

```cmd
cd /d C:\Users\Acer\Documents\Projects\BrewCode\server
npm install
npm test
cd /d C:\Users\Acer\Documents\Projects\BrewCode\client
npm install
npm run build
```

For complete application setup and database recovery instructions, see [README.md](../../README.md).

## 5. How to test
- Run `npm test` in `server` to exercise authentication, order totals, voids, and reports.
- Run `npm run build` in `client` to verify the UI builds.

## 6. Test results
- Server: 8 test files passed; 38 tests passed.
- Client: production build passed.
- `git diff --check` passed.

## 7. Problems or next steps
None for Task 10.
