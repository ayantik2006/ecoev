import { connectToDatabase } from "@/lib/mongodb";
import { Notification } from "@/models/Notification";
import { User } from "@/models/User";

export type NotificationType =
  | "order_placed"
  | "order_confirmed"
  | "order_out_for_delivery"
  | "order_delivered"
  | "order_cancelled"
  | "buyback_submitted"
  | "buyback_quoted"
  | "buyback_pickup_scheduled"
  | "buyback_graded"
  | "buyback_listed"
  | "chat_message";

export type Role = "buyer" | "seller" | "hub_operator";

interface NotificationInput {
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  relatedId?: string;
}

// Every trigger point creates a notification for one or more recipients right
// after its own write succeeds. Failures here must never take down the
// triggering request, so callers should not await this in a way that fails
// the parent response — errors are swallowed and logged instead.
async function insertMany(userIds: string[], input: NotificationInput) {
  if (userIds.length === 0) return;
  try {
    await connectToDatabase();
    await Notification.insertMany(
      userIds.map((userId) => ({ userId, ...input }))
    );
  } catch (err) {
    console.error("Failed to create notification(s):", err);
  }
}

export async function notifyUser(userId: string, input: NotificationInput) {
  await insertMany([userId], input);
}

export async function notifyUsers(userIds: string[], input: NotificationInput) {
  await insertMany(userIds, input);
}

// Broadcasts to every user with a given role — used for admin (hub_operator)
// notifications, since there's no single "admin" account.
export async function notifyRole(role: Role, input: NotificationInput) {
  await connectToDatabase();
  const users = await User.find({ role }).select("_id").lean();
  await insertMany(
    users.map((u) => String(u._id)),
    input
  );
}
