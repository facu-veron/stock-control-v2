"use client";

import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  Tag,
  Users,
  Truck,
  UserCog,
  ShoppingCart,
  Settings,
  FileText,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { NavMain } from "./nav-main";
import { NavSecondary } from "./nav-secondary";
import { NavUser } from "./nav-user";
import { useAuthStore } from "@/features/auth/store/auth.store";

import type { LucideIcon } from "lucide-react";
import type { Role } from "@/features/employees/types/employees.types";

interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  adminOnly?: boolean;
}

const navMain: NavItem[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Ventas", url: "/dashboard/sales", icon: ShoppingCart },
  { title: "Productos", url: "/dashboard/products", icon: Package },
  { title: "Categorías", url: "/dashboard/categories", icon: Tag },
  { title: "Clientes", url: "/dashboard/customers", icon: Users },
  { title: "Proveedores", url: "/dashboard/suppliers", icon: Truck },
  { title: "Empleados", url: "/dashboard/employees", icon: UserCog, adminOnly: true },
];

const navSecondary: NavItem[] = [
  { title: "AFIP / ARCA", url: "/dashboard/settings/afip", icon: FileText, adminOnly: true },
  { title: "Configuración", url: "/dashboard/settings", icon: Settings },
];

function filterByRole(items: NavItem[], role?: Role) {
  return items.filter((i) => !i.adminOnly || role === "ADMIN");
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const user = useAuthStore((s) => s.user);

  const navUser = user
    ? {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        avatar: "",
      }
    : { name: "Usuario", email: "", avatar: "" };

  return (
    <Sidebar collapsible="none" className="h-auto border-r" {...props}>
      <SidebarHeader className="border-b">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <Link href="/dashboard">
                <Package className="size-5!" />
                <span className="text-base font-semibold">Stock Control</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={filterByRole(navMain, user?.role)} />
        <NavSecondary items={filterByRole(navSecondary, user?.role)} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={navUser} />
      </SidebarFooter>
    </Sidebar>
  );
}
