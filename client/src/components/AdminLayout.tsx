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
import WorkCentersManagement from "@/pages/admin/WorkCentersManagement";
import SuperAdminDashboard from "@/pages/dashboards/SuperAdminDashboard";
import WorkCenterDashboard from "@/pages/dashboards/WorkCenterDashboard";
import SalespersonDashboard from "@/pages/dashboards/SalespersonDashboard";
import NotFound from "@/pages/not-found";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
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
        setLocation('/employee-login');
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

  const isSuperAdmin = user.roles?.some((r: any) => r.name === 'super_admin');
  const isZoneAdmin = user.roles?.some((r: any) => r.name === 'zone_admin');
  
  if (!isSuperAdmin && !isZoneAdmin) {
    return <></>;
  }

  return <Component />;
}

function ProtectedEmployeeRoute({ component: Component }: { component: () => JSX.Element }): JSX.Element {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [isSalesperson, setIsSalesperson] = useState<boolean | null>(null);

  useEffect(() => {
    const checkSalesperson = async () => {
      if (!isLoading && user) {
        const hasEmployeeRole = user.roles?.some((role: any) => 
          role.name === "super_admin" || role.name === "zone_admin"
        );
        
        if (hasEmployeeRole) {
          setIsSalesperson(true);
          return;
        }

        try {
          const response = await fetch('/api/admin/salespeople/by-user', {
            credentials: 'include',
          });
          
          if (response.ok) {
            setIsSalesperson(true);
          } else {
            setIsSalesperson(false);
            setLocation('/employee-login');
          }
        } catch {
          setIsSalesperson(false);
          setLocation('/employee-login');
        }
      } else if (!isLoading && !user) {
        setLocation('/employee-login');
      }
    };

    checkSalesperson();
  }, [user, isLoading, setLocation]);

  if (isLoading || isSalesperson === null) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || !isSalesperson) {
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
                  <ProtectedAdminRoute 
                    component={() => (
                      <div className="p-6">
                        <h1 className="text-3xl font-bold">Gestión de Zonas</h1>
                        <p className="text-muted-foreground mt-1">Próximamente...</p>
                      </div>
                    )}
                  />
                )}
              </Route>
              <Route path="/admin/work-centers">
                {() => <ProtectedAdminRoute component={WorkCentersManagement} />}
              </Route>
              <Route path="/admin/roles">
                {() => <ProtectedAdminRoute component={RolesPermissionsManagement} />}
              </Route>
              <Route path="/admin/reports">
                {() => (
                  <ProtectedAdminRoute 
                    component={() => (
                      <div className="p-6">
                        <h1 className="text-3xl font-bold">Reportes</h1>
                        <p className="text-muted-foreground mt-1">Próximamente...</p>
                      </div>
                    )}
                  />
                )}
              </Route>
              <Route path="/admin/security">
                {() => <ProtectedAdminRoute component={Security} />}
              </Route>
              <Route path="/admin/system-config">
                {() => <ProtectedAdminRoute component={SystemConfigPage} />}
              </Route>
              <Route path="/dashboard/super-admin">
                {() => <ProtectedEmployeeRoute component={SuperAdminDashboard} />}
              </Route>
              <Route path="/dashboard/work-center">
                {() => <ProtectedEmployeeRoute component={WorkCenterDashboard} />}
              </Route>
              <Route path="/dashboard/salesperson">
                {() => <ProtectedEmployeeRoute component={SalespersonDashboard} />}
              </Route>
              <Route component={NotFound} />
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
