import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import Category from "../src/models/Category.js";
import Order from "../src/models/Order.js";
import OrderCounter from "../src/models/OrderCounter.js";
import Product from "../src/models/Product.js";
import User from "../src/models/User.js";

let mongo;
let cashier;
let cashierToken;
let product;

beforeAll(async () => {
  process.env.JWT_SECRET = "task-5-test-jwt-secret";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all([Order.init(), OrderCounter.init()]);
});

beforeEach(async () => {
  await Promise.all([
    Category.deleteMany({}),
    Order.deleteMany({}),
    OrderCounter.deleteMany({}),
    Product.deleteMany({}),
    User.deleteMany({}),
  ]);

  cashier = await User.create({
    name: "Test Cashier",
    username: "cashier",
    passwordHash: "test-password-hash",
    role: "cashier",
  });
  cashierToken = jwt.sign(
    { sub: cashier._id.toString(), role: cashier.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
  const category = await Category.create({ name: "Coffee" });
  product = await Product.create({
    name: "Americano",
    category: category._id,
    sizes: [{ name: "Regular", price: 12050 }],
    addOns: [{ name: "Espresso shot", price: 2525 }],
    temperatureOptions: ["hot", "iced"],
    isAvailable: true,
  });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

function orderBody(overrides = {}) {
  return {
    idempotencyKey: "task5-order-1",
    items: [{
      productId: product._id.toString(),
      size: "Regular",
      temperature: "iced",
      addOns: ["Espresso shot"],
      quantity: 2,
      notes: "Oat milk",
    }],
    paymentMethod: "cash",
    cashReceived: 30000,
    ...overrides,
  };
}

function createOrder(body = orderBody(), token = cashierToken) {
  return request(app)
    .post("/api/orders")
    .set("Authorization", `Bearer ${token}`)
    .send(body);
}

describe("cashier orders", () => {
  it("computes centavo totals on the server and saves price snapshots", async () => {
    const response = await createOrder(orderBody({
      total: 1,
      discount: 10000,
      items: [{
        productId: product._id.toString(),
        name: "Forged name",
        size: "Regular",
        temperature: "iced",
        addOns: ["Espresso shot"],
        unitPrice: 1,
        quantity: 2,
        notes: "Oat milk",
      }],
    }));

    expect(response.status).toBe(201);
    expect(response.body.order).toMatchObject({
      orderNumber: 1,
      discount: 0,
      total: 29150,
      paymentMethod: "cash",
      cashReceived: 30000,
      changeGiven: 850,
      status: "Pending",
      cashier: cashier._id.toString(),
    });
    expect(response.body.order.items[0]).toMatchObject({
      productId: product._id.toString(),
      name: "Americano",
      size: "Regular",
      temperature: "iced",
      unitPrice: 14575,
      quantity: 2,
      notes: "Oat milk",
      addOns: [{ name: "Espresso shot", unitPrice: 2525 }],
    });

    await Product.updateOne(
      { _id: product._id },
      { name: "Renamed drink", "sizes.0.price": 99999, "addOns.0.price": 1 },
    );
    const savedOrder = await Order.findById(response.body.order._id);
    expect(savedOrder.items[0].name).toBe("Americano");
    expect(savedOrder.items[0].unitPrice).toBe(14575);
    expect(savedOrder.total).toBe(29150);
  });

  it("rejects unavailable and archived products and insufficient cash", async () => {
    await Product.updateOne({ _id: product._id }, { isAvailable: false });
    const unavailable = await createOrder();
    expect(unavailable.status).toBe(400);

    await Product.updateOne(
      { _id: product._id },
      { isAvailable: true, isArchived: true },
    );
    const archived = await createOrder(orderBody({ idempotencyKey: "archived-order" }));
    expect(archived.status).toBe(400);

    await Product.updateOne({ _id: product._id }, { isArchived: false });
    const insufficient = await createOrder(
      orderBody({ idempotencyKey: "short-cash", cashReceived: 29149 }),
    );
    expect(insufficient.status).toBe(400);
    expect(insufficient.body.message).toMatch(/not enough/i);
    expect(await Order.countDocuments()).toBe(0);
  });

  it("returns the existing order for concurrent duplicate submissions", async () => {
    const [first, retry] = await Promise.all([
      createOrder(),
      createOrder(),
    ]);

    expect([first.status, retry.status].sort()).toEqual([200, 201]);
    expect(retry.body.order._id).toBe(first.body.order._id);
    expect(await Order.countDocuments()).toBe(1);
  });

  it("assigns distinct atomic order numbers to concurrent payments", async () => {
    const responses = await Promise.all(
      Array.from({ length: 8 }, (_, index) => createOrder(orderBody({
        idempotencyKey: `concurrent-order-${index}`,
      }))),
    );

    expect(responses.every((response) => response.status === 201)).toBe(true);
    expect(new Set(responses.map((response) => response.body.order.orderNumber)).size).toBe(8);
    expect(responses.map((response) => response.body.order.orderNumber).sort((a, b) => a - b))
      .toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("requires a cashier and accepts electronic payments without cash tender", async () => {
    const anonymous = await request(app).post("/api/orders").send(orderBody());
    const gcash = await createOrder(orderBody({
      idempotencyKey: "gcash-order",
      paymentMethod: "gcash",
      cashReceived: undefined,
    }));
    const maya = await createOrder(orderBody({
      idempotencyKey: "maya-order",
      paymentMethod: "maya",
      cashReceived: undefined,
    }));

    expect(anonymous.status).toBe(401);
    expect(gcash.status).toBe(201);
    expect(gcash.body.order.paymentMethod).toBe("gcash");
    expect(gcash.body.order.total).toBe(29150);
    expect(gcash.body.order).not.toHaveProperty("changeGiven");
    expect(maya.status).toBe(201);
    expect(maya.body.order.paymentMethod).toBe("maya");
  });
});
