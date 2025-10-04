import { useState } from "react";
import { ProfileForm } from "@/components/ProfileForm";
import { SecuritySettings } from "@/components/SecuritySettings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Profile() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Mi Perfil</h1>
          <p className="text-muted-foreground">
            Actualiza tu información personal y configuración de seguridad
          </p>
        </div>

        <Tabs defaultValue="personal" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="personal" data-testid="tab-personal-info">
              Información Personal
            </TabsTrigger>
            <TabsTrigger value="security" data-testid="tab-security">
              Seguridad
            </TabsTrigger>
          </TabsList>

          <TabsContent value="personal">
            <ProfileForm
              initialData={{
                fullName: "Juan Pérez García",
                email: "juan.perez@example.com",
                phone: "+57 300 123 4567",
                documentType: "CC",
                documentNumber: "1234567890",
              }}
              onSubmit={(data) => console.log("Profile updated:", data)}
            />
          </TabsContent>

          <TabsContent value="security">
            <SecuritySettings />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
