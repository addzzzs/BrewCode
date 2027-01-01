# Brew Code: Coffee Shop POS

A web-based point-of-sale system that replaces notebook-and-pen ordering in a coffee shop. Customers order at the counter, the cashier encodes the order, and the barista tracks it on screen.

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