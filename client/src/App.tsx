import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Products from "@/pages/Products";
import ServiceDetail from "@/pages/ServiceDetail";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";
import PaymentMethods from "@/pages/PaymentMethods";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import VerifyEmail from "@/pages/VerifyEmail";
import AdminDashboard from "@/pages/AdminDashboard";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

function ProtectedRoute({ component: Component }: { component: () => JSX.Element }): JSX.Element {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation('/login');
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

function RedirectToProducts(): JSX.Element {
  const [, setLocation] = useLocation();
  
  useEffect(() => {
    setLocation('/products');
  }, [setLocation]);

  return <></>;
}

// Wouter type inference issue with ProtectedRoute wrapper - all protected routes below
// @ts-ignore
const ProtectedDashboard = (): JSX.Element => <ProtectedRoute component={Dashboard} />;
// @ts-ignore
const ProtectedProducts = (): JSX.Element => <ProtectedRoute component={Products} />;
// @ts-ignore
const ProtectedServiceDetail = (): JSX.Element => <ProtectedRoute component={ServiceDetail} />;
// @ts-ignore
const ProtectedProfile = (): JSX.Element => <ProtectedRoute component={Profile} />;
// @ts-ignore
const ProtectedSettings = (): JSX.Element => <ProtectedRoute component={Settings} />;
// @ts-ignore
const ProtectedPaymentMethods = (): JSX.Element => <ProtectedRoute component={PaymentMethods} />;
// @ts-ignore
const ProtectedAdminDashboard = (): JSX.Element => <ProtectedRoute component={AdminDashboard} />;

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/verify-email" component={VerifyEmail} />
      <Route path="/" component={RedirectToProducts} />
      <Route path="/dashboard" component={ProtectedDashboard} />
      <Route path="/products" component={ProtectedProducts} />
      <Route path="/service/:id" component={ProtectedServiceDetail} />
      <Route path="/profile" component={ProtectedProfile} />
      <Route path="/settings" component={ProtectedSettings} />
      <Route path="/payment-methods" component={ProtectedPaymentMethods} />
      <Route path="/admin" component={ProtectedAdminDashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppLayout() {
  const [location] = useLocation();
  const publicRoutes = ['/login', '/register', '/verify-email'];
  const isPublicRoute = publicRoutes.includes(location);

  if (isPublicRoute) {
    return <Router />;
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
