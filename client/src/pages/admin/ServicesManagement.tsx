import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Edit, Trash2, Plus, Loader2, Package } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

function ConsecutiveStats({ serviceId, digits }: { serviceId: string; digits: number }) {
  const { data: available } = useQuery<string[]>({
    queryKey: ['/api/consecutives/available', serviceId],
    queryFn: async () => {
      const response = await fetch(`/api/consecutives/available?serviceId=${serviceId}`, { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch');
      return response.json();
    },
  });

  const { data: assigned } = useQuery<string[]>({
    queryKey: ['/api/consecutives/assigned', serviceId],
    queryFn: async () => {
      const response = await fetch(`/api/consecutives/assigned?serviceId=${serviceId}`, { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch');
      return response.json();
    },
  });

  const min = Math.pow(10, digits - 1);
  const max = Math.pow(10, digits) - 1;
  const total = max - min + 1;
  const assignedCount = assigned?.length || 0;
  const availableCount = available?.length || 0;

  return (
    <div className="space-y-2">
      <Label>Estadísticas de Consecutivos ({digits} dígitos)</Label>
      <div className="rounded-lg border bg-muted/30 p-4">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-primary">{total}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-green-600">{availableCount}</p>
            <p className="text-xs text-muted-foreground">Disponibles</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-orange-600">{assignedCount}</p>
            <p className="text-xs text-muted-foreground">Asignados</p>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t">
          <p className="text-xs text-muted-foreground text-center">
            Rango: {min.toString().padStart(digits, '0')} - {max.toString().padStart(digits, '0')}
          </p>
        </div>
      </div>
    </div>
  );
}

interface Service {
  id: string;
  code: string;
  name: string;
  description: string;
  price: string;
  paymentFrequency: string;
  maxInstallments: number;
  startDate: string;
  endDate: string;
  includes: string[];
  consecutiveDigits: number;
}

export default function ServicesManagement() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [includesInput, setIncludesInput] = useState("");

  const emptyService: Omit<Service, "id"> = {
    code: "",
    name: "",
    description: "",
    price: "",
    paymentFrequency: "Mensual",
    maxInstallments: 12,
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    includes: [],
    consecutiveDigits: 4,
  };

  const [newService, setNewService] = useState<Omit<Service, "id">>(emptyService);

  const { data: services, isLoading } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  const createServiceMutation = useMutation({
    mutationFn: async (data: Omit<Service, "id">) => {
      await apiRequest("POST", "/api/services", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      setCreateDialogOpen(false);
      setNewService(emptyService);
      setIncludesInput("");
      toast({
        title: "Servicio creado",
        description: "El servicio ha sido creado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear el servicio",
        variant: "destructive",
      });
    },
  });

  const updateServiceMutation = useMutation({
    mutationFn: async (data: { serviceId: string; updates: Partial<Service> }) => {
      await apiRequest("PUT", `/api/services/${data.serviceId}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      setEditDialogOpen(false);
      setSelectedService(null);
      setIncludesInput("");
      toast({
        title: "Servicio actualizado",
        description: "El servicio ha sido actualizado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el servicio",
        variant: "destructive",
      });
    },
  });

  const deleteServiceMutation = useMutation({
    mutationFn: async (serviceId: string) => {
      await apiRequest("DELETE", `/api/services/${serviceId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/services"] });
      setDeleteDialogOpen(false);
      setSelectedService(null);
      toast({
        title: "Servicio eliminado",
        description: "El servicio ha sido eliminado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar el servicio",
        variant: "destructive",
      });
    },
  });

  const filteredServices = services?.filter(service => 
    service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    service.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    service.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleEdit = (service: Service) => {
    setSelectedService(service);
    setIncludesInput(service.includes.join("\n"));
    setEditDialogOpen(true);
  };

  const handleDelete = (service: Service) => {
    setSelectedService(service);
    setDeleteDialogOpen(true);
  };

  const handleCreate = () => {
    setNewService(emptyService);
    setIncludesInput("");
    setCreateDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (!selectedService) return;
    
    const includes = includesInput.split("\n").filter(line => line.trim() !== "");
    const { id, ...serviceData } = selectedService;
    
    updateServiceMutation.mutate({
      serviceId: id,
      updates: {
        ...serviceData,
        includes,
      },
    });
  };

  const handleSaveCreate = () => {
    const includes = includesInput.split("\n").filter(line => line.trim() !== "");
    
    createServiceMutation.mutate({
      ...newService,
      includes,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Package className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Gestión de Servicios</h1>
              <p className="text-muted-foreground">
                Administra los servicios disponibles para suscripción
              </p>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-4 flex-wrap">
              <span>Servicios ({filteredServices?.length || 0})</span>
              <div className="flex items-center gap-3">
                <div className="relative w-72">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar servicios..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                    data-testid="input-search-services"
                  />
                </div>
                <Button onClick={handleCreate} data-testid="button-create-service">
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo Servicio
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead>Frecuencia</TableHead>
                    <TableHead>Cuotas Máx.</TableHead>
                    <TableHead>Fechas</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredServices?.map((service) => (
                    <TableRow key={service.id} data-testid={`row-service-${service.id}`}>
                      <TableCell className="font-medium">
                        <Badge variant="outline">{service.code}</Badge>
                      </TableCell>
                      <TableCell>{service.name}</TableCell>
                      <TableCell className="font-semibold">
                        ${parseFloat(service.price).toLocaleString('es-CO')}
                      </TableCell>
                      <TableCell>
                        <Badge>{service.paymentFrequency}</Badge>
                      </TableCell>
                      <TableCell>{service.maxInstallments}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(service.startDate).toLocaleDateString('es-CO')} - {new Date(service.endDate).toLocaleDateString('es-CO')}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleEdit(service)}
                            data-testid={`button-edit-service-${service.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(service)}
                            data-testid={`button-delete-service-${service.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredServices?.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                        No se encontraron servicios
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-create-service">
            <DialogHeader>
              <DialogTitle>Crear Nuevo Servicio</DialogTitle>
              <DialogDescription>
                Ingresa la información del nuevo servicio
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="create-code">Código *</Label>
                  <Input
                    id="create-code"
                    value={newService.code}
                    onChange={(e) => setNewService({ ...newService, code: e.target.value })}
                    data-testid="input-create-code"
                    placeholder="SRV-001"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-name">Nombre *</Label>
                  <Input
                    id="create-name"
                    value={newService.name}
                    onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                    data-testid="input-create-name"
                    placeholder="Servicio Premium"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-description">Descripción *</Label>
                <Textarea
                  id="create-description"
                  value={newService.description}
                  onChange={(e) => setNewService({ ...newService, description: e.target.value })}
                  data-testid="textarea-create-description"
                  placeholder="Descripción del servicio..."
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="create-price">Precio *</Label>
                  <Input
                    id="create-price"
                    type="number"
                    value={newService.price}
                    onChange={(e) => setNewService({ ...newService, price: e.target.value })}
                    data-testid="input-create-price"
                    placeholder="100000"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-installments">Cuotas Máximas *</Label>
                  <Input
                    id="create-installments"
                    type="number"
                    value={newService.maxInstallments}
                    onChange={(e) => setNewService({ ...newService, maxInstallments: parseInt(e.target.value) || 1 })}
                    data-testid="input-create-installments"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="create-frequency">Frecuencia de Pago *</Label>
                  <Select
                    value={newService.paymentFrequency}
                    onValueChange={(value) => setNewService({ ...newService, paymentFrequency: value })}
                  >
                    <SelectTrigger data-testid="select-create-frequency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Diaria">Diaria</SelectItem>
                      <SelectItem value="Semanal">Semanal</SelectItem>
                      <SelectItem value="Quincenal">Quincenal</SelectItem>
                      <SelectItem value="Mensual">Mensual</SelectItem>
                      <SelectItem value="Trimestral">Trimestral</SelectItem>
                      <SelectItem value="Semestral">Semestral</SelectItem>
                      <SelectItem value="Anual">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-consecutive-digits">Dígitos de Consecutivo *</Label>
                  <Select
                    value={newService.consecutiveDigits.toString()}
                    onValueChange={(value) => setNewService({ ...newService, consecutiveDigits: parseInt(value) })}
                  >
                    <SelectTrigger data-testid="select-create-consecutive-digits">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="2">2 dígitos (10-99)</SelectItem>
                      <SelectItem value="3">3 dígitos (100-999)</SelectItem>
                      <SelectItem value="4">4 dígitos (1000-9999)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="create-start-date">Fecha de Inicio *</Label>
                  <Input
                    id="create-start-date"
                    type="date"
                    value={newService.startDate}
                    onChange={(e) => setNewService({ ...newService, startDate: e.target.value })}
                    data-testid="input-create-start-date"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="create-end-date">Fecha de Fin *</Label>
                  <Input
                    id="create-end-date"
                    type="date"
                    value={newService.endDate}
                    onChange={(e) => setNewService({ ...newService, endDate: e.target.value })}
                    data-testid="input-create-end-date"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-includes">Lo que incluye (una por línea)</Label>
                <Textarea
                  id="create-includes"
                  value={includesInput}
                  onChange={(e) => setIncludesInput(e.target.value)}
                  data-testid="textarea-create-includes"
                  placeholder="Soporte 24/7&#10;Acceso ilimitado&#10;Actualizaciones gratuitas"
                  rows={4}
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCreateDialogOpen(false);
                    setNewService(emptyService);
                    setIncludesInput("");
                  }}
                  data-testid="button-cancel-create"
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleSaveCreate}
                  disabled={createServiceMutation.isPending}
                  data-testid="button-save-create"
                >
                  {createServiceMutation.isPending ? "Creando..." : "Crear Servicio"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-edit-service">
            <DialogHeader>
              <DialogTitle>Editar Servicio</DialogTitle>
              <DialogDescription>
                Modifica la información del servicio
              </DialogDescription>
            </DialogHeader>
            {selectedService && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-code">Código *</Label>
                    <Input
                      id="edit-code"
                      value={selectedService.code}
                      onChange={(e) => setSelectedService({ ...selectedService, code: e.target.value })}
                      data-testid="input-edit-code"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-name">Nombre *</Label>
                    <Input
                      id="edit-name"
                      value={selectedService.name}
                      onChange={(e) => setSelectedService({ ...selectedService, name: e.target.value })}
                      data-testid="input-edit-name"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-description">Descripción *</Label>
                  <Textarea
                    id="edit-description"
                    value={selectedService.description}
                    onChange={(e) => setSelectedService({ ...selectedService, description: e.target.value })}
                    data-testid="textarea-edit-description"
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-price">Precio *</Label>
                    <Input
                      id="edit-price"
                      type="number"
                      value={selectedService.price}
                      onChange={(e) => setSelectedService({ ...selectedService, price: e.target.value })}
                      data-testid="input-edit-price"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-installments">Cuotas Máximas *</Label>
                    <Input
                      id="edit-installments"
                      type="number"
                      value={selectedService.maxInstallments}
                      onChange={(e) => setSelectedService({ ...selectedService, maxInstallments: parseInt(e.target.value) || 1 })}
                      data-testid="input-edit-installments"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-frequency">Frecuencia de Pago *</Label>
                    <Select
                      value={selectedService.paymentFrequency}
                      onValueChange={(value) => setSelectedService({ ...selectedService, paymentFrequency: value })}
                    >
                      <SelectTrigger data-testid="select-edit-frequency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Diaria">Diaria</SelectItem>
                        <SelectItem value="Semanal">Semanal</SelectItem>
                        <SelectItem value="Quincenal">Quincenal</SelectItem>
                        <SelectItem value="Mensual">Mensual</SelectItem>
                        <SelectItem value="Trimestral">Trimestral</SelectItem>
                        <SelectItem value="Semestral">Semestral</SelectItem>
                        <SelectItem value="Anual">Anual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-consecutive-digits">Dígitos de Consecutivo *</Label>
                    <Select
                      value={selectedService.consecutiveDigits.toString()}
                      onValueChange={(value) => setSelectedService({ ...selectedService, consecutiveDigits: parseInt(value) })}
                    >
                      <SelectTrigger data-testid="select-edit-consecutive-digits">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2">2 dígitos (10-99)</SelectItem>
                        <SelectItem value="3">3 dígitos (100-999)</SelectItem>
                        <SelectItem value="4">4 dígitos (1000-9999)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-start-date">Fecha de Inicio *</Label>
                    <Input
                      id="edit-start-date"
                      type="date"
                      value={selectedService.startDate.split('T')[0]}
                      onChange={(e) => setSelectedService({ ...selectedService, startDate: e.target.value })}
                      data-testid="input-edit-start-date"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-end-date">Fecha de Fin *</Label>
                    <Input
                      id="edit-end-date"
                      type="date"
                      value={selectedService.endDate.split('T')[0]}
                      onChange={(e) => setSelectedService({ ...selectedService, endDate: e.target.value })}
                      data-testid="input-edit-end-date"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-includes">Lo que incluye (una por línea)</Label>
                  <Textarea
                    id="edit-includes"
                    value={includesInput}
                    onChange={(e) => setIncludesInput(e.target.value)}
                    data-testid="textarea-edit-includes"
                    rows={4}
                  />
                </div>
                
                <ConsecutiveStats serviceId={selectedService.id} digits={selectedService.consecutiveDigits} />
                
                <div className="flex justify-end gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditDialogOpen(false);
                      setSelectedService(null);
                      setIncludesInput("");
                    }}
                    data-testid="button-cancel-edit"
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleSaveEdit}
                    disabled={updateServiceMutation.isPending}
                    data-testid="button-save-edit"
                  >
                    {updateServiceMutation.isPending ? "Guardando..." : "Guardar Cambios"}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent data-testid="dialog-delete-service">
            <AlertDialogHeader>
              <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer. Esto eliminará permanentemente el servicio
                <span className="font-semibold"> {selectedService?.name}</span>.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-delete">Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => selectedService && deleteServiceMutation.mutate(selectedService.id)}
                data-testid="button-confirm-delete"
              >
                {deleteServiceMutation.isPending ? "Eliminando..." : "Eliminar"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
