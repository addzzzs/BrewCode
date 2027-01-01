import Order from "../models/Order.js";
import { getManilaReportRange } from "../utils/manilaDates.js";
import { topProductsStages } from "../utils/sales.js";

export async function getSalesReport(request, response) {
  const { period, date } = request.query;
  const range = getManilaReportRange(period, date);
  if (range.error) return response.status(400).json({ message: range.error });

  const [report] = await Order.aggregate([
    {
      $match: {
        status: { $ne: "Voided" },
        createdAt: { $gte: range.start, $lt: range.end },
      },
    },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalSales: { $sum: "$total" },
              orderCount: { $sum: 1 },
            },
          },
        ],
        products: topProductsStages(10),
      },
    },
  ]);
  const summary = report?.summary[0] || { totalSales: 0, orderCount: 0 };

  return response.json({
    period,
    range: { start: range.start, end: range.end },
    totalSales: summary.totalSales,
    orderCount: summary.orderCount,
    topProducts: report?.products || [],
  });
}
