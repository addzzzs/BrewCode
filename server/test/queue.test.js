import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import Order from "../src/models/Order.js";
import User from "../src/models/User.js";

let mongo;
let cashier;
let barista;
let cashierToken;
let baristaToken;

beforeAll(async () => {
  process.env.JWT_SECRET = "task-7-test-jwt-secret";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Order.init();
});

beforeEach(async () => {
  await Promise.all([Order.deleteMany({}), User.deleteMany({})]);
  cashier = await createUser("cashier", "Cashier");
  barista = await createUser("barista", "Barista");
  cashierToken = tokenFor(cashier);
  baristaToken = tokenFor(barista);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function createUser(role, name) {
  return User.create({
    name,
    username: name.toLowerCase(),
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

async function createOrder({
  orderNumber,
  status = "Pending",
  createdAt = new Date(),
}) {
  return Order.create({
    orderNumber,
    idempotencyKey: `queue-order-${orderNumber}`,
    items: [{
      productId: new mongoose.Types.ObjectId(),
      name: `Drink ${orderNumber}`,
      size: "Large",
      temperature: "iced",
      addOns: [{ name: "Oat milk", unitPrice: 500 }],
      unitPrice: 12500,
      quantity: 2,
      eligibleQuantity: 1,
      discountedUnitPrice: 10000,
      discount: 2500,
      notes: "No lid",
    }],
    discount: 2500,
    discountType: "senior",
    discountName: "Private Customer",
    discountIdNumber: "Private ID",
    subtotal: 25000,
    total: 22500,
    vatRegistered: false,
    paymentMethod: "cash",
    cashReceived: 25000,
    changeGiven: 2500,
    status,
    cashier: cashier._id,
    createdAt,
  });
}

function updateStatus(id, token, expectedStatus, status) {
  return request(app)
    .patch(`/api/orders/${id}/status`)
    .set("Authorization", `Bearer ${token}`)
    .send({ expectedStatus, status });
}

describe("barista order queue", () => {
  it("restricts queue access to baristas and returns active orders oldest first without financial data", async () => {
    const newer = await createOrder({
      orderNumber: 2,
      createdAt: new Date("2026-01-02T10:00:00Z"),
    });
    const older = await createOrder({
      orderNumber: 1,
      status: "Preparing",
      createdAt: new Date("2026-01-01T10:00:00Z"),
    });
    await createOrder({
      orderNumber: 3,
      status: "Completed",
      createdAt: new Date("2025-12-31T10:00:00Z"),
    });

    const anonymous = await request(app).get("/api/orders/queue");
    const cashierResponse = await request(app)
      .get("/api/orders/queue")
      .set("Authorization", `Bearer ${cashierToken}`);
    const baristaResponse = await request(app)
      .get("/api/orders/queue")
      .set("Authorization", `Bearer ${baristaToken}`);

    expect(anonymous.status).toBe(401);
    expect(cashierResponse.status).toBe(403);
    expect(baristaResponse.status).toBe(200);
    expect(baristaResponse.body.orders.map((order) => order.id))
      .toEqual([older._id.toString(), newer._id.toString()]);
    expect(baristaResponse.body.orders[0]).toMatchObject({
      orderNumber: 1,
      status: "Preparing",
      items: [{
        name: "Drink 1",
        size: "Large",
        temperature: "iced",
        addOns: [{ name: "Oat milk" }],
        quantity: 2,
        notes: "No lid",
      }],
    });
    expect(baristaResponse.body.orders[0]).not.toHaveProperty("discount");
    expect(baristaResponse.body.orders[0]).not.toHaveProperty("paymentMethod");
    expect(baristaResponse.body.orders[0]).not.toHaveProperty("cashReceived");
    expect(baristaResponse.body.orders[0]).not.toHaveProperty("discountName");
    expect(baristaResponse.body.orders[0].items[0]).not.toHaveProperty("unitPrice");
    expect(baristaResponse.body.orders[0].items[0]).not.toHaveProperty("discount");
    expect(baristaResponse.body.orders[0].items[0].addOns[0]).not.toHaveProperty("unitPrice");
  });

  it("only allows a barista to advance one step, and handles simultaneous clicks atomically", async () => {
    const order = await createOrder({ orderNumber: 1 });
    const secondBarista = await createUser("barista", "Second Barista");
    const concurrentUpdates = await Promise.all([
      updateStatus(order._id, baristaToken, "Pending", "Preparing"),
      updateStatus(order._id, tokenFor(secondBarista), "Pending", "Preparing"),
    ]);

    expect(concurrentUpdates.map((response) => response.status).sort()).toEqual([200, 409]);
    expect((await Order.findById(order._id)).status).toBe("Preparing");

    const skip = await updateStatus(order._id, baristaToken, "Preparing", "Completed");
    const cashierUpdate = await updateStatus(order._id, cashierToken, "Preparing", "Ready");
    const ready = await updateStatus(order._id, baristaToken, "Preparing", "Ready");
    const completed = await updateStatus(order._id, baristaToken, "Ready", "Completed");

    expect(skip.status).toBe(400);
    expect(cashierUpdate.status).toBe(403);
    expect(ready.status).toBe(200);
    expect(ready.body.order.status).toBe("Ready");
    expect(ready.body.order).not.toHaveProperty("paymentMethod");
    expect(ready.body.order).not.toHaveProperty("discount");
    expect(completed.status).toBe(200);
    expect(completed.body.order.status).toBe("Completed");

    const queue = await request(app)
      .get("/api/orders/queue")
      .set("Authorization", `Bearer ${baristaToken}`);
    expect(queue.body.orders).toEqual([]);
  });
});
