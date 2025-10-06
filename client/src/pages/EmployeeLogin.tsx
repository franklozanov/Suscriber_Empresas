import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "La contraseña es requerida"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function EmployeeLogin() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      await login(data.email, data.password);
      
      const userResponse = await fetch("/api/auth/me", {
        credentials: "include",
      });
      
      if (userResponse.ok) {
        const userData = await userResponse.json();
        
        const hasEmployeeRole = userData.user.roles?.some(
          (role: any) =>
            role.name === "super_admin" || role.name === "zone_admin",
        );
        
        if (hasEmployeeRole) {
          const isSuperAdmin = userData.user.roles?.some((role: any) => role.name === "super_admin");
          
          let dashboardRoute = "/admin/dashboard";
          
          if (isSuperAdmin) {
            dashboardRoute = "/dashboard/super-admin";
          } else {
            const salespersonResponse = await fetch("/api/admin/salespeople/by-user", {
              credentials: "include",
            });
            
            if (salespersonResponse.ok) {
              dashboardRoute = "/dashboard/salesperson";
            } else {
              dashboardRoute = "/admin/dashboard";
            }
          }
          
          toast({
            title: "Bienvenido",
            description: `Sesión iniciada como ${userData.user.email}`,
          });
          setLocation(dashboardRoute);
        } else {
          toast({
            title: "Acceso Denegado",
            description: "No tienes permisos de empleado",
            variant: "destructive",
          });
          await fetch("/api/auth/logout", {
            method: "POST",
            credentials: "include",
          });
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Error al iniciar sesión",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
              <ShieldCheck className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">
            Portal de Empleados
          </CardTitle>
          <CardDescription>
            Ingresa tus credenciales de empleado para acceder al sistema
            administrativo
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Corporativo</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="email"
                        placeholder="empleado@empresa.com"
                        disabled={isLoading}
                        data-testid="input-employee-email"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contraseña</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        placeholder="••••••••"
                        disabled={isLoading}
                        data-testid="input-employee-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                data-testid="button-employee-login"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Iniciando sesión...
                  </>
                ) : (
                  "Iniciar Sesión"
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-6 text-center">
            <Button
              variant="ghost"
              onClick={() => setLocation("/login")}
              className="text-sm text-muted-foreground"
              data-testid="link-customer-login"
            >
              ¿Eres cliente? Ingresa aquí
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
