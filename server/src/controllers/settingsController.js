import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import multer from "multer";
import Settings from "../models/Settings.js";

const SETTINGS_ID = "menu";
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const UPLOAD_DIRECTORY = fileURLToPath(new URL("../../uploads/", import.meta.url));
const DEFAULT_SETTINGS = Object.freeze({
  primaryColor: "#35251f",
  accentColor: "#b96f43",
  textColor: "#302722",
  backgroundColor: "#f7f3ed",
  backgroundImage: "",
});
const COLOR_FIELDS = [
  "primaryColor",
  "accentColor",
  "textColor",
  "backgroundColor",
];
const IMAGE_EXTENSIONS = ["jpg", "png", "webp"];

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 1,
    fields: COLOR_FIELDS.length,
    parts: COLOR_FIELDS.length + 1,
  },
});

function publicSettings(settings) {
  return {
    primaryColor: settings.primaryColor,
    accentColor: settings.accentColor,
    textColor: settings.textColor,
    backgroundColor: settings.backgroundColor,
    backgroundImage: settings.backgroundImage,
  };
}

function validateColors(body) {
  const colors = {};
  for (const field of COLOR_FIELDS) {
    const value = body[field];
    if (typeof value !== "string" || !/^#[\da-fA-F]{6}$/.test(value)) {
      return { error: `${field} must be a valid six-digit hex color.` };
    }
    colors[field] = value;
  }
  return { value: colors };
}

function detectImageType(buffer) {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return IMAGE_EXTENSIONS[0];
  }
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return IMAGE_EXTENSIONS[1];
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return IMAGE_EXTENSIONS[2];
  }
  return null;
}

function storedImagePath(imageUrl) {
  if (typeof imageUrl !== "string") return null;
  const match = /^\/api\/uploads\/([a-f\d-]+\.(?:jpg|png|webp))$/i.exec(imageUrl);
  return match ? path.join(UPLOAD_DIRECTORY, match[1]) : null;
}

async function removeStoredImage(imageUrl) {
  const imagePath = storedImagePath(imageUrl);
  if (!imagePath) return;

  try {
    await unlink(imagePath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function saveUploadedImage(file) {
  if (file.size > MAX_IMAGE_SIZE) {
    return { error: "Background image must be 2 MB or smaller." };
  }
  const imageType = detectImageType(file.buffer);
  if (!imageType) {
    return { error: "Background image must be a JPG, PNG or WebP file." };
  }

  await mkdir(UPLOAD_DIRECTORY, { recursive: true });
  const filename = `${randomUUID()}.${imageType}`;
  const imagePath = path.join(UPLOAD_DIRECTORY, filename);
  await writeFile(imagePath, file.buffer, { flag: "wx" });
  return { path: imagePath, url: `/api/uploads/${filename}` };
}

export function parseSettingsUpload(request, response, next) {
  imageUpload.single("backgroundImage")(request, response, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "Background image must be 2 MB or smaller."
        : "Settings upload is invalid.";
      return response.status(status).json({ message });
    }
    return next(error);
  });
}

export async function getPublicSettings(_request, response) {
  const settings = await Settings.findById(SETTINGS_ID);
  return response.json({ settings: publicSettings(settings || DEFAULT_SETTINGS) });
}

export async function updateSettings(request, response) {
  const validated = validateColors(request.body || {});
  if (validated.error) {
    return response.status(400).json({ message: validated.error });
  }

  const currentSettings = await Settings.findById(SETTINGS_ID);
  let backgroundImage = currentSettings?.backgroundImage || "";
  let newImagePath = null;
  if (request.file) {
    const savedImage = await saveUploadedImage(request.file);
    if (savedImage.error) {
      return response.status(400).json({ message: savedImage.error });
    }
    backgroundImage = savedImage.url;
    newImagePath = savedImage.path;
  }

  let settings;
  try {
    settings = await Settings.findByIdAndUpdate(
      SETTINGS_ID,
      { $set: { ...validated.value, backgroundImage } },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    );
  } catch (error) {
    if (newImagePath) {
      try {
        await unlink(newImagePath);
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") {
          error.message += ` Uploaded image cleanup failed: ${cleanupError.message}`;
        }
      }
    }
    throw error;
  }

  if (currentSettings?.backgroundImage !== backgroundImage) {
    await removeStoredImage(currentSettings?.backgroundImage);
  }
  return response.json({ settings: publicSettings(settings) });
}

export async function resetSettings(_request, response) {
  const currentSettings = await Settings.findById(SETTINGS_ID);
  const settings = await Settings.findByIdAndUpdate(
    SETTINGS_ID,
    { $set: DEFAULT_SETTINGS },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );
  if (currentSettings?.backgroundImage) {
    await removeStoredImage(currentSettings.backgroundImage);
  }
  return response.json({ settings: publicSettings(settings) });
}
