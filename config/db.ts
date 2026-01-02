import mongoose from "mongoose";
import dotenv from "dotenv";
import { promises } from "node:dns";

dotenv.config();

const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(process.env.MONGO_URI as string);
  } catch (error) {
    console.log("mongoDb connection error: ", error);
  }

};


export default connectDB
