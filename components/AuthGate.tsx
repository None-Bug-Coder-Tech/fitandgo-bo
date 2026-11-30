"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { QueryLoading } from "./QueryState";

export default function AuthGate({ children }: { children: ReactNode }) {
  const { ready, authenticated } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && !authenticated) {
      router.replace("/login");
    }
  }, [ready, authenticated, router]);

  if (!ready) {
    return <QueryLoading message="Loading session…" />;
  }

  if (!authenticated) {
    return <QueryLoading message="Redirecting to sign-in…" />;
  }

  return <>{children}</>;
}
