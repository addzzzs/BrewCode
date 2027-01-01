import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";
import Category from "../src/models/Category.js";
import Order from "../src/models/Order.js";
import Product from "../src/models/Product.js";

let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

beforeEach(async () => {
  await Promise.all([Category.deleteMany({}), Order.deleteMany({}), Product.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("public customer menu", () => {
  it("is public, hides archived items and exposes only safe fields", async () => {
    const category = await Category.create({ name: "Coffee" });
    const productDetails = {
      category: category._id,
      sizes: [{ name: "Regular", price: 12050 }],
      addOns: [{ name: "Oat milk", price: 1500 }],
      temperatureOptions: ["hot", "iced"],
    };
    const newProduct = await Product.create({
      ...productDetails,
      name: "New latte",
      isAvailable: false,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    });
    await Product.create({
      ...productDetails,
      name: "Older coffee",
      createdAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000),
    });
    await Product.create({
      ...productDetails,
      name: "Archived coffee",
      isArchived: true,
      createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
    });
    const archivedProduct = await Product.findOne({ name: "Archived coffee" });
    await Order.create({
      orderNumber: 1,
      idempotencyKey: "menu-best-seller-1",
      items: [{
        productId: newProduct._id,
        name: "New latte",
        size: "Regular",
        temperature: "hot",
        addOns: [],
        unitPrice: 12050,
        quantity: 2,
        eligibleQuantity: 0,
        discountedUnitPrice: 12050,
        discount: 0,
        notes: "",
      }],
      discount: 0,
      subtotal: 24100,
      total: 24100,
      vatRegistered: false,
      paymentMethod: "cash",
      cashReceived: 24100,
      changeGiven: 0,
      status: "Completed",
      cashier: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
    });
    await Order.create({
      orderNumber: 2,
      idempotencyKey: "menu-best-seller-voided",
      items: [{
        productId: newProduct._id,
        name: "New latte",
        size: "Regular",
        temperature: "hot",
        addOns: [],
        unitPrice: 12050,
        quantity: 100,
        eligibleQuantity: 0,
        discountedUnitPrice: 12050,
        discount: 0,
        notes: "",
      }],
      discount: 0,
      subtotal: 1205000,
      total: 1205000,
      vatRegistered: false,
      paymentMethod: "cash",
      cashReceived: 1205000,
      changeGiven: 0,
      status: "Voided",
      cashier: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
    });
    await Order.create({
      orderNumber: 3,
      idempotencyKey: "menu-best-seller-archived",
      items: [{
        productId: archivedProduct._id,
        name: "Archived coffee",
        size: "Regular",
        temperature: "hot",
        addOns: [],
        unitPrice: 12050,
        quantity: 50,
        eligibleQuantity: 0,
        discountedUnitPrice: 12050,
        discount: 0,
        notes: "",
      }],
      discount: 0,
      subtotal: 602500,
      total: 602500,
      vatRegistered: false,
      paymentMethod: "cash",
      cashReceived: 602500,
      changeGiven: 0,
      status: "Completed",
      cashier: new mongoose.Types.ObjectId(),
      createdAt: new Date(),
    });

    const response = await request(app).get("/api/menu");

    expect(response.status).toBe(200);
    expect(response.body.categories).toHaveLength(1);
    expect(response.body.categories[0].name).toBe("Coffee");
    expect(response.body.categories[0].products.map(({ name }) => name)).toEqual([
      "New latte",
      "Older coffee",
    ]);
    expect(response.body.newProducts.map(({ name }) => name)).toEqual(["New latte"]);
    expect(response.body.bestSellers.map(({ name }) => name)).toEqual(["New latte"]);
    expect(response.body.bestSellers[0]._id).toBe(newProduct._id.toString());
    expect(response.body.bestSellers[0]).not.toHaveProperty("quantity");
    expect(response.body.bestSellers[0]).not.toHaveProperty("sales");
    expect(response.body.categories[0].products[0].isAvailable).toBe(false);
    expect(response.body.categories[0].products[0].sizes[0].price).toBe("120.50");
    expect(Object.keys(response.body.categories[0].products[0]).sort()).toEqual([
      "_id",
      "addOns",
      "category",
      "createdAt",
      "isAvailable",
      "name",
      "sizes",
      "temperatureOptions",
    ]);
    expect(response.body.categories[0].products[0]._id).toBe(newProduct._id.toString());
  });

  it("returns empty sections when no products are available for the menu", async () => {
    const response = await request(app).get("/api/menu");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ categories: [], newProducts: [], bestSellers: [] });
  });
});
