import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Settings, Save, Building2, Mail, Bell, Globe } from "lucide-react";

interface SystemConfigValue {
  key: string;
  value: string;
  description?: string;
  updatedAt: string;
}

const CONFIG_KEYS = {
  CONSECUTIVE_DIGITS: 'consecutive_digits',
  NOTIFICATIONS_ENABLED: 'notifications_enabled',
  NOTIFICATION_DAYS_BEFORE: 'notification_days_before',
  COMPANY_NAME: 'company_name',
  COMPANY_NIT: 'company_nit',
  COMPANY_ADDRESS: 'company_address',
  COMPANY_PHONE: 'company_phone',
  COMPANY_EMAIL: 'company_email',
  SMTP_HOST: 'smtp_host',
  SMTP_PORT: 'smtp_port',
  SMTP_USER: 'smtp_user',
  SMTP_PASSWORD: 'smtp_password',
  SMTP_FROM_NAME: 'smtp_from_name',
  SMTP_FROM_EMAIL: 'smtp_from_email',
  TIMEZONE: 'timezone',
  CURRENCY: 'currency',
  TAX_RATE: 'tax_rate',
};

export default function SystemConfigPage() {
  const { toast } = useToast();
  
  const [consecutiveDigits, setConsecutiveDigits] = useState<number>(4);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);
  const [notificationDaysBefore, setNotificationDaysBefore] = useState<number>(3);
  
  const [companyName, setCompanyName] = useState("");
  const [companyNit, setCompanyNit] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [smtpFromName, setSmtpFromName] = useState("");
  const [smtpFromEmail, setSmtpFromEmail] = useState("");
  
  const [timezone, setTimezone] = useState("America/Bogota");
  const [currency, setCurrency] = useState("COP");
  const [taxRate, setTaxRate] = useState("19");

  const { data: configs = [], isLoading } = useQuery<SystemConfigValue[]>({
    queryKey: ["/api/system-config/all"],
  });

  useEffect(() => {
    if (configs.length > 0) {
      configs.forEach(config => {
        switch (config.key) {
          case CONFIG_KEYS.CONSECUTIVE_DIGITS:
            setConsecutiveDigits(parseInt(config.value));
            break;
          case CONFIG_KEYS.NOTIFICATIONS_ENABLED:
            setNotificationsEnabled(config.value === 'true');
            break;
          case CONFIG_KEYS.NOTIFICATION_DAYS_BEFORE:
            setNotificationDaysBefore(parseInt(config.value));
            break;
          case CONFIG_KEYS.COMPANY_NAME:
            setCompanyName(config.value);
            break;
          case CONFIG_KEYS.COMPANY_NIT:
            setCompanyNit(config.value);
            break;
          case CONFIG_KEYS.COMPANY_ADDRESS:
            setCompanyAddress(config.value);
            break;
          case CONFIG_KEYS.COMPANY_PHONE:
            setCompanyPhone(config.value);
            break;
          case CONFIG_KEYS.COMPANY_EMAIL:
            setCompanyEmail(config.value);
            break;
          case CONFIG_KEYS.SMTP_HOST:
            setSmtpHost(config.value);
            break;
          case CONFIG_KEYS.SMTP_PORT:
            setSmtpPort(config.value);
            break;
          case CONFIG_KEYS.SMTP_USER:
            setSmtpUser(config.value);
            break;
          case CONFIG_KEYS.SMTP_PASSWORD:
            setSmtpPassword(config.value);
            break;
          case CONFIG_KEYS.SMTP_FROM_NAME:
            setSmtpFromName(config.value);
            break;
          case CONFIG_KEYS.SMTP_FROM_EMAIL:
            setSmtpFromEmail(config.value);
            break;
          case CONFIG_KEYS.TIMEZONE:
            setTimezone(config.value);
            break;
          case CONFIG_KEYS.CURRENCY:
            setCurrency(config.value);
            break;
          case CONFIG_KEYS.TAX_RATE:
            setTaxRate(config.value);
            break;
        }
      });
    }
  }, [configs]);

  const updateConfigMutation = useMutation({
    mutationFn: async (updates: { key: string; value: string }[]) => {
      const promises = updates.map(update =>
        apiRequest("PATCH", `/api/system-config/${update.key}`, { value: update.value })
      );
      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/system-config/all"] });
      toast({
        title: "Configuración actualizada",
        description: "Los cambios han sido guardados exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar la configuración",
        variant: "destructive",
      });
    },
  });

  const handleSaveConsecutive = () => {
    updateConfigMutation.mutate([
      { key: CONFIG_KEYS.CONSECUTIVE_DIGITS, value: consecutiveDigits.toString() }
    ]);
  };

  const handleSaveNotifications = () => {
    updateConfigMutation.mutate([
      { key: CONFIG_KEYS.NOTIFICATIONS_ENABLED, value: notificationsEnabled.toString() },
      { key: CONFIG_KEYS.NOTIFICATION_DAYS_BEFORE, value: notificationDaysBefore.toString() }
    ]);
  };

  const handleSaveCompany = () => {
    updateConfigMutation.mutate([
      { key: CONFIG_KEYS.COMPANY_NAME, value: companyName },
      { key: CONFIG_KEYS.COMPANY_NIT, value: companyNit },
      { key: CONFIG_KEYS.COMPANY_ADDRESS, value: companyAddress },
      { key: CONFIG_KEYS.COMPANY_PHONE, value: companyPhone },
      { key: CONFIG_KEYS.COMPANY_EMAIL, value: companyEmail },
    ]);
  };

  const handleSaveSmtp = () => {
    updateConfigMutation.mutate([
      { key: CONFIG_KEYS.SMTP_HOST, value: smtpHost },
      { key: CONFIG_KEYS.SMTP_PORT, value: smtpPort },
      { key: CONFIG_KEYS.SMTP_USER, value: smtpUser },
      { key: CONFIG_KEYS.SMTP_PASSWORD, value: smtpPassword },
      { key: CONFIG_KEYS.SMTP_FROM_NAME, value: smtpFromName },
      { key: CONFIG_KEYS.SMTP_FROM_EMAIL, value: smtpFromEmail },
    ]);
  };

  const handleSaveGeneral = () => {
    updateConfigMutation.mutate([
      { key: CONFIG_KEYS.TIMEZONE, value: timezone },
      { key: CONFIG_KEYS.CURRENCY, value: currency },
      { key: CONFIG_KEYS.TAX_RATE, value: taxRate },
    ]);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Cargando configuración...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Settings className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Configuración del Sistema</h1>
              <p className="text-muted-foreground">
                Administra la configuración global del sistema
              </p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-5 mb-6">
            <TabsTrigger value="general" data-testid="tab-general">
              <Globe className="h-4 w-4 mr-2" />
              General
            </TabsTrigger>
            <TabsTrigger value="company" data-testid="tab-company">
              <Building2 className="h-4 w-4 mr-2" />
              Empresa
            </TabsTrigger>
            <TabsTrigger value="notifications" data-testid="tab-notifications">
              <Bell className="h-4 w-4 mr-2" />
              Notificaciones
            </TabsTrigger>
            <TabsTrigger value="smtp" data-testid="tab-smtp">
              <Mail className="h-4 w-4 mr-2" />
              Email SMTP
            </TabsTrigger>
            <TabsTrigger value="consecutive" data-testid="tab-consecutive">
              <Settings className="h-4 w-4 mr-2" />
              Consecutivos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>Configuración General</CardTitle>
                <CardDescription>
                  Ajustes generales del sistema
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="timezone">Zona Horaria</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger id="timezone" data-testid="select-timezone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="America/Bogota">América/Bogotá (GMT-5)</SelectItem>
                      <SelectItem value="America/New_York">América/Nueva York (GMT-5)</SelectItem>
                      <SelectItem value="America/Los_Angeles">América/Los Ángeles (GMT-8)</SelectItem>
                      <SelectItem value="Europe/Madrid">Europa/Madrid (GMT+1)</SelectItem>
                      <SelectItem value="UTC">UTC (GMT+0)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="currency">Moneda</Label>
                  <Select value={currency} onValueChange={setCurrency}>
                    <SelectTrigger id="currency" data-testid="select-currency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="COP">Peso Colombiano (COP)</SelectItem>
                      <SelectItem value="USD">Dólar Estadounidense (USD)</SelectItem>
                      <SelectItem value="EUR">Euro (EUR)</SelectItem>
                      <SelectItem value="MXN">Peso Mexicano (MXN)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tax-rate">Tasa de IVA (%)</Label>
                  <Input
                    id="tax-rate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    data-testid="input-tax-rate"
                  />
                  <p className="text-xs text-muted-foreground">
                    En Colombia, la tasa estándar de IVA es del 19%
                  </p>
                </div>

                <div className="flex justify-end pt-4 border-t">
                  <Button
                    onClick={handleSaveGeneral}
                    disabled={updateConfigMutation.isPending}
                    data-testid="button-save-general"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {updateConfigMutation.isPending ? "Guardando..." : "Guardar cambios"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="company">
            <Card>
              <CardHeader>
                <CardTitle>Información de la Empresa</CardTitle>
                <CardDescription>
                  Datos de la empresa que aparecerán en facturas y documentos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="company-name">Nombre de la Empresa *</Label>
                    <Input
                      id="company-name"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ej: Mi Empresa S.A.S."
                      data-testid="input-company-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company-nit">NIT *</Label>
                    <Input
                      id="company-nit"
                      value={companyNit}
                      onChange={(e) => setCompanyNit(e.target.value)}
                      placeholder="Ej: 900123456-7"
                      data-testid="input-company-nit"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="company-address">Dirección *</Label>
                  <Input
                    id="company-address"
                    value={companyAddress}
                    onChange={(e) => setCompanyAddress(e.target.value)}
                    placeholder="Ej: Calle 123 # 45-67, Bogotá"
                    data-testid="input-company-address"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="company-phone">Teléfono *</Label>
                    <Input
                      id="company-phone"
                      value={companyPhone}
                      onChange={(e) => setCompanyPhone(e.target.value)}
                      placeholder="Ej: +57 301 234 5678"
                      data-testid="input-company-phone"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company-email">Email de Contacto *</Label>
                    <Input
                      id="company-email"
                      type="email"
                      value={companyEmail}
                      onChange={(e) => setCompanyEmail(e.target.value)}
                      placeholder="contacto@empresa.com"
                      data-testid="input-company-email"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-4 border-t">
                  <Button
                    onClick={handleSaveCompany}
                    disabled={updateConfigMutation.isPending}
                    data-testid="button-save-company"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {updateConfigMutation.isPending ? "Guardando..." : "Guardar cambios"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Notificaciones Automáticas</CardTitle>
                <CardDescription>
                  Configuración de recordatorios de pago automáticos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 rounded-lg border">
                  <div className="space-y-1">
                    <Label htmlFor="notifications-enabled" className="text-base">
                      Activar notificaciones automáticas
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      El sistema enviará recordatorios de pago antes de las fechas de corte
                    </p>
                  </div>
                  <Switch
                    id="notifications-enabled"
                    checked={notificationsEnabled}
                    onCheckedChange={setNotificationsEnabled}
                    data-testid="switch-notifications-enabled"
                  />
                </div>

                {notificationsEnabled && (
                  <div className="space-y-2">
                    <Label htmlFor="notification-days">Días de anticipación</Label>
                    <Select
                      value={notificationDaysBefore.toString()}
                      onValueChange={(value) => setNotificationDaysBefore(parseInt(value))}
                    >
                      <SelectTrigger id="notification-days" data-testid="select-notification-days">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 día antes</SelectItem>
                        <SelectItem value="2">2 días antes</SelectItem>
                        <SelectItem value="3">3 días antes</SelectItem>
                        <SelectItem value="5">5 días antes</SelectItem>
                        <SelectItem value="7">7 días antes</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Los recordatorios se enviarán {notificationDaysBefore} {notificationDaysBefore === 1 ? 'día' : 'días'} antes de la fecha de pago
                    </p>
                  </div>
                )}

                <div className="rounded-lg bg-muted p-4 space-y-2">
                  <h4 className="font-medium text-sm">Información importante:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                    <li>Los recordatorios se envían automáticamente vía email</li>
                    <li>Se envían solo a usuarios con suscripciones activas</li>
                    <li>Los usuarios pueden ajustar sus preferencias de notificación</li>
                  </ul>
                </div>

                <div className="flex justify-end pt-4 border-t">
                  <Button
                    onClick={handleSaveNotifications}
                    disabled={updateConfigMutation.isPending}
                    data-testid="button-save-notifications"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {updateConfigMutation.isPending ? "Guardando..." : "Guardar cambios"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="smtp">
            <Card>
              <CardHeader>
                <CardTitle>Configuración de Email SMTP</CardTitle>
                <CardDescription>
                  Configura el servidor SMTP para el envío de correos electrónicos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="smtp-host">Servidor SMTP *</Label>
                    <Input
                      id="smtp-host"
                      value={smtpHost}
                      onChange={(e) => setSmtpHost(e.target.value)}
                      placeholder="smtp.gmail.com"
                      data-testid="input-smtp-host"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtp-port">Puerto *</Label>
                    <Input
                      id="smtp-port"
                      type="number"
                      value={smtpPort}
                      onChange={(e) => setSmtpPort(e.target.value)}
                      placeholder="587"
                      data-testid="input-smtp-port"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="smtp-user">Usuario SMTP *</Label>
                    <Input
                      id="smtp-user"
                      type="email"
                      value={smtpUser}
                      onChange={(e) => setSmtpUser(e.target.value)}
                      placeholder="tu-email@gmail.com"
                      data-testid="input-smtp-user"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtp-password">Contraseña SMTP *</Label>
                    <Input
                      id="smtp-password"
                      type="password"
                      value={smtpPassword}
                      onChange={(e) => setSmtpPassword(e.target.value)}
                      placeholder="••••••••"
                      data-testid="input-smtp-password"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="smtp-from-name">Nombre del Remitente *</Label>
                    <Input
                      id="smtp-from-name"
                      value={smtpFromName}
                      onChange={(e) => setSmtpFromName(e.target.value)}
                      placeholder="Mi Empresa"
                      data-testid="input-smtp-from-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtp-from-email">Email del Remitente *</Label>
                    <Input
                      id="smtp-from-email"
                      type="email"
                      value={smtpFromEmail}
                      onChange={(e) => setSmtpFromEmail(e.target.value)}
                      placeholder="noreply@empresa.com"
                      data-testid="input-smtp-from-email"
                    />
                  </div>
                </div>

                <div className="rounded-lg bg-muted p-4 space-y-2">
                  <h4 className="font-medium text-sm">Proveedores SMTP comunes:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li><strong>Gmail:</strong> smtp.gmail.com, Puerto: 587</li>
                    <li><strong>Outlook:</strong> smtp.office365.com, Puerto: 587</li>
                    <li><strong>SendGrid:</strong> smtp.sendgrid.net, Puerto: 587</li>
                  </ul>
                </div>

                <div className="flex justify-end pt-4 border-t">
                  <Button
                    onClick={handleSaveSmtp}
                    disabled={updateConfigMutation.isPending}
                    data-testid="button-save-smtp"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {updateConfigMutation.isPending ? "Guardando..." : "Guardar cambios"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="consecutive">
            <Card data-testid="card-consecutive-config">
              <CardHeader>
                <CardTitle>Configuración de Consecutivos (Obsoleto)</CardTitle>
                <CardDescription>
                  Esta configuración global ya no se utiliza. Cada servicio ahora tiene su propia configuración de dígitos de consecutivo que se establece al crear o editar el servicio.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <Label className="text-base font-medium">
                    Número de dígitos del consecutivo
                  </Label>
                  <RadioGroup
                    value={consecutiveDigits.toString()}
                    onValueChange={(value) => setConsecutiveDigits(parseInt(value))}
                    className="space-y-3"
                  >
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value="2" id="digits-2" data-testid="radio-digits-2" />
                      <Label htmlFor="digits-2" className="flex items-center justify-between flex-1 cursor-pointer">
                        <span>2 dígitos (00-99)</span>
                        <span className="text-sm text-muted-foreground">
                          Máximo: 100 consecutivos
                        </span>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value="3" id="digits-3" data-testid="radio-digits-3" />
                      <Label htmlFor="digits-3" className="flex items-center justify-between flex-1 cursor-pointer">
                        <span>3 dígitos (000-999)</span>
                        <span className="text-sm text-muted-foreground">
                          Máximo: 1,000 consecutivos
                        </span>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem value="4" id="digits-4" data-testid="radio-digits-4" />
                      <Label htmlFor="digits-4" className="flex items-center justify-between flex-1 cursor-pointer">
                        <span>4 dígitos (0000-9999)</span>
                        <span className="text-sm text-muted-foreground">
                          Máximo: 10,000 consecutivos
                        </span>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="rounded-lg bg-amber-100 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 p-4 space-y-2">
                  <h4 className="font-medium text-sm text-amber-900 dark:text-amber-200">⚠️ Configuración Obsoleta</h4>
                  <ul className="text-sm text-amber-800 dark:text-amber-300 space-y-1 list-disc list-inside">
                    <li>
                      Esta configuración ya no se utiliza en el sistema
                    </li>
                    <li>
                      Cada servicio ahora define su propio número de dígitos de consecutivo (2, 3 o 4)
                    </li>
                    <li>
                      Los consecutivos son específicos por servicio, permitiendo diferentes rangos para cada uno
                    </li>
                    <li>
                      Configure los dígitos de consecutivo al crear o editar un servicio en el módulo de Servicios
                    </li>
                  </ul>
                </div>

                <div className="flex justify-end pt-4 border-t">
                  <Button
                    onClick={handleSaveConsecutive}
                    disabled={updateConfigMutation.isPending}
                    data-testid="button-save-consecutive"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {updateConfigMutation.isPending ? "Guardando..." : "Guardar cambios"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
