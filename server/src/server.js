import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import app from "./app.js";
import connectDB from "./config/db.js";
import { getVatRegistered } from "./config/tax.js";

dotenv.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

async function startServer() {
  getVatRegistered();
  await connectDB();

  const port = Number(process.env.PORT) || 5000;
  app.listen(port, () => {
    console.log(`Brew Code API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start the API server:", error.message);
  process.exitCode = 1;
});
