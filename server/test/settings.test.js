import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import jwt from "jsonwebtoken";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import app from "../src/app.js";
import Settings from "../src/models/Settings.js";
import User from "../src/models/User.js";

const uploadsDirectory = fileURLToPath(new URL("../uploads/", import.meta.url));
const uploadedFilePaths = new Set();
let mongo;

beforeAll(async () => {
  process.env.JWT_SECRET = "task-4b-test-jwt-secret";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

beforeEach(async () => {
  await Promise.all([Settings.deleteMany({}), User.deleteMany({})]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
  for (const filePath of uploadedFilePaths) {
    try {
      await unlink(filePath);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
});

async function createUser(role, username) {
  return User.create({
    name: username,
    username,
    passwordHash: "test-password-hash",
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

function recordUploadedImage(imageUrl) {
  const filename = path.basename(imageUrl);
  uploadedFilePaths.add(path.join(uploadsDirectory, filename));
}

function addColors(requestBuilder, colors = {}) {
  return requestBuilder
    .field("primaryColor", colors.primaryColor || "#35251f")
    .field("accentColor", colors.accentColor || "#b96f43")
    .field("textColor", colors.textColor || "#302722")
    .field("backgroundColor", colors.backgroundColor || "#f7f3ed");
}

describe("menu settings", () => {
  it("allows public reads and restricts writes and reset to admins", async () => {
    const publicResponse = await request(app).get("/api/settings");
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.body.settings.backgroundImage).toBe("");

    const anonymousUpdate = await request(app)
      .put("/api/settings")
      .send({
        primaryColor: "#111111",
        accentColor: "#222222",
        textColor: "#333333",
        backgroundColor: "#ffffff",
      });
    const cashier = await createUser("cashier", "cashier");
    const cashierToken = tokenFor(cashier);
    const updateResponse = await request(app)
      .put("/api/settings")
      .set("Authorization", `Bearer ${cashierToken}`)
      .send({
        primaryColor: "#111111",
        accentColor: "#222222",
        textColor: "#333333",
        backgroundColor: "#ffffff",
      });
    const resetResponse = await request(app)
      .post("/api/settings/reset")
      .set("Authorization", `Bearer ${cashierToken}`);

    expect(anonymousUpdate.status).toBe(401);
    expect(updateResponse.status).toBe(403);
    expect(resetResponse.status).toBe(403);
  });

  it("validates colors and uploaded image type on the server", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);
    const invalidColor = await request(app)
      .put("/api/settings")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        primaryColor: "red",
        accentColor: "#b96f43",
        textColor: "#302722",
        backgroundColor: "#f7f3ed",
      });
    const invalidImage = await addColors(
      request(app)
        .put("/api/settings")
        .set("Authorization", `Bearer ${adminToken}`),
    ).attach("backgroundImage", Buffer.from("not an image"), {
      filename: "image.png",
      contentType: "image/png",
    });

    expect(invalidColor.status).toBe(400);
    expect(invalidImage.status).toBe(400);
    expect(await Settings.countDocuments()).toBe(0);
  });

  it("saves settings, renames images, deletes replacements and resets defaults", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);
    const firstUpload = addColors(
      request(app)
        .put("/api/settings")
        .set("Authorization", `Bearer ${adminToken}`),
    ).attach(
      "backgroundImage",
      Buffer.from("89504e470d0a1a0a-test-png", "hex"),
      { filename: "original-name.png", contentType: "image/png" },
    );
    const firstResponse = await firstUpload;
    expect(firstResponse.status).toBe(200);
    const firstImage = firstResponse.body.settings.backgroundImage;
    recordUploadedImage(firstImage);
    expect(path.basename(firstImage)).not.toBe("original-name.png");
    expect((await request(app).get(firstImage)).status).toBe(200);

    const secondUpload = addColors(
      request(app)
        .put("/api/settings")
        .set("Authorization", `Bearer ${adminToken}`),
      {
        primaryColor: "#204d3b",
        accentColor: "#a8bb76",
        textColor: "#20352a",
        backgroundColor: "#f4f6e9",
      },
    ).attach(
      "backgroundImage",
      Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x01]),
      { filename: "replacement.jpg", contentType: "image/jpeg" },
    );
    const secondResponse = await secondUpload;
    expect(secondResponse.status).toBe(200);
    const secondImage = secondResponse.body.settings.backgroundImage;
    recordUploadedImage(secondImage);
    expect(path.extname(secondImage)).toBe(".jpg");
    expect((await request(app).get(firstImage)).status).toBe(404);
    expect(await Settings.countDocuments()).toBe(1);

    const thirdUpload = addColors(
      request(app)
        .put("/api/settings")
        .set("Authorization", `Bearer ${adminToken}`),
    ).attach(
      "backgroundImage",
      Buffer.from("RIFF0000WEBP", "ascii"),
      { filename: "third-image.webp", contentType: "image/webp" },
    );
    const thirdResponse = await thirdUpload;
    expect(thirdResponse.status).toBe(200);
    const thirdImage = thirdResponse.body.settings.backgroundImage;
    recordUploadedImage(thirdImage);
    expect(path.extname(thirdImage)).toBe(".webp");
    expect((await request(app).get(secondImage)).status).toBe(404);

    const resetResponse = await request(app)
      .post("/api/settings/reset")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(resetResponse.status).toBe(200);
    expect(resetResponse.body.settings).toEqual({
      primaryColor: "#35251f",
      accentColor: "#b96f43",
      textColor: "#302722",
      backgroundColor: "#f7f3ed",
      backgroundImage: "",
    });
    expect((await request(app).get(thirdImage)).status).toBe(404);
    expect(await Settings.countDocuments()).toBe(1);
  });

  it("rejects images larger than 2 MB", async () => {
    const admin = await createUser("admin", "admin");
    const adminToken = tokenFor(admin);
    const response = addColors(
      request(app)
        .put("/api/settings")
        .set("Authorization", `Bearer ${adminToken}`),
    ).attach("backgroundImage", Buffer.alloc(2 * 1024 * 1024 + 1), {
      filename: "large.png",
      contentType: "image/png",
    });

    const result = await response;
    expect(result.status).toBe(413);
    expect(result.body.message).toMatch(/2 MB or smaller/);
    expect(await Settings.countDocuments()).toBe(0);
  });
});
