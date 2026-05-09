# Manual de Testing AFIP/ARCA con Postman

## Requisitos previos

- Backend corriendo en `http://localhost:3001`
- Token JWT válido (obtener haciendo login)
- Credenciales AFIP subidas al sistema (certificado + clave privada)

---

## Paso 0 — Obtener token JWT

```
POST http://localhost:3001/api/auth/login
Content-Type: application/json

{
  "email": "admin@codiciadas.com",
  "password": "admin123"
}
```

Copiar el valor de `data.token` y usarlo como Bearer token en todos los requests siguientes.

**Header para todos los requests:**
```
Authorization: Bearer <TOKEN>
```

---

## Paso 1 — Verificar estado AFIP

```
GET http://localhost:3001/api/afip/status
```

**Respuesta esperada:**
```json
{
  "success": true,
  "data": {
    "mode": "HOMOLOGACION",
    "credentialsConfigured": true,
    "tokenStatus": "none",
    "pointsOfSale": 0,
    "activePointsOfSale": 0
  }
}
```

Verificar que `credentialsConfigured` sea `true`. Si es `false`, subir las credenciales primero (Paso 1b).

---

## Paso 1b — Subir credenciales (si no están configuradas)

```
POST http://localhost:3001/api/afip/credentials
Content-Type: application/json

{
  "certPem": "-----BEGIN CERTIFICATE-----\nMIIC...(contenido del .crt)...\n-----END CERTIFICATE-----",
  "keyPem": "-----BEGIN RSA PRIVATE KEY-----\nMIIE...(contenido del .key)...\n-----END RSA PRIVATE KEY-----"
}
```

> **Tip:** Para enviar el PEM en JSON, reemplazar los saltos de línea del archivo por `\n`.

---

## Paso 2 — Debug CMS (CLAVE para diagnóstico)

Este endpoint genera el TRA y el CMS **sin enviarlo a AFIP**. Permite inspeccionar qué se está generando.

```
POST http://localhost:3001/api/afip/debug-cms
```

**Respuesta esperada:**
```json
{
  "success": true,
  "data": {
    "environment": "HOMOLOGACION",
    "wsaaUrl": "https://wsaahomo.afip.gov.ar/ws/services/LoginCms?WSDL",
    "traXml": "<?xml version=\"1.0\" ...>...",
    "cmsBase64": "MIIHrwYJKoZI...(CMS firmado en base64)...",
    "cmsLength": 3456,
    "certInfo": {
      "subject": "CN=..., O=..., C=AR, serialNumber=CUIT ...",
      "issuer": "CN=AC Raíz ...",
      "serialNumber": "abcdef1234567890",
      "validFrom": "2024-01-01T...",
      "validTo": "2026-01-01T..."
    },
    "soapPayload": {
      "description": "Enviar este JSON como body al endpoint loginCms del WSDL",
      "in0": "MIIHrwYJKoZI...(mismo CMS base64)..."
    }
  }
}
```

### Qué verificar en la respuesta:

1. **`certInfo`** — Verificar que:
   - `subject` contiene el CUIT correcto
   - `validTo` no esté vencido
   - `serialNumber` NO sea vacío o "0"
   - `issuer` sea una AC de AFIP válida

2. **`traXml`** — Verificar que:
   - `generationTime` y `expirationTime` tienen formato ISO correcto
   - `<service>wsfe</service>` está presente
   - `uniqueId` es un número válido

3. **`cmsBase64`** — Verificar que:
   - Es un string largo (típicamente 2000-5000 chars)
   - Si es muy corto (< 500 chars) probablemente hay un error de firma

---

## Paso 3 — Probar autenticación WSAA

```
POST http://localhost:3001/api/afip/test-auth
```

**Si funciona:**
```json
{
  "success": true,
  "data": {
    "authenticated": true,
    "generationTime": "2026-04-19T...",
    "expirationTime": "2026-04-20T..."
  }
}
```

**Si falla (el error actual):**
```json
{
  "success": false,
  "error": "Error en LoginCms: javax.ejb.EJBException: java.lang.NumberFormatException: Zero length BigInteger",
  "code": "WSAA_LOGIN_ERROR"
}
```

---

## Paso 4 — Test manual del CMS contra WSAA (sin nuestro backend)

Si el Paso 3 falla, probar el CMS directamente contra WSAA usando Postman:

### 4a. Obtener el CMS del Paso 2

Copiar el valor de `data.soapPayload.in0` de la respuesta del Paso 2.

### 4b. Enviar directamente al WSAA

```
POST https://wsaahomo.afip.gov.ar/ws/services/LoginCms
Content-Type: text/xml; charset=utf-8
SOAPAction: ""

<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:wsaa="http://wsaa.view.sua.dvadac.desein.afip.gov">
  <soapenv:Body>
    <wsaa:loginCms>
      <wsaa:in0>PEGAR_CMS_BASE64_AQUI</wsaa:in0>
    </wsaa:loginCms>
  </soapenv:Body>
</soapenv:Envelope>
```

Reemplazar `PEGAR_CMS_BASE64_AQUI` con el CMS base64 del paso 2.

**Si funciona:** Recibirás un XML con `<token>` y `<sign>`.
**Si falla:** El error indicará exactamente qué campo del CMS es inválido.

---

## Paso 5 — Sincronizar puntos de venta

(Solo funciona si la autenticación del Paso 3 fue exitosa)

```
POST http://localhost:3001/api/afip/sync-points-of-sale
```

---

## Paso 6 — Emitir factura de prueba

(Solo funciona si hay puntos de venta sincronizados y una venta creada)

```
POST http://localhost:3001/api/afip/invoice
Content-Type: application/json

{
  "saleId": "<ID_DE_LA_VENTA>"
}
```

---

## Troubleshooting

### Error: "Zero length BigInteger"

**Causa:** El CMS (PKCS#7 SignedData) tiene un campo numérico vacío o malformado. Típicamente es el `serialNumber` del certificado dentro del `SignerInfo.issuerAndSerialNumber`.

**Cómo diagnosticar:**
1. Ejecutar Paso 2 (debug-cms)
2. Verificar `certInfo.serialNumber` — si es vacío o "0", el certificado tiene un problema
3. Copiar el `cmsBase64` y decodificarlo con un viewer ASN.1 online (ej: https://lapo.it/asn1js/) para inspeccionar la estructura

**Posibles soluciones:**
- Regenerar el certificado en ARCA (puede estar corrupto)
- Verificar que el .crt y el .key corresponden al mismo par
- Verificar que el certificado no esté vencido

### Error: "dh key too small"

**Causa:** OpenSSL 3 rechaza claves DH de 1024 bits que usa AFIP.

**Solución:** Configurar `OPENSSL_CONF` apuntando a un `openssl.cnf` con `SECLEVEL=1`.

### Error: "WSAA_CONNECTION_ERROR"

**Causa:** No se puede conectar al WSDL de AFIP.

**Solución:** Verificar conectividad a internet y que no haya firewall bloqueando `wsaahomo.afip.gov.ar`.

### Error: "Token no proporcionado" (401)

**Causa:** Falta el header `Authorization: Bearer <token>`.

**Solución:** Hacer login primero (Paso 0) y agregar el header.
