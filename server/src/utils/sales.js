export function topProductsStages(limit) {
  const stages = [
    { $unwind: "$items" },
    {
      $group: {
        _id: {
          productId: "$items.productId",
          name: "$items.name",
        },
        quantity: { $sum: "$items.quantity" },
        sales: {
          $sum: {
            $subtract: [
              { $multiply: ["$items.unitPrice", "$items.quantity"] },
              { $ifNull: ["$items.discount", 0] },
            ],
          },
        },
      },
    },
    { $sort: { quantity: -1, sales: -1, "_id.name": 1 } },
  ];
  if (limit !== undefined) stages.push({ $limit: limit });
  stages.push({
    $project: {
      _id: 0,
      productId: "$_id.productId",
      name: "$_id.name",
      quantity: 1,
      sales: 1,
    },
  });
  return stages;
}
