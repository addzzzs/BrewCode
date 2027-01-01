import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import Order from "../src/models/Order.js";
import User from "../src/models/User.js";

let mongo;
let adminToken;
let cashierToken;

beforeAll(async () => {
  process.env.JWT_SECRET = "task-9-test-jwt-secret";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Order.init();
});

beforeEach(async () => {
  await Promise.all([Order.deleteMany({}), User.deleteMany({})]);
  const admin = await createUser("admin");
  const cashier = await createUser("cashier");
  adminToken = tokenFor(admin);
  cashierToken = tokenFor(cashier);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function createUser(role) {
  return User.create({
    name: role,
    username: `${role}-reports`,
    passwordHash: "test-password-hash",
    role,
  });
}

function tokenFor(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
}

async function createSale({
  orderNumber,
  status = "Completed",
  createdAt,
  total,
  items,
}) {
  return Order.create({
    orderNumber,
    idempotencyKey: `report-order-${orderNumber}`,
    items: items.map((item) => ({
      productId: item.productId || new mongoose.Types.ObjectId(),
      name: item.name,
      size: "Regular",
      temperature: "hot",
      addOns: [],
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      eligibleQuantity: 0,
      discountedUnitPrice: item.unitPrice,
      discount: item.discount || 0,
      notes: "",
    })),
    discount: 0,
    subtotal: total,
    total,
    vatRegistered: false,
    paymentMethod: "cash",
    cashReceived: total,
    changeGiven: 0,
    status,
    cashier: new mongoose.Types.ObjectId(),
    createdAt,
  });
}

describe("admin sales reports", () => {
  it("groups a Manila calendar date, excludes voided orders and reports top products", async () => {
    const latteId = new mongoose.Types.ObjectId();
    await createSale({
      orderNumber: 1,
      createdAt: new Date("2026-05-01T15:59:59.999Z"),
      total: 22000,
      items: [{
        productId: latteId,
        name: "Latte",
        unitPrice: 12000,
        quantity: 2,
        discount: 2000,
      }],
    });
    await createSale({
      orderNumber: 2,
      createdAt: new Date("2026-05-01T16:00:00.000Z"),
      total: 500,
      items: [{ name: "Tea", unitPrice: 500, quantity: 1 }],
    });
    await createSale({
      orderNumber: 3,
      status: "Voided",
      createdAt: new Date("2026-05-01T10:00:00.000Z"),
      total: 99000,
      items: [{ name: "Voided drink", unitPrice: 1000, quantity: 99 }],
    });

    const response = await request(app)
      .get("/api/reports/sales?period=date&date=2026-05-01")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.totalSales).toBe(22000);
    expect(response.body.orderCount).toBe(1);
    expect(response.body.range.start).toBe("2026-04-30T16:00:00.000Z");
    expect(response.body.range.end).toBe("2026-05-01T16:00:00.000Z");
    expect(response.body.topProducts).toEqual([{
      productId: latteId.toString(),
      name: "Latte",
      quantity: 2,
      sales: 22000,
    }]);
  });

  it("uses Manila Monday, month and year boundaries and validates period inputs", async () => {
    const week = await request(app)
      .get("/api/reports/sales?period=week&date=2026-05-03")
      .set("Authorization", `Bearer ${adminToken}`);
    const month = await request(app)
      .get("/api/reports/sales?period=month&date=2026-05-15")
      .set("Authorization", `Bearer ${adminToken}`);
    const year = await request(app)
      .get("/api/reports/sales?period=year&date=2026-05-15")
      .set("Authorization", `Bearer ${adminToken}`);
    const invalid = await request(app)
      .get("/api/reports/sales?period=fortnight&date=2026-02-30")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(week.body.range.start).toBe("2026-04-26T16:00:00.000Z");
    expect(week.body.range.end).toBe("2026-05-03T16:00:00.000Z");
    expect(month.body.range.start).toBe("2026-04-30T16:00:00.000Z");
    expect(month.body.range.end).toBe("2026-05-31T16:00:00.000Z");
    expect(year.body.range.start).toBe("2025-12-31T16:00:00.000Z");
    expect(year.body.range.end).toBe("2026-12-31T16:00:00.000Z");
    expect(invalid.status).toBe(400);
  });

  it("restricts sales reports to admins", async () => {
    const anonymous = await request(app)
      .get("/api/reports/sales?period=day&date=2026-05-01");
    const cashier = await request(app)
      .get("/api/reports/sales?period=day&date=2026-05-01")
      .set("Authorization", `Bearer ${cashierToken}`);

    expect(anonymous.status).toBe(401);
    expect(cashier.status).toBe(403);
  });
});
