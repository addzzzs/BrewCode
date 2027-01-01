import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { centavosToPesos } from "../utils/money.js";
import { topProductsStages } from "../utils/sales.js";

const NEW_PRODUCT_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function publicMenuProduct(product) {
  return {
    _id: product._id,
    name: product.name,
    category: product.category
      ? { _id: product.category._id, name: product.category.name }
      : null,
    sizes: product.sizes.map((size) => ({
      name: size.name,
      price: centavosToPesos(size.price),
    })),
    addOns: product.addOns.map((addOn) => ({
      name: addOn.name,
      price: centavosToPesos(addOn.price),
    })),
    temperatureOptions: product.temperatureOptions,
    isAvailable: product.isAvailable,
    createdAt: product.createdAt,
  };
}

export async function getPublicMenu(_request, response) {
  const now = new Date();
  const bestSellerStart = new Date(now.getTime() - NEW_PRODUCT_AGE_MS);
  const [products, bestSellingProducts] = await Promise.all([
    Product.find({ isArchived: false })
      .select("name category sizes addOns temperatureOptions isAvailable createdAt")
      .populate({ path: "category", select: "name" })
      .sort({ createdAt: -1 }),
    Order.aggregate([
      {
        $match: {
          status: { $ne: "Voided" },
          createdAt: { $gte: bestSellerStart, $lt: now },
        },
      },
      ...topProductsStages(),
    ]),
  ]);
  const publicProducts = products.map(publicMenuProduct);
  const publicProductsById = new Map(
    publicProducts.map((product) => [product._id.toString(), product]),
  );
  const bestSellers = bestSellingProducts
    .map((product) => publicProductsById.get(product.productId.toString()))
    .filter(Boolean)
    .slice(0, 5);
  const categoriesById = new Map();

  for (const product of publicProducts) {
    const categoryId = product.category?._id?.toString() || "uncategorized";
    if (!categoriesById.has(categoryId)) {
      categoriesById.set(categoryId, {
        _id: product.category?._id || null,
        name: product.category?.name || "Uncategorized",
        products: [],
      });
    }
    categoriesById.get(categoryId).products.push(product);
  }

  const newestAllowedDate = new Date(Date.now() - NEW_PRODUCT_AGE_MS);
  const newProducts = publicProducts.filter((product) => {
    const createdAt = new Date(product.createdAt);
    return createdAt >= newestAllowedDate && createdAt <= new Date();
  });

  return response.json({
    categories: [...categoriesById.values()],
    newProducts,
    bestSellers,
  });
}
