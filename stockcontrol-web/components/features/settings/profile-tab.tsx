"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel, FieldGroup } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/features/auth/store/auth.store";

export function ProfileTab() {
  const user = useAuthStore((s) => s.user);

  if (!user) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Informacion personal</CardTitle>
        <CardDescription>
          Tu informacion de cuenta y rol en el sistema
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <FieldGroup>
          <div className="grid grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="profileName">Nombre completo</FieldLabel>
              <Input
                id="profileName"
                value={`${user.firstName} ${user.lastName}`}
                readOnly
                className="bg-muted"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="profileEmail">Email</FieldLabel>
              <Input
                id="profileEmail"
                value={user.email}
                readOnly
                className="bg-muted"
              />
            </Field>
          </div>
          <Field>
            <FieldLabel>Rol</FieldLabel>
            <div>
              <Badge variant={user.role === "ADMIN" ? "default" : "secondary"}>
                {user.role === "ADMIN" ? "Administrador" : "Empleado"}
              </Badge>
            </div>
          </Field>
        </FieldGroup>

        <Separator />

        <div className="space-y-2">
          <FieldLabel>Cambiar contrasena</FieldLabel>
          <p className="text-sm text-muted-foreground">
            Esta funcionalidad estara disponible proximamente.
          </p>
          <Button variant="outline" size="sm" disabled>
            Cambiar contrasena
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
