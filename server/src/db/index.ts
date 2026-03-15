import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI is not configured");
}

let hasConnected = false;

export const connectDatabase = async () => {
  if (hasConnected) {
    return mongoose.connection;
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 10_000,
  });

  hasConnected = true;
  console.log("✅ MongoDB connected");
  return mongoose.connection;
};

mongoose.connection.on("error", (error) => {
  console.error("MongoDB error:", error);
});
