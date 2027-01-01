import mongoose from "mongoose";
import Order from "../models/Order.js";
import OrderCounter from "../models/OrderCounter.js";
import Product from "../models/Product.js";
import { getVatRegistered } from "../config/tax.js";

function validIdempotencyKey(value) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 100;
}

function validateOrderInput(body) {
  if (!validIdempotencyKey(body?.idempotencyKey)) {
    return { error: "A valid idempotency key is required." };
  }
  if (!Array.isArray(body?.items) || body.items.length === 0 || body.items.length > 100) {
    return { error: "An order must contain between 1 and 100 items." };
  }
  if (!["cash", "gcash", "maya"].includes(body.paymentMethod)) {
    return { error: "Payment method must be cash, gcash or maya." };
  }

  for (const item of body.items) {
    if (!mongoose.isValidObjectId(item?.productId)) {
      return { error: "Each order item must have a valid product." };
    }
    if (
      typeof item.quantity !== "number" ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    ) {
      return { error: "Item quantity must be a whole number between 1 and 99." };
    }
    if (
      item.eligibleQuantity !== undefined &&
      (!Number.isSafeInteger(item.eligibleQuantity) ||
        item.eligibleQuantity < 0 ||
        item.eligibleQuantity > item.quantity)
    ) {
      return { error: "Discounted quantity must be a whole number between zero and item quantity." };
    }
    if (typeof item.size !== "string" || !item.size.trim()) {
      return { error: "Each order item must have a size." };
    }
    if (!["hot", "iced"].includes(item.temperature)) {
      return { error: "Each order item must have a valid temperature." };
    }
    if (item.addOns !== undefined && !Array.isArray(item.addOns)) {
      return { error: "Item add-ons must be an array." };
    }
    if (item.notes !== undefined && (
      typeof item.notes !== "string" || item.notes.length > 500
    )) {
      return { error: "Item notes must be 500 characters or fewer." };
    }
  }

  const hasDiscountDetails = [
    body.discountType,
    body.discountName,
    body.discountIdNumber,
  ].some((value) => value !== undefined);
  const eligibleQuantity = body.items.reduce(
    (sum, item) => sum + (item.eligibleQuantity === undefined ? 0 : item.eligibleQuantity),
    0,
  );
  if ((eligibleQuantity > 0) !== hasDiscountDetails) {
    return { error: "Discount type, name and ID number are required for discounted items." };
  }
  if (hasDiscountDetails) {
    if (!["senior", "pwd"].includes(body.discountType)) {
      return { error: "Discount type must be senior or pwd." };
    }
    if (
      typeof body.discountName !== "string" ||
      !body.discountName.trim() ||
      body.discountName.trim().length > 150
    ) {
      return { error: "Discount recipient name is required and must be 150 characters or fewer." };
    }
    if (
      typeof body.discountIdNumber !== "string" ||
      !body.discountIdNumber.trim() ||
      body.discountIdNumber.trim().length > 100
    ) {
      return { error: "Discount recipient ID number is required and must be 100 characters or fewer." };
    }
  }

  if (
    body.paymentMethod === "cash" &&
    (!Number.isSafeInteger(body.cashReceived) || body.cashReceived < 0)
  ) {
    return { error: "Cash received must be a non-negative integer amount in centavos." };
  }
  return {};
}

function roundHalfUpRatio(centavos, numerator, denominator) {
  const scaled = BigInt(centavos) * BigInt(numerator);
  const divisor = BigInt(denominator);
  return Number((scaled * 2n + divisor) / (divisor * 2n));
}

function discountedUnitPrice(unitPrice, vatRegistered) {
  const discountBase = vatRegistered
    ? roundHalfUpRatio(unitPrice, 25, 28)
    : unitPrice;
  return roundHalfUpRatio(discountBase, 4, 5);
}

function serializeOrder(order) {
  const value = order.toObject();
  delete value.discountName;
  delete value.discountIdNumber;
  delete value.idempotencyKey;
  return value;
}

export function getOrderConfig(_request, response) {
  return response.json({ vatRegistered: getVatRegistered() });
}

async function priceOrderItems(items, vatRegistered) {
  const productIds = [...new Set(items.map((item) => item.productId))];
  const products = await Product.find({ _id: { $in: productIds } });
  const productsById = new Map(products.map((product) => [product._id.toString(), product]));
  const pricedItems = [];

  for (const item of items) {
    const product = productsById.get(item.productId);
    if (!product || product.isArchived || !product.isAvailable) {
      return { error: "One or more selected products are unavailable." };
    }

    const sizeName = item.size.trim();
    const size = product.sizes.find((option) => option.name === sizeName);
    if (!size) return { error: `The selected size is unavailable for ${product.name}.` };
    if (!product.temperatureOptions.includes(item.temperature)) {
      return { error: `The selected temperature is unavailable for ${product.name}.` };
    }

    const requestedAddOns = item.addOns || [];
    const normalizedAddOnNames = requestedAddOns.map((addOn) =>
      typeof addOn === "string" ? addOn.trim() : "",
    );
    if (
      normalizedAddOnNames.some((name) => !name) ||
      new Set(normalizedAddOnNames).size !== normalizedAddOnNames.length
    ) {
      return { error: "Selected add-ons must be unique option names." };
    }
    const selectedAddOns = [];
    for (const requestedName of normalizedAddOnNames) {
      const addOn = product.addOns.find((option) => option.name === requestedName);
      if (!addOn) return { error: `The selected add-on is unavailable for ${product.name}.` };
      selectedAddOns.push({ name: addOn.name, unitPrice: addOn.price });
    }

    const unitPrice = size.price + selectedAddOns.reduce(
      (sum, addOn) => sum + addOn.unitPrice,
      0,
    );
    const eligibleQuantity = item.eligibleQuantity === undefined ? 0 : item.eligibleQuantity;
    const discountedPrice = eligibleQuantity > 0
      ? discountedUnitPrice(unitPrice, vatRegistered)
      : unitPrice;
    const discount = (unitPrice - discountedPrice) * eligibleQuantity;
    if (
      !Number.isSafeInteger(unitPrice * item.quantity) ||
      !Number.isSafeInteger(discount)
    ) {
      return { error: "Order total exceeds the supported amount." };
    }
    pricedItems.push({
      productId: product._id,
      name: product.name,
      size: size.name,
      temperature: item.temperature,
      addOns: selectedAddOns,
      unitPrice,
      quantity: item.quantity,
      eligibleQuantity,
      discountedUnitPrice: discountedPrice,
      discount,
      notes: item.notes?.trim() || "",
    });
  }

  return { items: pricedItems };
}

export async function createOrder(request, response) {
  const inputError = validateOrderInput(request.body);
  if (inputError.error) {
    return response.status(400).json({ message: inputError.error });
  }

  const { idempotencyKey } = request.body;
  const existingOrder = await Order.findOne({ idempotencyKey });
  if (existingOrder) return response.status(200).json({ order: serializeOrder(existingOrder) });

  const vatRegistered = getVatRegistered();
  const pricedOrder = await priceOrderItems(request.body.items, vatRegistered);
  if (pricedOrder.error) {
    return response.status(400).json({ message: pricedOrder.error });
  }

  const subtotal = pricedOrder.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const discount = pricedOrder.items.reduce((sum, item) => sum + item.discount, 0);
  const total = subtotal - discount;
  if (
    !Number.isSafeInteger(subtotal) ||
    !Number.isSafeInteger(discount) ||
    !Number.isSafeInteger(total)
  ) {
    return response.status(400).json({ message: "Order total exceeds the supported amount." });
  }

  const cashReceived = request.body.paymentMethod === "cash"
    ? request.body.cashReceived
    : undefined;
  if (cashReceived !== undefined && cashReceived < total) {
    return response.status(400).json({ message: "Cash received is not enough to pay for this order." });
  }

  const counter = await OrderCounter.findOneAndUpdate(
    { _id: "orders" },
    { $inc: { sequence: 1 } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  try {
    const order = await Order.create({
      orderNumber: counter.sequence,
      idempotencyKey,
      items: pricedOrder.items,
      discount,
      ...(request.body.discountType
        ? {
          discountType: request.body.discountType,
          discountName: request.body.discountName.trim(),
          discountIdNumber: request.body.discountIdNumber.trim(),
        }
        : {}),
      subtotal,
      total,
      vatRegistered,
      paymentMethod: request.body.paymentMethod,
      ...(cashReceived === undefined
        ? {}
        : { cashReceived, changeGiven: cashReceived - total }),
      status: "Pending",
      cashier: request.user._id,
    });
    return response.status(201).json({ order: serializeOrder(order) });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicateOrder = await Order.findOne({ idempotencyKey });
      if (duplicateOrder) return response.status(200).json({ order: serializeOrder(duplicateOrder) });
    }
    throw error;
  }
}
