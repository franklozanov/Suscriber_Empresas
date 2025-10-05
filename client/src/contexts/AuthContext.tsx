import { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { useToast } from '@/hooks/use-toast';

interface UserRole {
  id: string;
  name: string;
  description: string;
}

interface UserPermission {
  id: string;
  name: string;
  resource: string;
  action: string;
}

interface User {
  id: string;
  documentType: string;
  documentNumber: string;
  fullName: string;
  phone: string;
  email: string;
  role: string;
  emailVerified: boolean;
  whatsappConsent: boolean;
  emailConsent: boolean;
  inactivityTimeout?: number;
  roles?: UserRole[];
  permissions?: UserPermission[];
}

interface RegisterData {
  documentType: string;
  documentNumber: string;
  fullName: string;
  phone: string;
  email: string;
  password: string;
  whatsappConsent: boolean;
  emailConsent: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: (redirectCallback?: () => void) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const lastActivityRef = useRef<number>(Date.now());
  const { toast } = useToast();

  useEffect(() => {
    refreshUser();
  }, []);

  useEffect(() => {
    if (!user || !user.inactivityTimeout || user.inactivityTimeout === 0) {
      return;
    }

    lastActivityRef.current = Date.now();

    const handleActivity = () => {
      lastActivityRef.current = Date.now();
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      document.addEventListener(event, handleActivity);
    });

    const checkInactivity = setInterval(() => {
      const now = Date.now();
      const inactiveTime = now - lastActivityRef.current;
      const timeoutMs = (user.inactivityTimeout || 30) * 60 * 1000;

      if (inactiveTime >= timeoutMs) {
        toast({
          title: 'Sesión cerrada por inactividad',
          description: 'Tu sesión ha sido cerrada automáticamente por inactividad',
          variant: 'destructive',
        });
        logout();
      }
    }, 10000);

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity);
      });
      clearInterval(checkInactivity);
    };
  }, [user?.inactivityTimeout]);

  const refreshUser = async () => {
    try {
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        setToken('authenticated');
      } else {
        setToken(null);
        setUser(null);
      }
    } catch (error) {
      console.error('Error refreshing user:', error);
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error al iniciar sesión');
      }

      await refreshUser();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Error al iniciar sesión',
        variant: 'destructive',
      });
      throw error;
    }
  };

  const register = async (data: RegisterData) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ ...data, role: 'user' }),
      });

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(responseData.error || 'Error al registrar usuario');
      }

      setToken('authenticated');
      setUser(responseData.user);

      toast({
        title: '¡Registro exitoso!',
        description: 'Por favor verifica tu email para activar tu cuenta.',
        duration: 5000,
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Error al registrar usuario',
        variant: 'destructive',
      });
      throw error;
    }
  };

  const logout = async (redirectCallback?: () => void) => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    setToken(null);
    setUser(null);

    toast({
      title: 'Sesión cerrada',
      description: 'Has cerrado sesión exitosamente',
    });

    if (redirectCallback) {
      redirectCallback();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
