"use client";

import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Zap } from "lucide-react";

interface Props {
  credentialsConfigured: boolean;
  isTesting: boolean;
  onTest: () => Promise<unknown>;
}

export function AfipAuthTestCard({ credentialsConfigured, isTesting, onTest }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Probar autenticación</CardTitle>
        <CardDescription>
          Verifica que las credenciales funcionan correctamente conectándose al WSAA de ARCA
        </CardDescription>
      </CardHeader>
      <div className="px-6 pb-6">
        {!credentialsConfigured ? (
          <p className="text-sm text-muted-foreground">
            Configure las credenciales primero para poder probar la autenticación.
          </p>
        ) : (
          <div className="flex items-center gap-3">
            <Button onClick={onTest} disabled={isTesting} variant="outline">
              {isTesting ? <Spinner className="mr-2" /> : <Zap className="size-4 mr-2" />}
              Probar conexión
            </Button>
            <p className="text-xs text-muted-foreground">
              Se conectará al WSAA y solicitará un token de acceso
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}
