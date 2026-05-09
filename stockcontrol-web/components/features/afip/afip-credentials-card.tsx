"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { AfipCredentialInfo } from "@/features/afip/types/afip.types";
import { Upload, Trash2, FileKey, CheckCircle2 } from "lucide-react";

interface Props {
  credentials: AfipCredentialInfo | null;
  isUploading: boolean;
  onUpload: (certPem: string, keyPem: string) => Promise<void>;
  onDelete: () => Promise<void>;
}

export function AfipCredentialsCard({ credentials, isUploading, onUpload, onDelete }: Props) {
  const [certContent, setCertContent] = useState("");
  const [keyContent, setKeyContent] = useState("");
  const certInputRef = useRef<HTMLInputElement>(null);
  const keyInputRef = useRef<HTMLInputElement>(null);

  function handleFileRead(
    event: React.ChangeEvent<HTMLInputElement>,
    setter: (content: string) => void,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setter(content);
    };
    reader.readAsText(file);
  }

  async function handleSubmit() {
    if (!certContent || !keyContent) return;
    await onUpload(certContent, keyContent);
    setCertContent("");
    setKeyContent("");
    if (certInputRef.current) certInputRef.current.value = "";
    if (keyInputRef.current) keyInputRef.current.value = "";
  }

  const isConfigured = credentials?.configured;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Certificado y clave privada</CardTitle>
        <CardDescription>
          Suba el certificado (.crt / .pem) y la clave privada (.key) generados para su CUIT en ARCA
        </CardDescription>
      </CardHeader>
      <div className="px-6 pb-6">
        {isConfigured && (
          <>
            <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900 dark:bg-green-950/30">
              <CheckCircle2 className="size-4 text-green-600 dark:text-green-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-800 dark:text-green-300">
                  Credenciales configuradas
                </p>
                {credentials?.updatedAt && (
                  <p className="text-xs text-green-600 dark:text-green-400">
                    Última actualización: {new Date(credentials.updatedAt).toLocaleDateString("es-AR")}
                  </p>
                )}
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                    <Trash2 className="size-4 mr-1" />
                    Eliminar
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Eliminar credenciales AFIP</AlertDialogTitle>
                    <AlertDialogDescription>
                      Esto eliminará el certificado y la clave privada. No podrá emitir facturas
                      electrónicas hasta configurar nuevas credenciales.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={onDelete} className="bg-red-600 hover:bg-red-700">
                      Eliminar
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
            <Separator className="my-4" />
            <p className="text-sm text-muted-foreground mb-3">
              Para actualizar las credenciales, suba los nuevos archivos:
            </p>
          </>
        )}

        <div className="space-y-3">
          <div>
            <label className="text-sm font-medium mb-1 block">
              Certificado (.crt / .pem)
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={certInputRef}
                type="file"
                accept=".crt,.pem,.cer"
                onChange={(e) => handleFileRead(e, setCertContent)}
                className="text-sm file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
              />
              {certContent && <FileKey className="size-4 text-green-600" />}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-1 block">
              Clave privada (.key)
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={keyInputRef}
                type="file"
                accept=".key,.pem"
                onChange={(e) => handleFileRead(e, setKeyContent)}
                className="text-sm file:mr-2 file:rounded-md file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-sm file:font-medium"
              />
              {keyContent && <FileKey className="size-4 text-green-600" />}
            </div>
          </div>

          <Button
            onClick={handleSubmit}
            disabled={!certContent || !keyContent || isUploading}
            className="mt-2"
          >
            {isUploading ? <Spinner className="mr-2" /> : <Upload className="size-4 mr-2" />}
            {isConfigured ? "Actualizar credenciales" : "Subir credenciales"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
