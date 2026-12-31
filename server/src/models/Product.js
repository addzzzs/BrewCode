import mongoose from "mongoose";

const pricedOptionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    sizes: {
      type: [pricedOptionSchema],
      validate: {
        validator: (sizes) => sizes.length > 0,
        message: "At least one size is required.",
      },
    },
    addOns: { type: [pricedOptionSchema], default: [] },
    temperatureOptions: {
      type: [{ type: String, enum: ["hot", "iced"] }],
      default: ["hot", "iced"],
    },
    isAvailable: { type: Boolean, default: true },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Product", productSchema);
