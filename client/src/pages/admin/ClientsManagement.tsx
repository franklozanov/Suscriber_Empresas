import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { User } from "@shared/schema";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Search, Edit, Eye, Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ClientSummary {
  userId: string;
  fullName: string;
  email: string;
  status: string;
  activeSubscriptionsCount: number;
  totalPendingBalance: string;
}

export default function ClientsManagement() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<User | null>(null);

  const { data: clients = [], isLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    select: (users) => users.filter(u => u.role === "user"),
  });

  const { data: clientsSummary = [] } = useQuery<ClientSummary[]>({
    queryKey: ["/api/admin/clients/summary"],
  });

  const updateClientMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<User> }) => {
      const response = await fetch(`/api/admin/users/${data.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data.updates),
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Error al actualizar cliente");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "Cliente actualizado",
        description: "La información del cliente se actualizó correctamente",
      });
      setEditDialogOpen(false);
      setSelectedClient(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error al actualizar cliente",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleEdit = (client: User) => {
    setSelectedClient({ ...client });
    setEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (!selectedClient) return;

    const { id, password, createdAt, ...updates } = selectedClient;
    updateClientMutation.mutate({ id: selectedClient.id, updates });
  };

  const getClientSummary = (userId: string) => {
    return clientsSummary.find(summary => summary.userId === userId);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "activo":
        return "default";
      case "bloqueado":
        return "destructive";
      case "inactivo":
        return "secondary";
      default:
        return "secondary";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "activo":
        return "Activo";
      case "bloqueado":
        return "Bloqueado";
      case "inactivo":
        return "Inactivo";
      default:
        return status;
    }
  };

  const filteredClients = clients.filter(
    (client) =>
      client.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.documentNumber.includes(searchTerm)
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Gestión de Clientes</CardTitle>
          <CardDescription>
            Administra la información de los clientes del sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Buscar por nombre, email o documento..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-clients"
              />
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre Completo</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Suscripciones</TableHead>
                  <TableHead>Saldo Pendiente</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No se encontraron clientes
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredClients.map((client) => {
                    const summary = getClientSummary(client.id);
                    return (
                      <TableRow key={client.id} data-testid={`row-client-${client.id}`}>
                        <TableCell className="font-medium">{client.fullName}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="text-xs text-muted-foreground">{client.documentType}</span>
                            <span>{client.documentNumber}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span>{client.email}</span>
                            {client.emailVerified ? (
                              <Badge variant="outline" className="text-xs w-fit mt-1">
                                Verificado
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-xs w-fit mt-1">
                                Sin verificar
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusColor(client.status || "activo")}>
                            {getStatusLabel(client.status || "activo")}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" data-testid={`text-subscriptions-${client.id}`}>
                              {summary?.activeSubscriptionsCount || 0} activa{(summary?.activeSubscriptionsCount || 0) !== 1 ? 's' : ''}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium" data-testid={`text-balance-${client.id}`}>
                            ${parseFloat(summary?.totalPendingBalance || "0").toLocaleString()}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(client)}
                              data-testid={`button-edit-client-${client.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setLocation(`/admin/clients/${client.id}/subscriptions`)}
                              data-testid={`button-view-subscriptions-${client.id}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Client Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
            <DialogDescription>
              Modifica la información del cliente y sus configuraciones
            </DialogDescription>
          </DialogHeader>
          {selectedClient && (
            <div className="space-y-6">
              {/* Información Personal */}
              <div>
                <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Información Personal</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-fullName">Nombre Completo *</Label>
                    <Input
                      id="edit-fullName"
                      value={selectedClient.fullName}
                      onChange={(e) => setSelectedClient({ ...selectedClient, fullName: e.target.value })}
                      data-testid="input-edit-fullname"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-email">Email *</Label>
                    <Input
                      id="edit-email"
                      type="email"
                      value={selectedClient.email}
                      onChange={(e) => setSelectedClient({ ...selectedClient, email: e.target.value })}
                      data-testid="input-edit-email"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-documentType">Tipo de Documento *</Label>
                    <Select
                      value={selectedClient.documentType}
                      onValueChange={(value) => setSelectedClient({ ...selectedClient, documentType: value })}
                    >
                      <SelectTrigger data-testid="select-edit-document-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CC">Cédula de Ciudadanía (CC)</SelectItem>
                        <SelectItem value="CE">Cédula de Extranjería (CE)</SelectItem>
                        <SelectItem value="NIT">NIT</SelectItem>
                        <SelectItem value="PA">Pasaporte (PA)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-documentNumber">Número de Documento *</Label>
                    <Input
                      id="edit-documentNumber"
                      value={selectedClient.documentNumber}
                      onChange={(e) => setSelectedClient({ ...selectedClient, documentNumber: e.target.value })}
                      data-testid="input-edit-document-number"
                    />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="edit-phone">Teléfono *</Label>
                    <Input
                      id="edit-phone"
                      value={selectedClient.phone}
                      onChange={(e) => setSelectedClient({ ...selectedClient, phone: e.target.value })}
                      data-testid="input-edit-phone"
                    />
                  </div>
                </div>
              </div>

              {/* Configuración de Cuenta */}
              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Configuración de Cuenta</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-role">Rol del Usuario</Label>
                    <Select
                      value={selectedClient.role}
                      onValueChange={(value) => setSelectedClient({ ...selectedClient, role: value })}
                    >
                      <SelectTrigger data-testid="select-edit-role">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="user">Cliente</SelectItem>
                        <SelectItem value="admin">Administrador</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-status">Estado de la Cuenta</Label>
                    <Select
                      value={selectedClient.status || "activo"}
                      onValueChange={(value) => setSelectedClient({ ...selectedClient, status: value })}
                    >
                      <SelectTrigger data-testid="select-edit-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="activo">Activo</SelectItem>
                        <SelectItem value="bloqueado">Bloqueado</SelectItem>
                        <SelectItem value="inactivo">Inactivo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2 col-span-2">
                    <Label htmlFor="edit-timeout">Tiempo de Inactividad (minutos)</Label>
                    <Input
                      id="edit-timeout"
                      type="number"
                      min="5"
                      max="120"
                      value={selectedClient.inactivityTimeout || 30}
                      onChange={(e) => setSelectedClient({ ...selectedClient, inactivityTimeout: parseInt(e.target.value) || 30 })}
                      data-testid="input-edit-timeout"
                    />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedClient.emailVerified}
                        onChange={(e) => setSelectedClient({ ...selectedClient, emailVerified: e.target.checked })}
                        className="h-4 w-4"
                        data-testid="checkbox-edit-email-verified"
                      />
                      <span className="text-sm">
                        <span className="font-medium">Email Verificado</span>
                        <span className="text-muted-foreground ml-2">
                          Marcar como verificado sin requerir confirmación del cliente
                        </span>
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Consentimientos */}
              <div className="border-t pt-4">
                <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Consentimientos de Comunicación</h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedClient.whatsappConsent}
                      onChange={(e) => setSelectedClient({ ...selectedClient, whatsappConsent: e.target.checked })}
                      className="h-4 w-4"
                      data-testid="checkbox-edit-whatsapp"
                    />
                    <span className="text-sm">
                      <span className="font-medium">WhatsApp</span>
                      <span className="text-muted-foreground ml-2">Recibir notificaciones por WhatsApp</span>
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedClient.emailConsent}
                      onChange={(e) => setSelectedClient({ ...selectedClient, emailConsent: e.target.checked })}
                      className="h-4 w-4"
                      data-testid="checkbox-edit-email-consent"
                    />
                    <span className="text-sm">
                      <span className="font-medium">Email</span>
                      <span className="text-muted-foreground ml-2">Recibir notificaciones por correo electrónico</span>
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="border-t pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setEditDialogOpen(false);
                setSelectedClient(null);
              }}
              data-testid="button-cancel-edit"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={updateClientMutation.isPending}
              data-testid="button-save-edit"
            >
              {updateClientMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                "Guardar Cambios"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
