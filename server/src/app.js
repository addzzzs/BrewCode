import express from "express";
import healthRouter from "./routes/health.js";
import authRouter from "./routes/auth.js";
import userRouter from "./routes/users.js";
import categoryRouter from "./routes/categories.js";
import productRouter from "./routes/products.js";
import menuRouter from "./routes/menu.js";

const app = express();

app.use(express.json());
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/users", userRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/products", productRouter);
app.use("/api/menu", menuRouter);

export default app;
