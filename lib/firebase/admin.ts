import {
  initializeApp,
  getApps,
  cert,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { env } from "@/lib/env";

function getAdminApp(): App {
  if (getApps().length) return getApps()[0];

  const raw = env.FIREBASE_SERVICE_ACCOUNT();
  let parsed: Record<string, string>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(
      "[env] FIREBASE_SERVICE_ACCOUNT is not valid JSON — check .env for a malformed service account blob."
    );
  }

  const serviceAccount: ServiceAccount = {
    projectId: parsed.project_id,
    clientEmail: parsed.client_email,
    privateKey: parsed.private_key?.replace(/\\n/g, "\n"),
  };

  return initializeApp({ credential: cert(serviceAccount) });
}

export async function verifyIdToken(token: string) {
  const app = getAdminApp();
  return getAuth(app).verifyIdToken(token);
}

export function adminAuth() {
  return getAuth(getAdminApp());
}
