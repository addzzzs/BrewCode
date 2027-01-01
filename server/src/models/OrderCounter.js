import mongoose from "mongoose";

const orderCounterSchema = new mongoose.Schema({
  _id: { type: String, default: "orders" },
  sequence: { type: Number, required: true, default: 0 },
});

export default mongoose.model("OrderCounter", orderCounterSchema);
