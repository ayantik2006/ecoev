"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase/client";

export type Role = "buyer" | "seller" | "hub_operator";

export interface AppUser {
  _id: string;
  firebaseUid: string;
  email: string;
  name: string;
  role: Role;
  phone: string;
  address: string;
  avatarUrl: string;
}

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: AppUser | null;
  loading: boolean;
  needsRoleSelection: boolean;
  signInWithGoogle: () => Promise<void>;
  completeSignup: (role: Role) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<AppUser, "name" | "phone" | "address" | "avatarUrl">>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const ROLE_REQUIRED = "ROLE_REQUIRED";

async function syncProfile(user: FirebaseUser, role?: Role) {
  const token = await user.getIdToken();
  const res = await fetch("/api/users/sync", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ role, name: user.displayName }),
  });
  if (res.status === 400) {
    throw new Error(ROLE_REQUIRED);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? "Failed to sync user profile");
  }
  const data = await res.json();
  return data.user as AppUser;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsRoleSelection, setNeedsRoleSelection] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const appUser = await syncProfile(user);
          setProfile(appUser);
          setNeedsRoleSelection(false);
        } catch (err) {
          setProfile(null);
          setNeedsRoleSelection(err instanceof Error && err.message === ROLE_REQUIRED);
        }
      } else {
        setProfile(null);
        setNeedsRoleSelection(false);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  async function signInWithGoogle() {
    const cred = await signInWithPopup(auth, googleProvider);
    setFirebaseUser(cred.user);
    try {
      const appUser = await syncProfile(cred.user);
      setProfile(appUser);
      setNeedsRoleSelection(false);
    } catch (err) {
      if (err instanceof Error && err.message === ROLE_REQUIRED) {
        setNeedsRoleSelection(true);
      } else {
        throw err;
      }
    }
  }

  async function completeSignup(role: Role) {
    if (!firebaseUser) throw new Error("Not signed in");
    const appUser = await syncProfile(firebaseUser, role);
    setProfile(appUser);
    setNeedsRoleSelection(false);
  }

  async function signOut() {
    await firebaseSignOut(auth);
    setFirebaseUser(null);
    setProfile(null);
    setNeedsRoleSelection(false);
  }

  async function updateProfile(
    patch: Partial<Pick<AppUser, "name" | "phone" | "address" | "avatarUrl">>
  ) {
    if (!firebaseUser) throw new Error("Not signed in");
    const token = await firebaseUser.getIdToken();
    const res = await fetch("/api/users/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(patch),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Failed to update profile");
    setProfile(data.user as AppUser);
  }

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        needsRoleSelection,
        signInWithGoogle,
        completeSignup,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
