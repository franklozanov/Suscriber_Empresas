import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PaymentMethodCard } from "@/components/PaymentMethodCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, CreditCard } from "lucide-react";
import { CardPaymentForm, CardData } from "@/components/CardPaymentForm";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PaymentMethod } from "@shared/schema";

export default function PaymentMethods() {
  const [addMethodOpen, setAddMethodOpen] = useState(false);
  const [editMethodOpen, setEditMethodOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [password, setPassword] = useState("");
  const [cardData, setCardData] = useState<CardData>({
    cardNumber: "",
    cardHolder: "",
    expiryDate: "",
    cvv: "",
    isValid: false,
  });
  const [editCardData, setEditCardData] = useState<CardData>({
    cardNumber: "",
    cardHolder: "",
    expiryDate: "",
    cvv: "",
    isValid: false,
  });
  const { toast } = useToast();

  const { data: paymentMethods = [], isLoading } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
  });

  const addPaymentMethodMutation = useMutation({
    mutationFn: async () => {
      const lastFour = cardData.cardNumber.replace(/\D/g, '').slice(-4);
      const [month, year] = cardData.expiryDate.split('/');
      
      await apiRequest("POST", "/api/payment-methods", {
        type: "card",
        lastFour,
        expiry: `${month}/${year}`,
        tokenWompi: null,
        isDefault: paymentMethods.length === 0,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      setAddMethodOpen(false);
      setCardData({
        cardNumber: "",
        cardHolder: "",
        expiryDate: "",
        cvv: "",
        isValid: false,
      });
      toast({
        title: "Método agregado",
        description: "El método de pago se agregó exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo agregar el método de pago",
        variant: "destructive",
      });
    },
  });

  const updatePaymentMethodMutation = useMutation({
    mutationFn: async () => {
      if (!selectedMethod || !password) {
        throw new Error("Datos incompletos");
      }

      const lastFour = editCardData.cardNumber.replace(/\D/g, '').slice(-4);
      const [month, year] = editCardData.expiryDate.split('/');
      
      await apiRequest("PATCH", `/api/payment-methods/${selectedMethod.id}`, {
        password,
        lastFour,
        expiry: `${month}/${year}`,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      setEditMethodOpen(false);
      setPassword("");
      setSelectedMethod(null);
      setEditCardData({
        cardNumber: "",
        cardHolder: "",
        expiryDate: "",
        cvv: "",
        isValid: false,
      });
      toast({
        title: "Método actualizado",
        description: "El método de pago se actualizó exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el método de pago",
        variant: "destructive",
      });
    },
  });

  const deletePaymentMethodMutation = useMutation({
    mutationFn: async () => {
      if (!selectedMethod || !password) {
        throw new Error("Datos incompletos");
      }

      await apiRequest("DELETE", `/api/payment-methods/${selectedMethod.id}`, { password });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      setDeleteConfirmOpen(false);
      setPassword("");
      setSelectedMethod(null);
      toast({
        title: "Método eliminado",
        description: "El método de pago se eliminó exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar el método de pago",
        variant: "destructive",
      });
    },
  });

  const handleAddMethod = () => {
    if (cardData.isValid) {
      addPaymentMethodMutation.mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Cargando métodos de pago...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Medios de Pago</h1>
            <p className="text-muted-foreground">
              Gestiona tus métodos de pago guardados
            </p>
          </div>
          <Button 
            className="gap-2" 
            onClick={() => setAddMethodOpen(true)}
            data-testid="button-add-payment-method"
          >
            <Plus className="h-4 w-4" />
            Agregar Método
          </Button>
        </div>

        <div className="space-y-4">
          {paymentMethods.map((method) => (
            <PaymentMethodCard
              key={method.id}
              last4={method.lastFour || ""}
              brand={method.type}
              expiryMonth={method.expiry?.split('/')[0] || ""}
              expiryYear={method.expiry?.split('/')[1] || ""}
              onEdit={() => {
                setSelectedMethod(method);
                setEditCardData({
                  cardNumber: `**** **** **** ${method.lastFour}`,
                  cardHolder: "",
                  expiryDate: method.expiry || "",
                  cvv: "",
                  isValid: false,
                });
                setEditMethodOpen(true);
              }}
              onDelete={() => {
                setSelectedMethod(method);
                setDeleteConfirmOpen(true);
              }}
            />
          ))}

          {paymentMethods.length === 0 && (
            <Card className="border-dashed hover-elevate">
              <CardContent className="flex flex-col items-center justify-center p-12">
                <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center mb-4">
                  <CreditCard className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold mb-2">No hay métodos de pago guardados</h3>
                <p className="text-sm text-muted-foreground text-center mb-4">
                  Agrega tu primer método de pago para facilitar tus compras futuras
                </p>
                <Button 
                  variant="outline" 
                  onClick={() => setAddMethodOpen(true)}
                  data-testid="button-add-new-method"
                >
                  Agregar Método
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="mt-8 p-4 rounded-lg bg-muted">
          <h3 className="font-semibold mb-2">Información de Seguridad</h3>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Tus datos de pago están encriptados y seguros</li>
            <li>• Procesamiento PCI DSS compliant a través de Wompi</li>
            <li>• Nunca almacenamos los datos completos de tu tarjeta</li>
          </ul>
        </div>
      </div>

      <Dialog open={addMethodOpen} onOpenChange={setAddMethodOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Agregar Método de Pago</DialogTitle>
            <DialogDescription>
              Ingresa los datos de tu tarjeta para guardarla de forma segura
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <CardPaymentForm 
              onCardDataChange={setCardData}
              saveCardEnabled={false}
            />
            <div className="flex gap-2">
              <Button 
                onClick={handleAddMethod}
                disabled={!cardData.isValid || addPaymentMethodMutation.isPending}
                className="flex-1"
                data-testid="button-save-payment-method"
              >
                {addPaymentMethodMutation.isPending ? "Guardando..." : "Guardar"}
              </Button>
              <Button 
                variant="outline"
                onClick={() => setAddMethodOpen(false)}
                className="flex-1"
                data-testid="button-cancel-payment-method"
              >
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editMethodOpen} onOpenChange={setEditMethodOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Método de Pago</DialogTitle>
            <DialogDescription>
              Por seguridad, ingresa tu contraseña y los nuevos datos de la tarjeta
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password-edit">Contraseña</Label>
              <Input
                id="password-edit"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                data-testid="input-password-edit"
              />
            </div>
            <CardPaymentForm 
              onCardDataChange={setEditCardData}
              saveCardEnabled={false}
            />
            <div className="flex gap-2">
              <Button 
                onClick={() => updatePaymentMethodMutation.mutate()}
                disabled={!editCardData.isValid || !password || updatePaymentMethodMutation.isPending}
                className="flex-1"
                data-testid="button-confirm-edit-payment"
              >
                {updatePaymentMethodMutation.isPending ? "Actualizando..." : "Actualizar"}
              </Button>
              <Button 
                variant="outline"
                onClick={() => {
                  setEditMethodOpen(false);
                  setPassword("");
                }}
                className="flex-1"
                data-testid="button-cancel-edit-payment"
              >
                Cancelar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar método de pago?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. Por seguridad, ingresa tu contraseña para confirmar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 my-4">
            <Label htmlFor="password-delete">Contraseña</Label>
            <Input
              id="password-delete"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña"
              data-testid="input-password-delete"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel 
              onClick={() => {
                setPassword("");
                setSelectedMethod(null);
              }}
              data-testid="button-cancel-delete"
            >
              Cancelar
            </AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => deletePaymentMethodMutation.mutate()}
              disabled={!password || deletePaymentMethodMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deletePaymentMethodMutation.isPending ? "Eliminando..." : "Eliminar"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
