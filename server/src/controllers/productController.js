import mongoose from "mongoose";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { pesosToCentavos, centavosToPesos } from "../utils/money.js";

function publicProduct(product) {
  const value = product.toObject();
  return {
    ...value,
    sizes: value.sizes.map((size) => ({
      name: size.name,
      price: centavosToPesos(size.price),
      priceCentavos: size.price,
    })),
    addOns: value.addOns.map((addOn) => ({
      name: addOn.name,
      price: centavosToPesos(addOn.price),
      priceCentavos: addOn.price,
    })),
  };
}

function parsePricedOptions(options, label) {
  if (!Array.isArray(options)) return { error: `${label} must be an array.` };

  const parsed = [];
  for (const option of options) {
    const name = typeof option?.name === "string" ? option.name.trim() : "";
    const price = pesosToCentavos(option?.price);
    if (!name || price === null) {
      return { error: `Each ${label} needs a name and a valid peso price.` };
    }
    parsed.push({ name, price });
  }
  return { value: parsed };
}

async function parseProductBody(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return { error: "Product name is required." };
  if (!body?.category) return { error: "Category is required." };
  if (!mongoose.isValidObjectId(body.category)) {
    return { error: "Category not found." };
  }
  if (!(await Category.exists({ _id: body.category }))) {
    return { error: "Category not found." };
  }

  const sizes = parsePricedOptions(body?.sizes, "size");
  if (sizes.error) return sizes;
  if (sizes.value.length === 0) return { error: "At least one size is required." };

  const addOns = parsePricedOptions(body.addOns === undefined ? [] : body.addOns, "add-on");
  if (addOns.error) return addOns;

  const temperatureOptions = Array.isArray(body.temperatureOptions)
    ? body.temperatureOptions
    : [];
  if (
    temperatureOptions.length === 0 ||
    temperatureOptions.some((option) => !["hot", "iced"].includes(option))
  ) {
    return { error: "Temperature options must include hot, iced, or both." };
  }

  return {
    value: {
      name,
      category: body.category,
      sizes: sizes.value,
      addOns: addOns.value,
      temperatureOptions,
      isAvailable: typeof body.isAvailable === "boolean" ? body.isAvailable : true,
    },
  };
}

export async function listProducts(_request, response) {
  const products = await Product.find().populate("category").sort({ createdAt: -1 });
  response.json({ products: products.map(publicProduct) });
}

export async function createProduct(request, response) {
  const parsed = await parseProductBody(request.body || {});
  if (parsed.error) return response.status(400).json({ message: parsed.error });

  const product = await Product.create(parsed.value);
  await product.populate("category");
  return response.status(201).json({ product: publicProduct(product) });
}

export async function updateProduct(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid product id." });
  }
  const parsed = await parseProductBody(request.body || {});
  if (parsed.error) return response.status(400).json({ message: parsed.error });

  const product = await Product.findByIdAndUpdate(
    request.params.id,
    parsed.value,
    { returnDocument: "after", runValidators: true },
  ).populate("category");
  if (!product) return response.status(404).json({ message: "Product not found." });
  return response.json({ product: publicProduct(product) });
}

export async function setAvailability(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid product id." });
  }
  if (typeof request.body?.isAvailable !== "boolean") {
    return response.status(400).json({ message: "isAvailable must be true or false." });
  }
  const product = await Product.findByIdAndUpdate(
    request.params.id,
    { isAvailable: request.body.isAvailable },
    { returnDocument: "after", runValidators: true },
  ).populate("category");
  if (!product) return response.status(404).json({ message: "Product not found." });
  return response.json({ product: publicProduct(product) });
}

export async function archiveProduct(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid product id." });
  }
  if (typeof request.body?.isArchived !== "boolean") {
    return response.status(400).json({ message: "isArchived must be true or false." });
  }
  const product = await Product.findByIdAndUpdate(
    request.params.id,
    { isArchived: request.body.isArchived },
    { returnDocument: "after", runValidators: true },
  ).populate("category");
  if (!product) return response.status(404).json({ message: "Product not found." });
  return response.json({ product: publicProduct(product) });
}
