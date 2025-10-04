import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "./ThemeToggle";
import { CreditCard, LayoutDashboard, User, Package } from "lucide-react";

export function Navigation() {
  const [location] = useLocation();

  const navItems = [
    { path: "/dashboard", label: "Panel", icon: LayoutDashboard },
    { path: "/products", label: "Servicios", icon: Package },
    { path: "/profile", label: "Perfil", icon: User },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="max-w-7xl mx-auto px-4 flex h-16 items-center justify-between gap-4">
        <Link href="/dashboard">
          <a className="flex items-center gap-2 font-bold text-xl" data-testid="link-home">
            <CreditCard className="h-6 w-6 text-primary" />
            <span>SuscripciónCo</span>
          </a>
        </Link>

        <nav className="hidden md:flex items-center gap-2">
          {navItems.map((item) => (
            <Link key={item.path} href={item.path}>
              <a>
                <Button
                  variant={location === item.path ? "default" : "ghost"}
                  className="gap-2"
                  data-testid={`link-nav-${item.label.toLowerCase()}`}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Button>
              </a>
            </Link>
          ))}
        </nav>

        <ThemeToggle />
      </div>
    </header>
  );
}
