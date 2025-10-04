import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Bell, Mail, MessageSquare, Globe } from "lucide-react";

export default function Settings() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Configuración</h1>
          <p className="text-muted-foreground">
            Administra las preferencias de tu cuenta
          </p>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notificaciones
              </CardTitle>
              <CardDescription>
                Configura cómo deseas recibir notificaciones
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="email-notif">Notificaciones por Email</Label>
                  <p className="text-sm text-muted-foreground">
                    Recibe recordatorios de pago por correo electrónico
                  </p>
                </div>
                <Switch id="email-notif" defaultChecked data-testid="switch-email-notifications" />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="sms-notif">Notificaciones por SMS</Label>
                  <p className="text-sm text-muted-foreground">
                    Recibe mensajes de texto sobre tus suscripciones
                  </p>
                </div>
                <Switch id="sms-notif" defaultChecked data-testid="switch-sms-notifications" />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="payment-reminders">Recordatorios de Pago</Label>
                  <p className="text-sm text-muted-foreground">
                    Alertas antes de la fecha de pago
                  </p>
                </div>
                <Switch id="payment-reminders" defaultChecked data-testid="switch-payment-reminders" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Comunicaciones
              </CardTitle>
              <CardDescription>
                Gestiona las comunicaciones que recibes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="marketing">Correos Promocionales</Label>
                  <p className="text-sm text-muted-foreground">
                    Ofertas especiales y nuevos servicios
                  </p>
                </div>
                <Switch id="marketing" data-testid="switch-marketing" />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="newsletters">Boletines Informativos</Label>
                  <p className="text-sm text-muted-foreground">
                    Noticias y actualizaciones del servicio
                  </p>
                </div>
                <Switch id="newsletters" data-testid="switch-newsletters" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                Preferencias
              </CardTitle>
              <CardDescription>
                Configura tus preferencias generales
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Idioma</Label>
                  <p className="text-sm text-muted-foreground">Español (Colombia)</p>
                </div>
                <Button variant="outline" size="sm" data-testid="button-change-language">
                  Cambiar
                </Button>
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Zona Horaria</Label>
                  <p className="text-sm text-muted-foreground">America/Bogota (GMT-5)</p>
                </div>
                <Button variant="outline" size="sm" data-testid="button-change-timezone">
                  Cambiar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
