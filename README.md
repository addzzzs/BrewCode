# Brew Code: Coffee Shop POS

A web-based point-of-sale system that replaces notebook-and-pen ordering in a coffee shop. Customers order at the counter, the cashier encodes the order, and the barista tracks it on screen.

## Windows setup

### Requirements

- Windows 10 or later
- Node.js LTS and npm
- MongoDB Community Server running locally, or access to a MongoDB server
- MongoDB Database Tools (`mongodump` and `mongorestore`) for backup and restore
- Git, if cloning the repository

### First-time setup

Open Windows Command Prompt and run:

```cmd
git clone https://github.com/addzzzs/BrewCode.git
cd BrewCode
copy .env.example .env
notepad .env
```

Replace every placeholder below with your own values. Do not commit or share `.env`.

| Variable | Value |
|---|---|
| `PORT` | API port number, such as `<api-port>`. |
| `VAT_REGISTERED` | `true` or `false`; controls senior and PWD discount calculations. |
| `MONGODB_URI` | `<your-mongodb-connection-string>`. |
| `JWT_SECRET` | `<a-long-random-secret>` used to sign login tokens. |
| `ADMIN_NAME` | `<initial-admin-display-name>`. |
| `ADMIN_USERNAME` | `<initial-admin-login-name>`. |
| `ADMIN_PASSWORD` | `<initial-admin-password>`. |

Install the server dependencies and create the first admin account. MongoDB must be running and `.env` must be configured:

```cmd
cd /d C:\path\to\BrewCode\server
npm install
npm run seed:admin
npm run dev
```

Keep that Command Prompt open. In a second Command Prompt, start the client:

```cmd
cd /d C:\path\to\BrewCode\client
npm install
npm run dev
```

Open the local address printed by Vite (normally `http://localhost:5173`). The client forwards API requests to the server on the configured development port. To stop either app, press `Ctrl+C` in its Command Prompt.

### Tests and production build

```cmd
cd /d C:\path\to\BrewCode\server
npm test
cd /d C:\path\to\BrewCode\client
npm run build
```

### Back up and restore

Install MongoDB Database Tools and make sure `mongodump`, `mongorestore`, and `robocopy` are available in Command Prompt. The examples use the default database name `brewcode`; change it if the database name in your `MONGODB_URI` is different. Replace the URI placeholder with the value from your private `.env` file; do not paste a real connection string into documentation or source control.

To back up the database and menu image uploads:

```cmd
mkdir C:\backups\brewcode
mongodump --uri="<your-mongodb-connection-string>" --db=brewcode --out="C:\backups\brewcode\db"
robocopy C:\path\to\BrewCode\server\uploads C:\backups\brewcode\uploads /E
```

If no menu images have been uploaded and the `server\uploads` directory does not exist, the `robocopy` step can be skipped. Store backups securely because order data contains sensitive business and customer information.

To restore, stop the API server first. The `--drop` option replaces collections in the target database with the backed-up collections; confirm the URI points to the intended database before running it:

```cmd
mongorestore --uri="<your-mongodb-connection-string>" --drop "C:\backups\brewcode\db\brewcode"
robocopy C:\backups\brewcode\uploads C:\path\to\BrewCode\server\uploads /E
```

Restart the API server after the restore. Keep database backups and uploaded images together so saved menu image references continue to work.

## Scope (Version 1)

- In-shop, counter ordering only
- The customer menu is view-only
- Payments are collected at the counter and recorded manually

## User Roles

| Role | Access |
|---|---|
| Admin | Products, categories, staff accounts, sales reports, void approval |
| Cashier | Take orders, apply discounts, record payments, request voids |
| Barista | View the order queue and update order status |
| Customer | View the menu (no login) |

## Features

### Admin
- Add, edit and archive products
- Mark products as available or unavailable
- Manage categories and staff accounts
- View sales by day, week, month, year or a specific date
- Approve voided orders
- Customize the menu's color theme and background

### Cashier
- Create orders with size, hot or iced, add-ons and notes
- Automatic total and change computation
- Senior citizen and PWD discounts
- Per-item senior/PWD discounts use the `VAT_REGISTERED` environment setting. Discount calculations round to the nearest centavo, with half-centavo ties rounded up at each calculation step.
- Payment method: cash, GCash or Maya
- Generate receipts with an order number

### Barista
- Live order queue
- Status flow: `Pending → Preparing → Ready → Completed`

### Customer Menu
- Browse products by category
- Best sellers (computed from sales)
- New products (based on date added)
- Unavailable items are clearly marked

## Business Rules

- An order enters the queue only after it is marked as paid.
- Archived products stay in past sales records.
- Each order item saves the product name and price at the time of sale.
- Voids need a reason and admin approval, and are excluded from sales totals.
- Reports use Philippine time (Asia/Manila).

## Proposed Tech Stack

- **Frontend:** React
- **Backend:** Node.js, Express
- **Database:** MongoDB (Mongoose)
- **Authentication:** JWT with role-based access

## Data Models

| Model | Main fields |
|---|---|
| User | name, username, passwordHash, role, isActive |
| Category | name |
| Product | name, category, sizes and prices, addOns, temperature options, isAvailable, isArchived, createdAt |
| Settings | primaryColor, accentColor, textColor, backgroundColor, backgroundImage |
| Order | orderNumber, items, discount, total, paymentMethod, status, voidReason, cashier, createdAt |

## Development Plan

1. Authentication and roles
2. Product and category management
3. Cashier ordering and payment
4. Barista order queue
5. Customer menu and theme customization
6. Sales reports

## Future Features

- QR code self-ordering (paid at the counter before preparation)
- Online ordering for pickup or delivery
- Online payment integration
- Inventory tracking and low-stock alerts
- Sales export to CSV or PDF
- Offline mode
- Loyalty points