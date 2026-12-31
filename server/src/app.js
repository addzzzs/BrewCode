import express from "express";
import healthRouter from "./routes/health.js";
import authRouter from "./routes/auth.js";
import userRouter from "./routes/users.js";

const app = express();

app.use(express.json());
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/users", userRouter);

export default app;
