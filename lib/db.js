import { MongoClient } from "mongodb";

// Reuse one client across hot reloads (dev) and warm serverless invocations (Vercel).
const globalForDb = globalThis;

function getClientPromise() {
  if (!globalForDb.__mongoClientPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not set");
    const client = new MongoClient(uri, { maxPoolSize: 10 });
    globalForDb.__mongoClientPromise = client.connect().catch((err) => {
      // Allow a retry on the next call instead of caching the failure.
      globalForDb.__mongoClientPromise = undefined;
      throw err;
    });
  }
  return globalForDb.__mongoClientPromise;
}

// Database name comes from MONGODB_DB, otherwise from the URI path.
export async function getDb() {
  const client = await getClientPromise();
  return client.db(process.env.MONGODB_DB || undefined);
}

let indexesReady;

// Create indexes once per server process (no-op if they already exist).
export async function ensureIndexes() {
  if (!indexesReady) {
    indexesReady = (async () => {
      const db = await getDb();
      await Promise.all([
        db.collection("admin_users").createIndex({ username: 1 }, { unique: true }),
        db
          .collection("settings")
          .createIndex({ setting_group: 1, setting_key: 1 }, { unique: true }),
        db.collection("enquiries").createIndex({ created_at: -1 }),
        db.collection("enquiries").createIndex({ id: 1 }, { unique: true }),
      ]);
    })().catch((err) => {
      indexesReady = undefined;
      throw err;
    });
  }
  return indexesReady;
}
