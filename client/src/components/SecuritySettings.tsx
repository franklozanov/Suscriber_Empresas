import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Lock, Smartphone, Key, Shield } from "lucide-react";
import { useState } from "react";

export function SecuritySettings() {
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Cambiar Contraseña
          </CardTitle>
          <CardDescription>
            Actualiza tu contraseña regularmente para mayor seguridad
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current-password">Contraseña Actual</Label>
            <Input
              id="current-password"
              type="password"
              data-testid="input-current-password"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-password">Nueva Contraseña</Label>
            <Input
              id="new-password"
              type="password"
              data-testid="input-new-password"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirmar Nueva Contraseña</Label>
            <Input
              id="confirm-password"
              type="password"
              data-testid="input-confirm-password"
            />
          </div>

          <Button className="w-full" data-testid="button-update-password">
            Actualizar Contraseña
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5" />
            Verificación en Dos Pasos (2FA)
          </CardTitle>
          <CardDescription>
            Agrega una capa adicional de seguridad a tu cuenta
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="two-factor">Autenticación de Dos Factores</Label>
              <p className="text-sm text-muted-foreground">
                Requiere un código adicional al iniciar sesión
              </p>
            </div>
            <Switch
              id="two-factor"
              checked={twoFactorEnabled}
              onCheckedChange={setTwoFactorEnabled}
              data-testid="switch-two-factor"
            />
          </div>

          {twoFactorEnabled && (
            <div className="p-4 rounded-lg bg-muted space-y-3">
              <p className="text-sm font-medium">Configurar Aplicación de Autenticación</p>
              <ol className="text-sm text-muted-foreground space-y-2">
                <li>1. Descarga una app de autenticación (Google Authenticator, Authy)</li>
                <li>2. Escanea el código QR que aparecerá</li>
                <li>3. Ingresa el código de 6 dígitos generado</li>
              </ol>
              <Button variant="outline" className="w-full" data-testid="button-setup-2fa">
                Configurar Ahora
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Sesiones Activas
          </CardTitle>
          <CardDescription>
            Gestiona los dispositivos donde has iniciado sesión
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-lg border">
              <div>
                <p className="font-medium">Navegador Actual</p>
                <p className="text-sm text-muted-foreground">Chrome en Windows • Bogotá, Colombia</p>
              </div>
              <span className="text-xs text-chart-2">Activo</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border">
              <div>
                <p className="font-medium">Móvil Android</p>
                <p className="text-sm text-muted-foreground">Última actividad: hace 2 días</p>
              </div>
              <Button variant="outline" size="sm" data-testid="button-revoke-session">
                Revocar
              </Button>
            </div>
          </div>

          <Button variant="destructive" className="w-full" data-testid="button-close-all-sessions">
            Cerrar Todas las Sesiones
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Zona de Peligro
          </CardTitle>
          <CardDescription>
            Acciones irreversibles en tu cuenta
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-lg border-destructive/50 border bg-destructive/5">
            <h4 className="font-semibold mb-2">Eliminar Cuenta</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Una vez eliminada, toda tu información será permanentemente borrada y no podrá recuperarse.
            </p>
            <Button variant="destructive" data-testid="button-delete-account">
              Eliminar Cuenta Permanentemente
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
