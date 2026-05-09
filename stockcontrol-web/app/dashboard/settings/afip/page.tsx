"use client";

import { RoleGuard } from "@/features/auth/components/role-guard";
import { useAfip } from "@/features/afip/hooks/use-afip";
import { AfipStatusCard } from "@/components/features/afip/afip-status-card";
import { AfipCredentialsCard } from "@/components/features/afip/afip-credentials-card";
import { AfipAuthTestCard } from "@/components/features/afip/afip-auth-test-card";
import { AfipPointsOfSaleCard } from "@/components/features/afip/afip-points-of-sale-card";

export default function AfipSettingsPage() {
  const {
    status,
    credentials,
    pointsOfSale,
    isLoading,
    isUploading,
    isTesting,
    isSyncing,
    uploadCredentials,
    deleteCredentials,
    testAuth,
    syncPointsOfSale,
  } = useAfip();

  const credentialsConfigured = credentials?.configured ?? false;

  return (
    <RoleGuard role="ADMIN">
      <div className="flex flex-col gap-6 p-4 lg:p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">AFIP / ARCA</h1>
          <p className="text-sm text-muted-foreground">
            Configuración de facturación electrónica con ARCA (ex-AFIP)
          </p>
        </div>

        <AfipStatusCard status={status} isLoading={isLoading} />

        <AfipCredentialsCard
          credentials={credentials}
          isUploading={isUploading}
          onUpload={uploadCredentials}
          onDelete={deleteCredentials}
        />

        <AfipAuthTestCard
          credentialsConfigured={credentialsConfigured}
          isTesting={isTesting}
          onTest={testAuth}
        />

        <AfipPointsOfSaleCard
          pointsOfSale={pointsOfSale}
          credentialsConfigured={credentialsConfigured}
          isSyncing={isSyncing}
          onSync={syncPointsOfSale}
        />
      </div>
    </RoleGuard>
  );
}
