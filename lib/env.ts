function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `[env] Missing required environment variable "${name}". Copy .env.example to .env.local and fill in real values.`
    );
  }
  return value;
}

export const env = {
  MONGODB_URI: () => required("MONGODB_URI"),

  NEXT_PUBLIC_FIREBASE_API_KEY: () => required("NEXT_PUBLIC_FIREBASE_API_KEY"),
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: () =>
    required("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN"),
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: () =>
    required("NEXT_PUBLIC_FIREBASE_PROJECT_ID"),
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: () =>
    required("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"),
  NEXT_PUBLIC_FIREBASE_MSG_SENDER_ID: () =>
    required("NEXT_PUBLIC_FIREBASE_MSG_SENDER_ID"),
  NEXT_PUBLIC_FIREBASE_APP_ID: () => required("NEXT_PUBLIC_FIREBASE_APP_ID"),

  FIREBASE_SERVICE_ACCOUNT: () => required("FIREBASE_SERVICE_ACCOUNT"),
};
