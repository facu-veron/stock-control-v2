"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuthStore } from "../store/auth.store";
import type { Role } from "@/features/employees/types/employees.types";

interface Props {
  role: Role;
  children: React.ReactNode;
}

export function RoleGuard({ role, children }: Props) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const isHydrated = useAuthStore((s) => s.isHydrated);

  useEffect(() => {
    if (isHydrated && user && user.role !== role) {
      router.replace("/dashboard");
    }
  }, [isHydrated, user, role, router]);

  if (!isHydrated || !user || user.role !== role) {
    return null;
  }

  return <>{children}</>;
}
