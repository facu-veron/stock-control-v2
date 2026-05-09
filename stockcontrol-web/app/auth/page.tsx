import { type Metadata } from "next";
import { UserAuthForm } from "@/components/features/authentication/user-auth-form";

export const metadata: Metadata = {
  title: "Iniciar sesión — Stock Control",
};

export default function AuthPage() {
  return (
    <div className="min-h-svh flex items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">Stock Control</h1>
            <p className="text-sm text-muted-foreground">
              Ingresá tus credenciales para continuar
            </p>
          </div>
          <UserAuthForm />
        </div>
      </div>
    </div>
  );
}
