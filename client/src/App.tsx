import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { AdminLayout } from "@/components/AdminLayout";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Products from "@/pages/Products";
import ServiceDetail from "@/pages/ServiceDetail";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";
import PaymentMethods from "@/pages/PaymentMethods";
import PaymentCheckout from "@/pages/PaymentCheckout";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import VerifyEmail from "@/pages/VerifyEmail";
import EmployeeLogin from "@/pages/EmployeeLogin";
import AdminDashboard from "@/pages/AdminDashboard";
import SystemConfigPage from "@/pages/admin/SystemConfigPage";
import Security from "@/pages/admin/Security";
import WorkCentersManagement from "@/pages/admin/WorkCentersManagement";
import SuperAdminDashboard from "@/pages/dashboards/SuperAdminDashboard";
import WorkCenterDashboard from "@/pages/dashboards/WorkCenterDashboard";
import SalespersonDashboard from "@/pages/dashboards/SalespersonDashboard";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

function CustomerProtectedRoute({ component: Component }: { component: () => JSX.Element }): JSX.Element {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation('/login');
      return;
    }
    
    if (!isLoading && user) {
      const hasEmployeeRole = user.roles?.some((role: any) => 
        role.name === "super_admin" || role.name === "zone_admin"
      );
      
      if (hasEmployeeRole) {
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

  const hasEmployeeRole = user.roles?.some((role: any) => 
    role.name === "super_admin" || role.name === "zone_admin"
  );
  
  if (hasEmployeeRole) {
    return <></>;
  }

  return <Component />;
}

function EmployeeProtectedRoute({ component: Component }: { component: () => JSX.Element }): JSX.Element {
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
            setLocation('/login');
          }
        } catch {
          setIsSalesperson(false);
          setLocation('/login');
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

function RedirectToProducts(): JSX.Element {
  const [, setLocation] = useLocation();
  
  useEffect(() => {
    setLocation('/products');
  }, [setLocation]);

  return <></>;
}

// Wouter type inference issue with ProtectedRoute wrapper - all protected routes below
// @ts-ignore
const ProtectedDashboard = (): JSX.Element => <CustomerProtectedRoute component={Dashboard} />;
// @ts-ignore
const ProtectedProducts = (): JSX.Element => <CustomerProtectedRoute component={Products} />;
// @ts-ignore
const ProtectedServiceDetail = (): JSX.Element => <CustomerProtectedRoute component={ServiceDetail} />;
// @ts-ignore
const ProtectedProfile = (): JSX.Element => <CustomerProtectedRoute component={Profile} />;
// @ts-ignore
const ProtectedSettings = (): JSX.Element => <CustomerProtectedRoute component={Settings} />;
// @ts-ignore
const ProtectedPaymentMethods = (): JSX.Element => <CustomerProtectedRoute component={PaymentMethods} />;
// @ts-ignore
const ProtectedPaymentCheckout = (): JSX.Element => <CustomerProtectedRoute component={PaymentCheckout} />;
// @ts-ignore
const ProtectedAdminDashboard = (): JSX.Element => <EmployeeProtectedRoute component={AdminDashboard} />;
// @ts-ignore
const ProtectedSystemConfig = (): JSX.Element => <EmployeeProtectedRoute component={SystemConfigPage} />;
// @ts-ignore
const ProtectedSecurity = (): JSX.Element => <EmployeeProtectedRoute component={Security} />;
// @ts-ignore
const ProtectedWorkCenters = (): JSX.Element => <EmployeeProtectedRoute component={WorkCentersManagement} />;
// @ts-ignore
const ProtectedSuperAdminDashboard = (): JSX.Element => <EmployeeProtectedRoute component={SuperAdminDashboard} />;
// @ts-ignore
const ProtectedWorkCenterDashboard = (): JSX.Element => <EmployeeProtectedRoute component={WorkCenterDashboard} />;
// @ts-ignore
const ProtectedSalespersonDashboard = (): JSX.Element => <EmployeeProtectedRoute component={SalespersonDashboard} />;

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/verify-email" component={VerifyEmail} />
      <Route path="/employee-login" component={EmployeeLogin} />
      <Route path="/" component={RedirectToProducts} />
      <Route path="/dashboard" component={ProtectedDashboard} />
      <Route path="/products" component={ProtectedProducts} />
      <Route path="/service/:id" component={ProtectedServiceDetail} />
      <Route path="/profile" component={ProtectedProfile} />
      <Route path="/settings" component={ProtectedSettings} />
      <Route path="/payment-methods" component={ProtectedPaymentMethods} />
      <Route path="/payment/:subscriptionId" component={ProtectedPaymentCheckout} />
      <Route path="/admin/dashboard" component={ProtectedAdminDashboard} />
      <Route path="/admin/system-config" component={ProtectedSystemConfig} />
      <Route path="/admin/security" component={ProtectedSecurity} />
      <Route path="/admin/work-centers" component={ProtectedWorkCenters} />
      <Route path="/dashboard/super-admin" component={ProtectedSuperAdminDashboard} />
      <Route path="/dashboard/work-center" component={ProtectedWorkCenterDashboard} />
      <Route path="/dashboard/salesperson" component={ProtectedSalespersonDashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppLayout() {
  const [location] = useLocation();
  const publicRoutes = ['/login', '/register', '/verify-email', '/employee-login'];
  const isPublicRoute = publicRoutes.includes(location);
  const isAdminRoute = location.startsWith('/admin');
  const isEmployeeDashboard = location.startsWith('/dashboard/');

  if (isPublicRoute) {
    return <Router />;
  }

  if (isAdminRoute) {
    return <AdminLayout />;
  }

  if (isEmployeeDashboard) {
    return (
      <div className="min-h-screen bg-background">
        <Router />
      </div>
    );
  }

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center gap-2 p-4 border-b bg-background">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <h1 className="text-sm font-medium text-muted-foreground">
              Portal de Suscripciones
            </h1>
          </header>
          <main className="flex-1 overflow-auto">
            <Router />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <AuthProvider>
            <AppLayout />
            <Toaster />
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
