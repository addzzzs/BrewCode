import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/User.js";
import Category from "../src/models/Category.js";
import Product from "../src/models/Product.js";

let mongo;

beforeAll(async () => {
  process.env.JWT_SECRET = "task-3-test-jwt-secret";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function createUser(role, username) {
  return User.create({
    name: username,
    username,
    passwordHash: await bcrypt.hash("test-password", 12),
    role,
    isActive: true,
  });
}

function tokenFor(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
}

async function createCategory(adminToken, name = "Coffee") {
  return request(app)
    .post("/api/categories")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({ name });
}

async function createProduct(adminToken, categoryId, overrides = {}) {
  return request(app)
    .post("/api/products")
    .set("Authorization", `Bearer ${adminToken}`)
    .send({
      name: "Americano",
      category: categoryId,
      sizes: [{ name: "Regular", price: "120.50" }],
      addOns: [{ name: "Espresso shot", price: "25.25" }],
      temperatureOptions: ["hot", "iced"],
      isAvailable: true,
      ...overrides,
    });
}

describe("categories and products", () => {
  it("validates category names and rejects duplicates without regard to case", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);

    const missing = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: " " });
    expect(missing.status).toBe(400);

    expect((await createCategory(adminToken, "Coffee")).status).toBe(201);
    const duplicate = await createCategory(adminToken, "coffee");
    expect(duplicate.status).toBe(409);
  });

  it("stores peso prices as integer centavos and validates product input", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);
    const category = await createCategory(adminToken, "Coffee");

    const invalid = await createProduct(
      adminToken,
      category.body.category._id,
      { sizes: [{ name: "Regular", price: "12.345" }] },
    );
    expect(invalid.status).toBe(400);

    const created = await createProduct(adminToken, category.body.category._id);
    expect(created.status).toBe(201);
    expect(created.body.product.sizes[0].priceCentavos).toBe(12050);
    expect(created.body.product.addOns[0].priceCentavos).toBe(2525);

    const stored = await Product.findById(created.body.product._id);
    expect(stored.sizes[0].price).toBe(12050);
    expect(stored.addOns[0].price).toBe(2525);
  });

  it("archives a product instead of deleting it", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);
    const category = await createCategory(adminToken, "Coffee");
    const created = await createProduct(adminToken, category.body.category._id);

    const archived = await request(app)
      .patch(`/api/products/${created.body.product._id}/archive`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isArchived: true });

    expect(archived.status).toBe(200);
    expect(archived.body.product.isArchived).toBe(true);
    expect(await Product.countDocuments({ _id: created.body.product._id })).toBe(1);

    const restored = await request(app)
      .patch(`/api/products/${created.body.product._id}/archive`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isArchived: false });
    expect(restored.body.product.isArchived).toBe(false);
  });

  it("edits categories and products while preserving product availability", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);
    const category = await createCategory(adminToken, "Coffee");
    const created = await createProduct(adminToken, category.body.category._id);

    const updatedCategory = await request(app)
      .patch(`/api/categories/${category.body.category._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Espresso" });
    expect(updatedCategory.status).toBe(200);
    expect(updatedCategory.body.category.name).toBe("Espresso");

    const updatedProduct = await request(app)
      .put(`/api/products/${created.body.product._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Double Americano",
        category: category.body.category._id,
        sizes: [{ name: "Large", price: "145.75" }],
        addOns: [],
        temperatureOptions: ["iced"],
        isAvailable: false,
      });

    expect(updatedProduct.status).toBe(200);
    expect(updatedProduct.body.product.name).toBe("Double Americano");
    expect(updatedProduct.body.product.category.name).toBe("Espresso");
    expect(updatedProduct.body.product.sizes[0].priceCentavos).toBe(14575);
    expect(updatedProduct.body.product.isAvailable).toBe(false);
  });

  it("returns validation errors for malformed catalog input", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);
    const category = await createCategory(adminToken, "Coffee");

    const invalidCategoryId = await request(app)
      .patch("/api/categories/not-an-id")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Espresso" });
    const invalidProduct = await createProduct(adminToken, category.body.category._id, {
      sizes: [null],
    });

    expect(invalidCategoryId.status).toBe(400);
    expect(invalidProduct.status).toBe(400);
  });

  it("changes product availability", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);
    const category = await createCategory(adminToken, "Coffee");
    const created = await createProduct(adminToken, category.body.category._id);

    const unavailable = await request(app)
      .patch(`/api/products/${created.body.product._id}/availability`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isAvailable: false });

    expect(unavailable.status).toBe(200);
    expect(unavailable.body.product.isAvailable).toBe(false);
  });

  it("blocks category deletion while products use the category", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);
    const category = await createCategory(adminToken, "Coffee");
    await createProduct(adminToken, category.body.category._id);

    const deleted = await request(app)
      .delete(`/api/categories/${category.body.category._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(deleted.status).toBe(409);
    expect(await Category.countDocuments({ _id: category.body.category._id })).toBe(1);
  });

  it("denies category and product administration to non-admin roles", async () => {
    const cashier = await createUser("cashier", "cashier");
    const cashierToken = tokenFor(cashier);

    const categoryResponse = await request(app)
      .get("/api/categories")
      .set("Authorization", `Bearer ${cashierToken}`);
    const productResponse = await request(app)
      .get("/api/products")
      .set("Authorization", `Bearer ${cashierToken}`);
    const categoryMutation = await request(app)
      .post("/api/categories")
      .set("Authorization", `Bearer ${cashierToken}`)
      .send({ name: "Unauthorized" });
    const productMutation = await request(app)
      .patch("/api/products/000000000000000000000000/availability")
      .set("Authorization", `Bearer ${cashierToken}`)
      .send({ isAvailable: false });

    expect(categoryResponse.status).toBe(403);
    expect(productResponse.status).toBe(403);
    expect(categoryMutation.status).toBe(403);
    expect(productMutation.status).toBe(403);
  });
});
