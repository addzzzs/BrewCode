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
  process.env.VAT_REGISTERED = "false";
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

  it.each([
    { vatRegistered: "true", discount: 3443, total: 30657 },
    { vatRegistered: "false", discount: 2410, total: 31690 },
  ])(
    "applies $vatRegistered VAT pricing to one qualifying unit in a mixed order",
    async ({ vatRegistered, discount, total }) => {
      process.env.VAT_REGISTERED = vatRegistered;
      const secondProduct = await Product.create({
        name: "Tea",
        category: product.category,
        sizes: [{ name: "Regular", price: 10000 }],
        addOns: [],
        temperatureOptions: ["hot"],
        isAvailable: true,
      });
      const response = await createOrder(orderBody({
        idempotencyKey: `discount-${vatRegistered}`,
        items: [
          {
            productId: product._id.toString(),
            size: "Regular",
            temperature: "hot",
            quantity: 2,
            eligibleQuantity: 1,
          },
          {
            productId: secondProduct._id.toString(),
            size: "Regular",
            temperature: "hot",
            quantity: 1,
            eligibleQuantity: 0,
          },
        ],
        discountType: "senior",
        discountName: "Sensitive Customer Name",
        discountIdNumber: "Sensitive Customer ID",
        cashReceived: 40000,
      }));

      expect(response.status).toBe(201);
      expect(response.body.order).toMatchObject({
        subtotal: 34100,
        discount,
        total,
        vatRegistered: vatRegistered === "true",
        discountType: "senior",
      });
      expect(response.body.order.items.map((item) => item.discount)).toEqual([discount, 0]);
      expect(response.body.order.items[0].eligibleQuantity).toBe(1);
      expect(response.body.order).not.toHaveProperty("discountName");
      expect(response.body.order).not.toHaveProperty("discountIdNumber");

      const savedOrder = await Order.findById(response.body.order._id);
      expect(savedOrder.discountName).toBeUndefined();
      expect(savedOrder.discountIdNumber).toBeUndefined();
      const privateOrder = await Order.findById(response.body.order._id)
        .select("+discountName +discountIdNumber");
      expect(privateOrder.discountName).toBe("Sensitive Customer Name");
      expect(privateOrder.discountIdNumber).toBe("Sensitive Customer ID");
    },
  );

  it("requires all discount identity fields and limits eligible quantity", async () => {
    const missingDetails = await createOrder(orderBody({
      idempotencyKey: "missing-discount-details",
      items: [{ ...orderBody().items[0], eligibleQuantity: 1 }],
    }));
    const excessiveQuantity = await createOrder(orderBody({
      idempotencyKey: "excessive-eligible-quantity",
      items: [{ ...orderBody().items[0], eligibleQuantity: 3 }],
      discountType: "pwd",
      discountName: "Customer",
      discountIdNumber: "ID-123",
    }));

    expect(missingDetails.status).toBe(400);
    expect(excessiveQuantity.status).toBe(400);
    expect(await Order.countDocuments()).toBe(0);
  });

  it.each([
    { vatRegistered: "false", discountedUnitPrice: 6, discount: 1 },
    { vatRegistered: "true", discountedUnitPrice: 5, discount: 2 },
  ])(
    "rounds $vatRegistered VAT discounts half-up to integer centavos",
    async ({ vatRegistered, discountedUnitPrice, discount }) => {
      process.env.VAT_REGISTERED = vatRegistered;
      await Product.updateOne(
        { _id: product._id },
        { "sizes.0.price": 7 },
      );

      const response = await createOrder(orderBody({
        idempotencyKey: `rounding-${vatRegistered}`,
        items: [{
          productId: product._id.toString(),
          size: "Regular",
          temperature: "hot",
          addOns: [],
          quantity: 1,
          eligibleQuantity: 1,
        }],
        discountType: "pwd",
        discountName: "Sensitive Customer Name",
        discountIdNumber: "Sensitive Customer ID",
        cashReceived: 100,
      }));

      expect(response.status).toBe(201);
      expect(response.body.order.items[0].discountedUnitPrice).toBe(discountedUnitPrice);
      expect(response.body.order.discount).toBe(discount);
      expect(response.body.order.total).toBe(discountedUnitPrice);
    },
  );

  it("only lets an authenticated cashier read VAT configuration", async () => {
    const barista = await User.create({
      name: "Test Barista",
      username: "barista",
      passwordHash: "test-password-hash",
      role: "barista",
    });
    const baristaToken = jwt.sign(
      { sub: barista._id.toString(), role: barista.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" },
    );

    const anonymous = await request(app).get("/api/orders/config");
    const cashierResponse = await request(app)
      .get("/api/orders/config")
      .set("Authorization", `Bearer ${cashierToken}`);
    const baristaResponse = await request(app)
      .get("/api/orders/config")
      .set("Authorization", `Bearer ${baristaToken}`);

    expect(anonymous.status).toBe(401);
    expect(cashierResponse.status).toBe(200);
    expect(cashierResponse.body.vatRegistered).toBe(false);
    expect(baristaResponse.status).toBe(403);
  });
});
