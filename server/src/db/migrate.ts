import mongoose from "mongoose";
import { TaskModel } from "../models/Task";
import { connectDatabase } from "./index";

const prepareDatabase = async () => {
  await connectDatabase();
  await TaskModel.createCollection();
  await TaskModel.syncIndexes();
  console.log("✅ MongoDB schema/indexes ready");
};

prepareDatabase()
  .catch((error) => {
    console.error("❌ Database preparation failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
