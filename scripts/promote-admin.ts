import "dotenv/config";
import mongoose from "mongoose";
import { User } from "../models/User";

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is not set — copy .env.example to .env.local first");
}

const email = process.argv[2];
if (!email) {
  console.error("Usage: npm run promote-admin -- <email>");
  process.exit(1);
}

async function main() {
  await mongoose.connect(MONGODB_URI as string);
  console.log("Connected to MongoDB");

  const target = await User.findOne({ email });
  if (!target) {
    throw new Error(`No user found with email "${email}". They must sign in at least once first.`);
  }

  // Enforce a single admin account: demote anyone else currently holding it.
  const demoted = await User.updateMany(
    { role: "hub_operator", _id: { $ne: target._id } },
    { $set: { role: "buyer" } }
  );
  if (demoted.modifiedCount > 0) {
    console.log(`Demoted ${demoted.modifiedCount} previous admin account(s) to buyer`);
  }

  target.role = "hub_operator";
  await target.save();
  console.log(`${email} is now the admin`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
