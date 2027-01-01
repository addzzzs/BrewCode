import mongoose from "mongoose";
import Order from "../models/Order.js";

const ACTIVE_STATUSES = ["Pending", "Preparing", "Ready"];
const NEXT_STATUS = {
  Pending: "Preparing",
  Preparing: "Ready",
  Ready: "Completed",
};
const QUEUE_FIELDS = [
  "_id",
  "orderNumber",
  "status",
  "createdAt",
  "items.name",
  "items.size",
  "items.temperature",
  "items.addOns.name",
  "items.quantity",
  "items.notes",
].join(" ");

function queueOrder(order) {
  return {
    id: order._id.toString(),
    orderNumber: order.orderNumber,
    status: order.status,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      name: item.name,
      size: item.size,
      temperature: item.temperature,
      addOns: item.addOns.map((addOn) => ({ name: addOn.name })),
      quantity: item.quantity,
      notes: item.notes,
    })),
  };
}

export async function listActiveOrders(_request, response) {
  const orders = await Order.find({
    status: { $in: ACTIVE_STATUSES },
    voidRequestStatus: { $ne: "Pending" },
  })
    .select(QUEUE_FIELDS)
    .sort({ createdAt: 1, _id: 1 });
  return response.json({ orders: orders.map(queueOrder) });
}

export async function updateOrderStatus(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid order id." });
  }

  const expectedStatus = request.body?.expectedStatus;
  const nextStatus = request.body?.status;
  if (NEXT_STATUS[expectedStatus] !== nextStatus) {
    return response.status(400).json({ message: "Status must advance one step in the order flow." });
  }

  const order = await Order.findOneAndUpdate(
    {
      _id: request.params.id,
      status: expectedStatus,
      voidRequestStatus: { $ne: "Pending" },
    },
    { $set: { status: nextStatus } },
    { returnDocument: "after", runValidators: true },
  ).select(QUEUE_FIELDS);
  if (order) return response.json({ order: queueOrder(order) });

  if (!(await Order.exists({ _id: request.params.id }))) {
    return response.status(404).json({ message: "Order not found." });
  }
  return response.status(409).json({
    message: "Order status changed or a void request is pending. Refresh the queue.",
  });
}
