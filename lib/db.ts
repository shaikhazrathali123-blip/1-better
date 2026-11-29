import mongoose from "mongoose";
import { requireEnv } from "./env";
import { withDnsFallback } from "./dns-fallback";

/**
 * Cached Mongoose connection for serverless: one connection per warm
 * instance, survives dev hot reloads via globalThis.
 */
const g = globalThis as unknown as { _mongoose?: Promise<typeof mongoose> };

export function connectDb(): Promise<typeof mongoose> {
  if (!g._mongoose) {
    mongoose.set("strictQuery", true);
    const uri = requireEnv("MONGODB_URI");
    const connect = () =>
      mongoose.connect(uri, {
        dbName: process.env.MONGODB_DB || undefined,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 8000,
      });
    // Some networks break Node's SRV lookups for mongodb+srv:// (see lib/dns-fallback.ts).
    g._mongoose = withDnsFallback(connect).catch((err) => {
      g._mongoose = undefined; // retry next request
      throw err;
    });
  }
  return g._mongoose;
}
