import mongoose from "mongoose";
import Order from "../models/Order.js";

const VOIDABLE_STATUSES = ["Pending", "Preparing", "Ready", "Completed"];
const CASHIER_ORDER_FIELDS = [
  "_id",
  "orderNumber",
  "status",
  "createdAt",
  "voidReason",
  "voidRequestStatus",
  "voidRequestedAt",
].join(" ");
const ADMIN_REQUEST_FIELDS = [
  "_id",
  "orderNumber",
  "status",
  "voidReason",
  "voidRequestStatus",
  "voidRequestedAt",
].join(" ");

function serializeVoidRequest(order) {
  return {
    id: order._id.toString(),
    orderNumber: order.orderNumber,
    status: order.status,
    reason: order.voidReason,
    requestStatus: order.voidRequestStatus,
    requestedAt: order.voidRequestedAt,
  };
}

function validOrderId(id) {
  return mongoose.isValidObjectId(id);
}

export async function listCashierOrders(request, response) {
  const orders = await Order.find({ cashier: request.user._id })
    .select(CASHIER_ORDER_FIELDS)
    .sort({ createdAt: -1, _id: -1 })
    .limit(50);
  return response.json({ orders: orders.map(serializeVoidRequest) });
}

export async function requestOrderVoid(request, response) {
  if (!validOrderId(request.params.id)) {
    return response.status(400).json({ message: "Invalid order id." });
  }

  const reason = typeof request.body?.reason === "string"
    ? request.body.reason.trim()
    : "";
  const expectedStatus = request.body?.expectedStatus;
  if (!reason || reason.length > 500) {
    return response.status(400).json({ message: "A void reason is required and must be 500 characters or fewer." });
  }
  if (!VOIDABLE_STATUSES.includes(expectedStatus)) {
    return response.status(400).json({ message: "The order status cannot be voided." });
  }

  const order = await Order.findOneAndUpdate(
    {
      _id: request.params.id,
      cashier: request.user._id,
      status: expectedStatus,
      voidRequestStatus: { $ne: "Pending" },
    },
    {
      $set: {
        voidReason: reason,
        voidRequestStatus: "Pending",
        voidRequestedBy: request.user._id,
        voidRequestedAt: new Date(),
        voidReviewedBy: null,
        voidReviewedAt: null,
      },
    },
    { returnDocument: "after", runValidators: true },
  ).select(CASHIER_ORDER_FIELDS);
  if (order) return response.status(201).json({ order: serializeVoidRequest(order) });

  if (!(await Order.exists({ _id: request.params.id, cashier: request.user._id }))) {
    return response.status(404).json({ message: "Order not found." });
  }
  return response.status(409).json({
    message: "Order changed or a void request is already pending. Refresh your orders.",
  });
}

export async function listPendingVoidRequests(_request, response) {
  const orders = await Order.find({ voidRequestStatus: "Pending" })
    .select(ADMIN_REQUEST_FIELDS)
    .sort({ voidRequestedAt: 1, _id: 1 });
  return response.json({ requests: orders.map(serializeVoidRequest) });
}

export async function reviewOrderVoid(request, response) {
  if (!validOrderId(request.params.id)) {
    return response.status(400).json({ message: "Invalid order id." });
  }
  if (!["approve", "reject"].includes(request.body?.decision)) {
    return response.status(400).json({ message: "Decision must be approve or reject." });
  }

  const approved = request.body.decision === "approve";
  const order = await Order.findOneAndUpdate(
    { _id: request.params.id, voidRequestStatus: "Pending" },
    {
      $set: {
        voidRequestStatus: approved ? "Approved" : "Rejected",
        voidReviewedBy: request.user._id,
        voidReviewedAt: new Date(),
        ...(approved ? { status: "Voided" } : {}),
      },
    },
    { returnDocument: "after", runValidators: true },
  ).select(ADMIN_REQUEST_FIELDS);
  if (order) return response.json({ order: serializeVoidRequest(order) });

  if (!(await Order.exists({ _id: request.params.id }))) {
    return response.status(404).json({ message: "Order not found." });
  }
  return response.status(409).json({
    message: "This void request has already been reviewed or is no longer pending.",
  });
}
