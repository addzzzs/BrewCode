import mongoose from "mongoose";

export default async function connectDB() {
  const { MONGODB_URI } = process.env;

  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not set. Configure it in the root .env file.");
  }

  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB");
}
