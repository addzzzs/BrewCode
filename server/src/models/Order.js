import mongoose from "mongoose";

const addOnSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const orderItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    size: { type: String, required: true, trim: true },
    temperature: { type: String, enum: ["hot", "iced"], required: true },
    addOns: { type: [addOnSchema], default: [] },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    eligibleQuantity: { type: Number, required: true, default: 0, min: 0 },
    discountedUnitPrice: { type: Number, required: true, min: 0 },
    discount: { type: Number, required: true, default: 0, min: 0 },
    notes: { type: String, default: "", maxlength: 500 },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: Number, required: true, unique: true, min: 1 },
    idempotencyKey: { type: String, required: true, unique: true, select: false },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: "An order must contain at least one item.",
      },
    },
    discount: { type: Number, required: true, default: 0, min: 0 },
    discountType: { type: String, enum: ["senior", "pwd"] },
    discountName: { type: String, trim: true, select: false },
    discountIdNumber: { type: String, trim: true, select: false },
    subtotal: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    vatRegistered: { type: Boolean, required: true },
    paymentMethod: { type: String, enum: ["cash", "gcash", "maya"], required: true },
    cashReceived: { type: Number, min: 0 },
    changeGiven: { type: Number, min: 0 },
    status: {
      type: String,
      enum: ["Pending", "Preparing", "Ready", "Completed", "Voided"],
      default: "Pending",
      required: true,
    },
    voidReason: { type: String, default: "" },
    voidRequestStatus: { type: String, enum: ["Pending", "Approved", "Rejected"] },
    voidRequestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      select: false,
    },
    voidRequestedAt: { type: Date },
    voidReviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      select: false,
    },
    voidReviewedAt: { type: Date },
    cashier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model("Order", orderSchema);
