import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Shield, Plus, Edit, Trash2, Loader2, Check, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Role {
  id: string;
  name: string;
  description: string;
  isSystemRole: boolean;
  createdAt: string;
}

interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  description: string;
}

interface RoleWithPermissions extends Role {
  permissions?: Permission[];
}

export default function RolesPermissionsManagement() {
  const { toast } = useToast();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [permissionsDialogOpen, setPermissionsDialogOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleWithPermissions | null>(null);
  const [newRole, setNewRole] = useState({ name: "", description: "" });

  const { data: roles = [], isLoading: rolesLoading } = useQuery<Role[]>({
    queryKey: ["/api/admin/roles"],
  });

  const { data: permissions = [] } = useQuery<Permission[]>({
    queryKey: ["/api/admin/permissions"],
  });

  const createRoleMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      await apiRequest("POST", "/api/admin/roles", { ...data, isSystemRole: false });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/roles"] });
      setCreateDialogOpen(false);
      setNewRole({ name: "", description: "" });
      toast({
        title: "Rol creado",
        description: "El rol ha sido creado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear el rol",
        variant: "destructive",
      });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async (data: { id: string; name: string; description: string }) => {
      await apiRequest("PATCH", `/api/admin/roles/${data.id}`, {
        name: data.name,
        description: data.description,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/roles"] });
      setEditDialogOpen(false);
      setSelectedRole(null);
      toast({
        title: "Rol actualizado",
        description: "El rol ha sido actualizado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo actualizar el rol",
        variant: "destructive",
      });
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/admin/roles/${id}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/roles"] });
      setDeleteDialogOpen(false);
      setSelectedRole(null);
      toast({
        title: "Rol eliminado",
        description: "El rol ha sido eliminado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo eliminar el rol",
        variant: "destructive",
      });
    },
  });

  const assignPermissionMutation = useMutation({
    mutationFn: async (data: { roleId: string; permissionId: string }) => {
      await apiRequest("POST", `/api/admin/roles/${data.roleId}/permissions`, {
        permissionId: data.permissionId,
      });
    },
    onSuccess: () => {
      if (selectedRole) {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/roles", selectedRole.id] });
        loadRoleWithPermissions(selectedRole.id);
      }
      toast({
        title: "Permiso asignado",
        description: "El permiso ha sido asignado al rol exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo asignar el permiso",
        variant: "destructive",
      });
    },
  });

  const removePermissionMutation = useMutation({
    mutationFn: async (data: { roleId: string; permissionId: string }) => {
      await apiRequest(
        "DELETE",
        `/api/admin/roles/${data.roleId}/permissions/${data.permissionId}`,
        {}
      );
    },
    onSuccess: () => {
      if (selectedRole) {
        loadRoleWithPermissions(selectedRole.id);
      }
      toast({
        title: "Permiso removido",
        description: "El permiso ha sido removido del rol exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo remover el permiso",
        variant: "destructive",
      });
    },
  });

  const loadRoleWithPermissions = async (roleId: string) => {
    try {
      const response = await fetch(`/api/admin/roles/${roleId}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error("Error al cargar permisos");
      const data = await response.json();
      setSelectedRole(data);
    } catch (error) {
      console.error("Error loading role permissions:", error);
    }
  };

  const handleEdit = (role: Role) => {
    setSelectedRole(role);
    setEditDialogOpen(true);
  };

  const handleDelete = (role: Role) => {
    if (role.isSystemRole) {
      toast({
        title: "No permitido",
        description: "Los roles del sistema no se pueden eliminar",
        variant: "destructive",
      });
      return;
    }
    setSelectedRole(role);
    setDeleteDialogOpen(true);
  };

  const handleManagePermissions = async (role: Role) => {
    await loadRoleWithPermissions(role.id);
    setPermissionsDialogOpen(true);
  };

  const handleTogglePermission = async (permissionId: string, isAssigned: boolean) => {
    if (!selectedRole) return;

    if (isAssigned) {
      removePermissionMutation.mutate({
        roleId: selectedRole.id,
        permissionId,
      });
    } else {
      assignPermissionMutation.mutate({
        roleId: selectedRole.id,
        permissionId,
      });
    }
  };

  const isPermissionAssigned = (permissionId: string) => {
    return selectedRole?.permissions?.some((p) => p.id === permissionId) || false;
  };

  const groupedPermissions = permissions.reduce((acc, permission) => {
    if (!acc[permission.resource]) {
      acc[permission.resource] = [];
    }
    acc[permission.resource].push(permission);
    return acc;
  }, {} as Record<string, Permission[]>);

  if (rolesLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Roles y Permisos</h1>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} data-testid="button-create-role">
          <Plus className="h-4 w-4 mr-2" />
          Nuevo Rol
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Roles del Sistema</CardTitle>
          <CardDescription>
            Gestiona los roles y permisos de los usuarios
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((role) => (
                  <TableRow key={role.id} data-testid={`row-role-${role.id}`}>
                    <TableCell className="font-medium">{role.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {role.description}
                    </TableCell>
                    <TableCell>
                      <Badge variant={role.isSystemRole ? "default" : "secondary"}>
                        {role.isSystemRole ? "Sistema" : "Personalizado"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleManagePermissions(role)}
                          data-testid={`button-permissions-${role.id}`}
                        >
                          <Shield className="h-4 w-4" />
                        </Button>
                        {!role.isSystemRole && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleEdit(role)}
                              data-testid={`button-edit-role-${role.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDelete(role)}
                              data-testid={`button-delete-role-${role.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {roles.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      No hay roles registrados
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent data-testid="dialog-create-role">
          <DialogHeader>
            <DialogTitle>Crear Nuevo Rol</DialogTitle>
            <DialogDescription>
              Define un nuevo rol para asignar permisos específicos
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="create-name">Nombre del Rol</Label>
              <Input
                id="create-name"
                value={newRole.name}
                onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
                placeholder="Ej: Supervisor, Contador, etc."
                data-testid="input-create-role-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-description">Descripción</Label>
              <Textarea
                id="create-description"
                value={newRole.description}
                onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                placeholder="Descripción del rol y sus responsabilidades"
                data-testid="textarea-create-role-description"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateDialogOpen(false);
                setNewRole({ name: "", description: "" });
              }}
              data-testid="button-cancel-create-role"
            >
              Cancelar
            </Button>
            <Button
              onClick={() => createRoleMutation.mutate(newRole)}
              disabled={!newRole.name || !newRole.description || createRoleMutation.isPending}
              data-testid="button-save-create-role"
            >
              {createRoleMutation.isPending ? "Creando..." : "Crear Rol"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent data-testid="dialog-edit-role">
          <DialogHeader>
            <DialogTitle>Editar Rol</DialogTitle>
            <DialogDescription>
              Modifica la información del rol
            </DialogDescription>
          </DialogHeader>
          {selectedRole && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nombre del Rol</Label>
                <Input
                  id="edit-name"
                  value={selectedRole.name}
                  onChange={(e) => setSelectedRole({ ...selectedRole, name: e.target.value })}
                  data-testid="input-edit-role-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-description">Descripción</Label>
                <Textarea
                  id="edit-description"
                  value={selectedRole.description}
                  onChange={(e) =>
                    setSelectedRole({ ...selectedRole, description: e.target.value })
                  }
                  data-testid="textarea-edit-role-description"
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditDialogOpen(false);
                setSelectedRole(null);
              }}
              data-testid="button-cancel-edit-role"
            >
              Cancelar
            </Button>
            <Button
              onClick={() => {
                if (selectedRole) {
                  updateRoleMutation.mutate({
                    id: selectedRole.id,
                    name: selectedRole.name,
                    description: selectedRole.description,
                  });
                }
              }}
              disabled={updateRoleMutation.isPending}
              data-testid="button-save-edit-role"
            >
              {updateRoleMutation.isPending ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent data-testid="dialog-delete-role">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El rol "{selectedRole?.name}" será eliminado
              permanentemente y los usuarios perderán este rol.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete-role">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selectedRole && deleteRoleMutation.mutate(selectedRole.id)}
              data-testid="button-confirm-delete-role"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={permissionsDialogOpen} onOpenChange={setPermissionsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto" data-testid="dialog-manage-permissions">
          <DialogHeader>
            <DialogTitle>Gestionar Permisos: {selectedRole?.name}</DialogTitle>
            <DialogDescription>
              Asigna o remueve permisos para este rol
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {Object.entries(groupedPermissions).map(([resource, perms]) => (
              <div key={resource} className="space-y-3">
                <h3 className="text-sm font-semibold uppercase text-muted-foreground">
                  {resource}
                </h3>
                <div className="space-y-2">
                  {perms.map((permission) => {
                    const isAssigned = isPermissionAssigned(permission.id);
                    return (
                      <div
                        key={permission.id}
                        className="flex items-start gap-3 p-3 rounded-lg border hover-elevate"
                        data-testid={`permission-${permission.id}`}
                      >
                        <Checkbox
                          id={permission.id}
                          checked={isAssigned}
                          onCheckedChange={() => handleTogglePermission(permission.id, isAssigned)}
                          disabled={
                            assignPermissionMutation.isPending ||
                            removePermissionMutation.isPending
                          }
                          data-testid={`checkbox-permission-${permission.id}`}
                        />
                        <div className="flex-1">
                          <label
                            htmlFor={permission.id}
                            className="text-sm font-medium cursor-pointer"
                          >
                            {permission.name}
                          </label>
                          <p className="text-xs text-muted-foreground">
                            {permission.description}
                          </p>
                        </div>
                        {isAssigned && <Check className="h-4 w-4 text-primary" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                setPermissionsDialogOpen(false);
                setSelectedRole(null);
              }}
              data-testid="button-close-permissions"
            >
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
