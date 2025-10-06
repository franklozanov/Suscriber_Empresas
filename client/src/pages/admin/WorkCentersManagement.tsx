import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  insertWorkCenterSchema, 
  insertSalespersonSchema,
  type InsertWorkCenter, 
  type InsertSalesperson,
  type WorkCenter, 
  type Salesperson,
  type User 
} from "@shared/schema";
import { Plus, Pencil, Trash2, Search, Building2, MapPin, Users } from "lucide-react";
import { z } from "zod";

type WorkCenterWithResponsible = WorkCenter & { responsible: User | null };
type SalespersonWithDetails = Salesperson & { user: User | null; workCenter: WorkCenter | null };

const workCenterFormSchema = insertWorkCenterSchema.omit({ createdBy: true });
const salespersonFormSchema = insertSalespersonSchema;

export default function WorkCentersManagement() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [salespersonSearchTerm, setSalespersonSearchTerm] = useState("");
  const [isCreateWCDialogOpen, setIsCreateWCDialogOpen] = useState(false);
  const [isEditWCDialogOpen, setIsEditWCDialogOpen] = useState(false);
  const [isCreateSPDialogOpen, setIsCreateSPDialogOpen] = useState(false);
  const [isEditSPDialogOpen, setIsEditSPDialogOpen] = useState(false);
  const [selectedWorkCenter, setSelectedWorkCenter] = useState<WorkCenterWithResponsible | null>(null);
  const [selectedSalesperson, setSelectedSalesperson] = useState<SalespersonWithDetails | null>(null);

  const { data: workCenters = [], isLoading: loadingWC } = useQuery<WorkCenterWithResponsible[]>({
    queryKey: ["/api/admin/work-centers"],
  });

  const { data: salespeople = [], isLoading: loadingSP } = useQuery<SalespersonWithDetails[]>({
    queryKey: ["/api/admin/salespeople"],
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
  });

  const createWCForm = useForm<z.infer<typeof workCenterFormSchema>>({
    resolver: zodResolver(workCenterFormSchema),
    defaultValues: {
      name: "",
      code: "",
      address: "",
      city: "",
      department: "",
      phone: "",
      responsibleId: undefined,
    },
  });

  const editWCForm = useForm<z.infer<typeof workCenterFormSchema>>({
    resolver: zodResolver(workCenterFormSchema),
  });

  const createSPForm = useForm<z.infer<typeof salespersonFormSchema>>({
    resolver: zodResolver(salespersonFormSchema),
    defaultValues: {
      userId: "",
      workCenterId: "",
      role: "Vendedor",
    },
  });

  const editSPForm = useForm<z.infer<typeof salespersonFormSchema>>({
    resolver: zodResolver(salespersonFormSchema),
  });

  const createWCMutation = useMutation({
    mutationFn: async (data: z.infer<typeof workCenterFormSchema>) => {
      return await apiRequest("POST", "/api/admin/work-centers", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/work-centers"] });
      setIsCreateWCDialogOpen(false);
      createWCForm.reset();
      toast({
        title: "Centro creado",
        description: "El centro de trabajo ha sido creado exitosamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear el centro de trabajo",
        variant: "destructive",
      });
    },
  });

  const updateWCMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertWorkCenter> }) => {
      return await apiRequest("PATCH", `/api/admin/work-centers/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/work-centers"] });
      setIsEditWCDialogOpen(false);
      setSelectedWorkCenter(null);
      toast({
        title: "Centro actualizado",
        description: "El centro de trabajo ha sido actualizado exitosamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el centro de trabajo",
        variant: "destructive",
      });
    },
  });

  const deleteWCMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/admin/work-centers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/work-centers"] });
      toast({
        title: "Centro eliminado",
        description: "El centro de trabajo ha sido eliminado exitosamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar el centro de trabajo",
        variant: "destructive",
      });
    },
  });

  const createSPMutation = useMutation({
    mutationFn: async (data: z.infer<typeof salespersonFormSchema>) => {
      return await apiRequest("POST", "/api/admin/salespeople", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/salespeople"] });
      setIsCreateSPDialogOpen(false);
      createSPForm.reset();
      toast({
        title: "Vendedor creado",
        description: "El vendedor ha sido asignado exitosamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear el vendedor",
        variant: "destructive",
      });
    },
  });

  const updateSPMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertSalesperson> }) => {
      return await apiRequest("PATCH", `/api/admin/salespeople/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/salespeople"] });
      setIsEditSPDialogOpen(false);
      setSelectedSalesperson(null);
      toast({
        title: "Vendedor actualizado",
        description: "El vendedor ha sido actualizado exitosamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el vendedor",
        variant: "destructive",
      });
    },
  });

  const deleteSPMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/admin/salespeople/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/salespeople"] });
      toast({
        title: "Vendedor eliminado",
        description: "El vendedor ha sido eliminado exitosamente",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar el vendedor",
        variant: "destructive",
      });
    },
  });

  const filteredWorkCenters = workCenters.filter((wc) =>
    wc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    wc.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    wc.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    wc.department?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSalespeople = salespeople.filter((sp) =>
    sp.user?.fullName.toLowerCase().includes(salespersonSearchTerm.toLowerCase()) ||
    sp.workCenter?.name.toLowerCase().includes(salespersonSearchTerm.toLowerCase()) ||
    sp.role.toLowerCase().includes(salespersonSearchTerm.toLowerCase())
  );

  const handleEditWC = (workCenter: WorkCenterWithResponsible) => {
    setSelectedWorkCenter(workCenter);
    editWCForm.reset({
      name: workCenter.name,
      code: workCenter.code,
      address: workCenter.address || "",
      city: workCenter.city || "",
      department: workCenter.department || "",
      phone: workCenter.phone || "",
      responsibleId: workCenter.responsibleId || undefined,
    });
    setIsEditWCDialogOpen(true);
  };

  const handleDeleteWC = (id: string) => {
    if (confirm("¿Estás seguro de que deseas eliminar este centro de trabajo?")) {
      deleteWCMutation.mutate(id);
    }
  };

  const handleEditSP = (salesperson: SalespersonWithDetails) => {
    setSelectedSalesperson(salesperson);
    editSPForm.reset({
      userId: salesperson.userId,
      workCenterId: salesperson.workCenterId,
      role: salesperson.role || "Vendedor",
    });
    setIsEditSPDialogOpen(true);
  };

  const handleDeleteSP = (id: string) => {
    if (confirm("¿Estás seguro de que deseas eliminar este vendedor?")) {
      deleteSPMutation.mutate(id);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Centros de Trabajo</h1>
          <p className="text-muted-foreground">Gestiona los centros de trabajo y vendedores</p>
        </div>
      </div>

      <Tabs defaultValue="work-centers" className="w-full">
        <TabsList>
          <TabsTrigger value="work-centers" data-testid="tab-work-centers">
            <Building2 className="h-4 w-4 mr-2" />
            Centros de Trabajo
          </TabsTrigger>
          <TabsTrigger value="salespeople" data-testid="tab-salespeople">
            <Users className="h-4 w-4 mr-2" />
            Vendedores
          </TabsTrigger>
        </TabsList>

        <TabsContent value="work-centers" className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => setIsCreateWCDialogOpen(true)}
              data-testid="button-create-work-center"
            >
              <Plus className="h-4 w-4 mr-2" />
              Crear Centro
            </Button>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1">
                  <CardTitle>Lista de Centros</CardTitle>
                  <CardDescription>
                    {filteredWorkCenters.length} centro(s) de trabajo
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 w-full max-w-sm">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nombre, código, ciudad o departamento..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    data-testid="input-search-work-centers"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loadingWC ? (
                <div className="text-center py-8 text-muted-foreground">Cargando...</div>
              ) : filteredWorkCenters.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No se encontraron centros de trabajo
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código</TableHead>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Departamento</TableHead>
                      <TableHead>Ciudad</TableHead>
                      <TableHead>Responsable</TableHead>
                      <TableHead>Teléfono</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredWorkCenters.map((workCenter) => (
                      <TableRow key={workCenter.id} data-testid={`row-work-center-${workCenter.id}`}>
                        <TableCell>
                          <Badge variant="outline" data-testid={`badge-code-${workCenter.id}`}>
                            {workCenter.code}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium" data-testid={`text-name-${workCenter.id}`}>
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                            {workCenter.name}
                          </div>
                        </TableCell>
                        <TableCell data-testid={`text-department-${workCenter.id}`}>
                          {workCenter.department ? (
                            <div className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-muted-foreground" />
                              {workCenter.department}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell data-testid={`text-city-${workCenter.id}`}>
                          {workCenter.city || <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell data-testid={`text-responsible-${workCenter.id}`}>
                          {workCenter.responsible ? (
                            <div>
                              <div className="font-medium">{workCenter.responsible.fullName}</div>
                              <div className="text-sm text-muted-foreground">
                                {workCenter.responsible.email}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">Sin asignar</span>
                          )}
                        </TableCell>
                        <TableCell data-testid={`text-phone-${workCenter.id}`}>
                          {workCenter.phone || <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditWC(workCenter)}
                              data-testid={`button-edit-wc-${workCenter.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteWC(workCenter.id)}
                              data-testid={`button-delete-wc-${workCenter.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="salespeople" className="space-y-4">
          <div className="flex justify-end">
            <Button
              onClick={() => setIsCreateSPDialogOpen(true)}
              data-testid="button-create-salesperson"
            >
              <Plus className="h-4 w-4 mr-2" />
              Asignar Vendedor
            </Button>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <div className="flex-1">
                  <CardTitle>Lista de Vendedores</CardTitle>
                  <CardDescription>
                    {filteredSalespeople.length} vendedor(es) asignado(s)
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 w-full max-w-sm">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por nombre, centro o rol..."
                    value={salespersonSearchTerm}
                    onChange={(e) => setSalespersonSearchTerm(e.target.value)}
                    data-testid="input-search-salespeople"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loadingSP ? (
                <div className="text-center py-8 text-muted-foreground">Cargando...</div>
              ) : filteredSalespeople.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No se encontraron vendedores asignados
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vendedor</TableHead>
                      <TableHead>Centro de Trabajo</TableHead>
                      <TableHead>Rol</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSalespeople.map((salesperson) => (
                      <TableRow key={salesperson.id} data-testid={`row-salesperson-${salesperson.id}`}>
                        <TableCell data-testid={`text-sp-user-${salesperson.id}`}>
                          {salesperson.user ? (
                            <div>
                              <div className="font-medium">{salesperson.user.fullName}</div>
                              <div className="text-sm text-muted-foreground">
                                {salesperson.user.email}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">Usuario no encontrado</span>
                          )}
                        </TableCell>
                        <TableCell data-testid={`text-sp-wc-${salesperson.id}`}>
                          {salesperson.workCenter ? (
                            <div className="flex items-center gap-2">
                              <Building2 className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <div className="font-medium">{salesperson.workCenter.name}</div>
                                <div className="text-sm text-muted-foreground">
                                  {salesperson.workCenter.code}
                                </div>
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">Centro no encontrado</span>
                          )}
                        </TableCell>
                        <TableCell data-testid={`text-sp-role-${salesperson.id}`}>
                          <Badge variant="secondary">{salesperson.role}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditSP(salesperson)}
                              data-testid={`button-edit-sp-${salesperson.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteSP(salesperson.id)}
                              data-testid={`button-delete-sp-${salesperson.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Work Center Dialog */}
      <Dialog open={isCreateWCDialogOpen} onOpenChange={setIsCreateWCDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Crear Centro de Trabajo</DialogTitle>
            <DialogDescription>
              Ingresa la información del nuevo centro de trabajo
            </DialogDescription>
          </DialogHeader>
          <Form {...createWCForm}>
            <form
              onSubmit={createWCForm.handleSubmit((data) => createWCMutation.mutate(data))}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={createWCForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Código *</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-create-wc-code" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createWCForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre *</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-create-wc-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createWCForm.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Departamento</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} data-testid="input-create-wc-department" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createWCForm.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ciudad</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} data-testid="input-create-wc-city" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createWCForm.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Dirección</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} data-testid="input-create-wc-address" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createWCForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Teléfono</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} data-testid="input-create-wc-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={createWCForm.control}
                  name="responsibleId"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Responsable</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""}>
                        <FormControl>
                          <SelectTrigger data-testid="select-create-wc-responsible">
                            <SelectValue placeholder="Seleccionar responsable" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="">Sin responsable</SelectItem>
                          {users.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.fullName} ({user.email})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateWCDialogOpen(false)}
                  data-testid="button-cancel-create-wc"
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={createWCMutation.isPending} data-testid="button-submit-create-wc">
                  {createWCMutation.isPending ? "Creando..." : "Crear Centro"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Work Center Dialog */}
      <Dialog open={isEditWCDialogOpen} onOpenChange={setIsEditWCDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar Centro de Trabajo</DialogTitle>
            <DialogDescription>
              Actualiza la información del centro de trabajo
            </DialogDescription>
          </DialogHeader>
          <Form {...editWCForm}>
            <form
              onSubmit={editWCForm.handleSubmit((data) =>
                selectedWorkCenter &&
                updateWCMutation.mutate({ id: selectedWorkCenter.id, data })
              )}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={editWCForm.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Código *</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-edit-wc-code" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editWCForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre *</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-edit-wc-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editWCForm.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Departamento</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} data-testid="input-edit-wc-department" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editWCForm.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ciudad</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} data-testid="input-edit-wc-city" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editWCForm.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Dirección</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} data-testid="input-edit-wc-address" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editWCForm.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Teléfono</FormLabel>
                      <FormControl>
                        <Input {...field} value={field.value || ""} data-testid="input-edit-wc-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editWCForm.control}
                  name="responsibleId"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Responsable</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value || ""}>
                        <FormControl>
                          <SelectTrigger data-testid="select-edit-wc-responsible">
                            <SelectValue placeholder="Seleccionar responsable" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="">Sin responsable</SelectItem>
                          {users.map((user) => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.fullName} ({user.email})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditWCDialogOpen(false)}
                  data-testid="button-cancel-edit-wc"
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={updateWCMutation.isPending} data-testid="button-submit-edit-wc">
                  {updateWCMutation.isPending ? "Actualizando..." : "Actualizar Centro"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Create Salesperson Dialog */}
      <Dialog open={isCreateSPDialogOpen} onOpenChange={setIsCreateSPDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Asignar Vendedor</DialogTitle>
            <DialogDescription>
              Asigna un usuario como vendedor a un centro de trabajo
            </DialogDescription>
          </DialogHeader>
          <Form {...createSPForm}>
            <form
              onSubmit={createSPForm.handleSubmit((data) => createSPMutation.mutate(data))}
              className="space-y-4"
            >
              <FormField
                control={createSPForm.control}
                name="userId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Usuario *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-sp-user">
                          <SelectValue placeholder="Seleccionar usuario" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.fullName} ({user.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createSPForm.control}
                name="workCenterId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Centro de Trabajo *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-create-sp-wc">
                          <SelectValue placeholder="Seleccionar centro" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {workCenters.map((wc) => (
                          <SelectItem key={wc.id} value={wc.id}>
                            {wc.name} ({wc.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={createSPForm.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rol</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-create-sp-role" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateSPDialogOpen(false)}
                  data-testid="button-cancel-create-sp"
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={createSPMutation.isPending} data-testid="button-submit-create-sp">
                  {createSPMutation.isPending ? "Asignando..." : "Asignar Vendedor"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Salesperson Dialog */}
      <Dialog open={isEditSPDialogOpen} onOpenChange={setIsEditSPDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Vendedor</DialogTitle>
            <DialogDescription>
              Actualiza la información del vendedor
            </DialogDescription>
          </DialogHeader>
          <Form {...editSPForm}>
            <form
              onSubmit={editSPForm.handleSubmit((data) =>
                selectedSalesperson &&
                updateSPMutation.mutate({ id: selectedSalesperson.id, data })
              )}
              className="space-y-4"
            >
              <FormField
                control={editSPForm.control}
                name="userId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Usuario *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-sp-user">
                          <SelectValue placeholder="Seleccionar usuario" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.fullName} ({user.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editSPForm.control}
                name="workCenterId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Centro de Trabajo *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-edit-sp-wc">
                          <SelectValue placeholder="Seleccionar centro" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {workCenters.map((wc) => (
                          <SelectItem key={wc.id} value={wc.id}>
                            {wc.name} ({wc.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={editSPForm.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rol</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-edit-sp-role" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditSPDialogOpen(false)}
                  data-testid="button-cancel-edit-sp"
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={updateSPMutation.isPending} data-testid="button-submit-edit-sp">
                  {updateSPMutation.isPending ? "Actualizando..." : "Actualizar Vendedor"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
