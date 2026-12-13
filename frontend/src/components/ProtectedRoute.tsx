"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

interface Props {
  children: React.ReactNode;
  adminOnly?: boolean;
}

export default function ProtectedRoute({ children, adminOnly = false }: Props) {
  const { user, loading, isAdmin } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    } else if (!loading && adminOnly && !isAdmin) {
      router.replace("/");
    }
  }, [user, loading, adminOnly, isAdmin, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-gray-400 animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!user) return null;
  if (adminOnly && !isAdmin) return null;

  return <>{children}</>;
}
