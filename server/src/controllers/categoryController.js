import mongoose from "mongoose";
import Category from "../models/Category.js";
import Product from "../models/Product.js";

function normalizeName(value) {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

export async function listCategories(_request, response) {
  const categories = await Category.find().sort({ name: 1 });
  response.json({ categories });
}

export async function createCategory(request, response) {
  const name = normalizeName(request.body?.name);
  if (!name) {
    return response.status(400).json({ message: "Category name is required." });
  }

  const existing = await Category.findOne({
    name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
  });
  if (existing) {
    return response.status(409).json({ message: "Category name already exists." });
  }

  const category = await Category.create({ name });
  return response.status(201).json({ category });
}

export async function updateCategory(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid category id." });
  }
  const name = normalizeName(request.body?.name);
  if (!name) {
    return response.status(400).json({ message: "Category name is required." });
  }

  const duplicate = await Category.findOne({
    _id: { $ne: request.params.id },
    name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" },
  });
  if (duplicate) {
    return response.status(409).json({ message: "Category name already exists." });
  }

  const category = await Category.findByIdAndUpdate(
    request.params.id,
    { name },
    { returnDocument: "after", runValidators: true },
  );
  if (!category) return response.status(404).json({ message: "Category not found." });
  return response.json({ category });
}

export async function deleteCategory(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid category id." });
  }
  const productCount = await Product.countDocuments({ category: request.params.id });
  if (productCount > 0) {
    return response.status(409).json({
      message: "Category cannot be deleted because it has products.",
    });
  }

  const category = await Category.findByIdAndDelete(request.params.id);
  if (!category) return response.status(404).json({ message: "Category not found." });
  return response.status(204).send();
}
