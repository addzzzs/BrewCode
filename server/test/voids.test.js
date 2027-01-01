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
let admin;
let barista;
let cashierToken;
let adminToken;
let baristaToken;

beforeAll(async () => {
  process.env.JWT_SECRET = "task-8-test-jwt-secret";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Order.init();
});

beforeEach(async () => {
  await Promise.all([Order.deleteMany({}), User.deleteMany({})]);
  cashier = await createUser("cashier", "Cashier");
  admin = await createUser("admin", "Admin");
  barista = await createUser("barista", "Barista");
  cashierToken = tokenFor(cashier);
  adminToken = tokenFor(admin);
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

async function createOrder(orderNumber, status = "Pending", orderCashier = cashier) {
  return Order.create({
    orderNumber,
    idempotencyKey: `void-order-${orderNumber}`,
    items: [{
      productId: new mongoose.Types.ObjectId(),
      name: "Americano",
      size: "Regular",
      temperature: "hot",
      addOns: [],
      unitPrice: 10000,
      quantity: 1,
      eligibleQuantity: 0,
      discountedUnitPrice: 10000,
      discount: 0,
      notes: "",
    }],
    discount: 0,
    subtotal: 10000,
    total: 10000,
    vatRegistered: false,
    paymentMethod: "cash",
    cashReceived: 10000,
    changeGiven: 0,
    status,
    cashier: orderCashier._id,
  });
}

function submitVoid(order, reason, expectedStatus, token = cashierToken) {
  return request(app)
    .post(`/api/orders/${order._id}/void-requests`)
    .set("Authorization", `Bearer ${token}`)
    .send({ reason, expectedStatus });
}

function reviewVoid(order, decision, token = adminToken) {
  return request(app)
    .patch(`/api/orders/${order._id}/void-review`)
    .set("Authorization", `Bearer ${token}`)
    .send({ decision });
}

function advanceOrder(order, expectedStatus, status) {
  return request(app)
    .patch(`/api/orders/${order._id}/status`)
    .set("Authorization", `Bearer ${baristaToken}`)
    .send({ expectedStatus, status });
}

describe("cashier void requests and admin review", () => {
  it("requires a cashier reason and allows completed orders to be approved and voided", async () => {
    const completedOrder = await createOrder(1, "Completed");
    const anonymous = await submitVoid(completedOrder, "Mistake", "Completed", "");
    const missingReason = await submitVoid(completedOrder, "  ", "Completed");
    const requested = await submitVoid(completedOrder, "Entered twice", "Completed");
    const cashierReview = await reviewVoid(completedOrder, "approve", cashierToken);
    const pendingRequests = await request(app)
      .get("/api/orders/void-requests")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(anonymous.status).toBe(401);
    expect(missingReason.status).toBe(400);
    expect(requested.status).toBe(201);
    expect(requested.body.order).toMatchObject({
      status: "Completed",
      requestStatus: "Pending",
      reason: "Entered twice",
    });
    expect(requested.body.order).not.toHaveProperty("total");
    expect(requested.body.order).not.toHaveProperty("paymentMethod");
    expect(cashierReview.status).toBe(403);
    expect(pendingRequests.status).toBe(200);
    expect(pendingRequests.body.requests).toHaveLength(1);
    expect(pendingRequests.body.requests[0]).not.toHaveProperty("total");
    expect(pendingRequests.body.requests[0]).not.toHaveProperty("discount");

    const approved = await reviewVoid(completedOrder, "approve");
    const saved = await Order.findById(completedOrder._id)
      .select("+voidRequestedBy +voidReviewedBy");

    expect(approved.status).toBe(200);
    expect(approved.body.order.status).toBe("Voided");
    expect(approved.body.order.requestStatus).toBe("Approved");
    expect(saved.status).toBe("Voided");
    expect(saved.voidReason).toBe("Entered twice");
    expect(saved.voidRequestedBy.toString()).toBe(cashier._id.toString());
    expect(saved.voidReviewedBy.toString()).toBe(admin._id.toString());
  });

  it("rejects a void request without changing status and then allows the barista to proceed", async () => {
    const order = await createOrder(2);
    const requested = await submitVoid(order, "Customer changed their mind", "Pending");
    const baristaUpdate = await advanceOrder(order, "Pending", "Preparing");
    const rejected = await reviewVoid(order, "reject");
    const resumedUpdate = await advanceOrder(order, "Pending", "Preparing");

    expect(requested.status).toBe(201);
    expect(baristaUpdate.status).toBe(409);
    expect(rejected.status).toBe(200);
    expect(rejected.body.order.status).toBe("Pending");
    expect(rejected.body.order.requestStatus).toBe("Rejected");
    expect(resumedUpdate.status).toBe(200);
    expect(resumedUpdate.body.order.status).toBe("Preparing");
  });

  it("serializes a cashier void request against a simultaneous barista status update", async () => {
    const order = await createOrder(3);
    const [voidResponse, statusResponse] = await Promise.all([
      submitVoid(order, "Duplicate order", "Pending"),
      advanceOrder(order, "Pending", "Preparing"),
    ]);
    const saved = await Order.findById(order._id);

    expect([voidResponse.status, statusResponse.status].sort()).toEqual([201, 409]);
    if (saved.voidRequestStatus === "Pending") {
      expect(saved.status).toBe("Pending");
      expect(statusResponse.status).toBe(409);
    } else {
      expect(saved.status).toBe("Preparing");
      expect(saved.voidRequestStatus).toBeUndefined();
    }
  });

  it("limits request visibility to its cashier and admin review to admins", async () => {
    const otherCashier = await createUser("cashier", "Other Cashier");
    const otherCashierToken = tokenFor(otherCashier);
    const order = await createOrder(4);
    const otherCashierRequest = await submitVoid(
      order,
      "Not my order",
      "Pending",
      otherCashierToken,
    );
    const baristaReview = await reviewVoid(order, "reject", baristaToken);
    const cashierOrders = await request(app)
      .get("/api/orders/mine")
      .set("Authorization", `Bearer ${otherCashierToken}`);

    expect(otherCashierRequest.status).toBe(404);
    expect(baristaReview.status).toBe(403);
    expect(cashierOrders.body.orders).toEqual([]);
  });
});
