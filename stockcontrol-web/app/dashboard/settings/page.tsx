"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileTab } from "@/components/features/settings/profile-tab";
import { AppearanceTab } from "@/components/features/settings/appearance-tab";
import { GeneralTab } from "@/components/features/settings/general-tab";
import { useAuthStore } from "@/features/auth/store/auth.store";

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";

  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configuracion</h1>
        <p className="text-sm text-muted-foreground">
          Gestiona tu perfil, apariencia y preferencias del sistema
        </p>
      </div>

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList>
          <TabsTrigger value="profile">Perfil</TabsTrigger>
          <TabsTrigger value="appearance">Apariencia</TabsTrigger>
          {isAdmin && <TabsTrigger value="general">Sistema</TabsTrigger>}
        </TabsList>

        <TabsContent value="profile">
          <ProfileTab />
        </TabsContent>

        <TabsContent value="appearance">
          <AppearanceTab />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="general">
            <GeneralTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
