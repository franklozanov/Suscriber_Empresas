import { Switch, Route, useLocation } from "wouter";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/AdminSidebar";
import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
import UsersManagement from "@/pages/admin/UsersManagement";
import ServicesManagement from "@/pages/admin/ServicesManagement";
import ClientsManagement from "@/pages/admin/ClientsManagement";
import ClientSubscriptions from "@/pages/admin/ClientSubscriptions";
import Security from "@/pages/admin/Security";
import RolesPermissionsManagement from "@/pages/admin/RolesPermissionsManagement";
import SystemConfigPage from "@/pages/admin/SystemConfigPage";
import NotFound from "@/pages/not-found";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

function ProtectedAdminRoute({ component: Component }: { component: () => JSX.Element }): JSX.Element {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation('/employee-login');
    } else if (!isLoading && user) {
      const isSuperAdmin = user.roles?.some((r: any) => r.name === 'super_admin');
      const isZoneAdmin = user.roles?.some((r: any) => r.name === 'zone_admin');
      
      if (!isSuperAdmin && !isZoneAdmin) {
        setLocation('/products');
      }
    }
  }, [user, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <></>;
  }

  return <Component />;
}

export function AdminLayout() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AdminSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center gap-2 p-4 border-b bg-background">
            <SidebarTrigger data-testid="button-admin-sidebar-toggle" />
            <h1 className="text-sm font-medium text-muted-foreground">
              Portal Administrativo
            </h1>
          </header>
          <main className="flex-1 overflow-auto">
            <Switch>
              <Route path="/admin/dashboard">
                {() => <ProtectedAdminRoute component={AdminDashboardPage} />}
              </Route>
              <Route path="/admin/users">
                {() => <ProtectedAdminRoute component={UsersManagement} />}
              </Route>
              <Route path="/admin/services">
                {() => <ProtectedAdminRoute component={ServicesManagement} />}
              </Route>
              <Route path="/admin/clients">
                {() => <ProtectedAdminRoute component={ClientsManagement} />}
              </Route>
              <Route path="/admin/clients/:id/subscriptions">
                {() => <ProtectedAdminRoute component={ClientSubscriptions} />}
              </Route>
              <Route path="/admin/zones">
                {() => (
                  <div className="p-6">
                    <h1 className="text-3xl font-bold">Gestión de Zonas</h1>
                    <p className="text-muted-foreground mt-1">Próximamente...</p>
                  </div>
                )}
              </Route>
              <Route path="/admin/work-centers">
                {() => (
                  <div className="p-6">
                    <h1 className="text-3xl font-bold">Centros de Trabajo</h1>
                    <p className="text-muted-foreground mt-1">Próximamente...</p>
                  </div>
                )}
              </Route>
              <Route path="/admin/roles">
                {() => <ProtectedAdminRoute component={RolesPermissionsManagement} />}
              </Route>
              <Route path="/admin/reports">
                {() => (
                  <div className="p-6">
                    <h1 className="text-3xl font-bold">Reportes</h1>
                    <p className="text-muted-foreground mt-1">Próximamente...</p>
                  </div>
                )}
              </Route>
              <Route path="/admin/security">
                {() => <ProtectedAdminRoute component={Security} />}
              </Route>
              <Route path="/admin/system-config">
                {() => <ProtectedAdminRoute component={SystemConfigPage} />}
              </Route>
              <Route component={NotFound} />
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
