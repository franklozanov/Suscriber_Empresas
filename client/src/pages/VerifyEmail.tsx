import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle2, XCircle, Mail } from 'lucide-react';

export default function VerifyEmail() {
  const [, navigate] = useLocation();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');

    if (!token) {
      setStatus('error');
      setMessage('Token de verificación no proporcionado');
      return;
    }

    verifyEmail(token);
  }, []);

  const verifyEmail = async (token: string) => {
    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        setMessage(data.message || 'Email verificado exitosamente');
        await refreshUser();
        setTimeout(() => {
          navigate('/');
        }, 3000);
      } else {
        setStatus('error');
        setMessage(data.error || 'Error al verificar email');
      }
    } catch (error) {
      setStatus('error');
      setMessage('Error de conexión. Por favor intenta nuevamente.');
    }
  };

  const handleResendVerification = async () => {
    setIsResending(true);
    try {
      const token = localStorage.getItem('auth_token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setMessage('Email de verificación reenviado exitosamente. Por favor revisa tu bandeja de entrada.');
      } else {
        setMessage(data.error || 'Error al reenviar email de verificación');
      }
    } catch (error) {
      setMessage('Error de conexión. Por favor intenta nuevamente.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="flex justify-center mb-4">
            {status === 'loading' && (
              <div className="rounded-full bg-blue-100 dark:bg-blue-900 p-3">
                <Loader2 className="h-8 w-8 text-blue-600 dark:text-blue-400 animate-spin" />
              </div>
            )}
            {status === 'success' && (
              <div className="rounded-full bg-green-100 dark:bg-green-900 p-3">
                <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
            )}
            {status === 'error' && (
              <div className="rounded-full bg-red-100 dark:bg-red-900 p-3">
                <XCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
            )}
          </div>
          <CardTitle className="text-2xl font-bold text-center">
            {status === 'loading' && 'Verificando Email'}
            {status === 'success' && '¡Email Verificado!'}
            {status === 'error' && 'Error de Verificación'}
          </CardTitle>
          <CardDescription className="text-center">
            {status === 'loading' && 'Por favor espera mientras verificamos tu email...'}
            {status === 'success' && 'Tu cuenta ha sido activada exitosamente'}
            {status === 'error' && 'No se pudo verificar tu email'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert 
            variant={status === 'error' ? 'destructive' : 'default'}
            data-testid={`alert-verify-${status}`}
          >
            {status === 'success' && <CheckCircle2 className="h-4 w-4" />}
            {status === 'error' && <XCircle className="h-4 w-4" />}
            {status === 'loading' && <Loader2 className="h-4 w-4 animate-spin" />}
            <AlertDescription>{message}</AlertDescription>
          </Alert>

          {status === 'success' && (
            <div className="text-center text-sm text-muted-foreground">
              Serás redirigido automáticamente en unos segundos...
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full"
                onClick={handleResendVerification}
                disabled={isResending}
                data-testid="button-resend-verification"
              >
                {isResending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Reenviando...
                  </>
                ) : (
                  <>
                    <Mail className="mr-2 h-4 w-4" />
                    Reenviar Email de Verificación
                  </>
                )}
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => navigate('/')}
                data-testid="button-go-home"
              >
                Ir a Inicio
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
