import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import bcrypt from "bcrypt";
import app from "../src/app.js";
import User from "../src/models/User.js";

let mongo;

beforeAll(async () => {
  process.env.JWT_SECRET = "test-jwt-secret-long-enough";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

beforeEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function createUser({
  name,
  username,
  password,
  role,
  isActive = true,
}) {
  return User.create({
    name,
    username,
    passwordHash: await bcrypt.hash(password, 12),
    role,
    isActive,
  });
}

async function login(username, password) {
  return request(app).post("/api/auth/login").send({ username, password });
}

describe("authentication and roles", () => {
  it("logs in with the correct password and never returns passwordHash", async () => {
    await createUser({
      name: "Test Admin",
      username: "admin",
      password: "correct-password",
      role: "admin",
    });

    const response = await login("admin", "correct-password");

    expect(response.status).toBe(200);
    expect(response.body.token).toBeTruthy();
    expect(response.body.user.role).toBe("admin");
    expect(response.body.user).not.toHaveProperty("passwordHash");
  });

  it("rejects a wrong password", async () => {
    await createUser({
      name: "Test Cashier",
      username: "cashier",
      password: "correct-password",
      role: "cashier",
    });

    const response = await login("cashier", "wrong-password");

    expect(response.status).toBe(401);
  });

  it("rejects a deactivated user", async () => {
    await createUser({
      name: "Inactive Barista",
      username: "barista",
      password: "correct-password",
      role: "barista",
      isActive: false,
    });

    const response = await login("barista", "correct-password");

    expect(response.status).toBe(403);
  });

  it("returns 403 when a wrong role calls an admin-only route", async () => {
    const cashier = await createUser({
      name: "Test Cashier",
      username: "cashier",
      password: "correct-password",
      role: "cashier",
    });
    const loginResponse = await login("cashier", "correct-password");

    const response = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${loginResponse.body.token}`);

    expect(response.status).toBe(403);
    expect(cashier.isActive).toBe(true);
  });
});
