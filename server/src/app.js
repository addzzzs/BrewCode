import express from "express";
import { fileURLToPath } from "node:url";
import healthRouter from "./routes/health.js";
import authRouter from "./routes/auth.js";
import userRouter from "./routes/users.js";
import categoryRouter from "./routes/categories.js";
import productRouter from "./routes/products.js";
import menuRouter from "./routes/menu.js";
import settingsRouter from "./routes/settings.js";
import ordersRouter from "./routes/orders.js";
import reportsRouter from "./routes/reports.js";

const app = express();
const uploadsDirectory = fileURLToPath(new URL("../uploads/", import.meta.url));

app.use(express.json());
app.use("/api/uploads", express.static(uploadsDirectory, { dotfiles: "deny" }));
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/users", userRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/products", productRouter);
app.use("/api/menu", menuRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/reports", reportsRouter);

export default app;
