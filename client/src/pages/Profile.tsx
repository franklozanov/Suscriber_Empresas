import { ProfileForm } from "@/components/ProfileForm";

export default function Profile() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Mi Perfil</h1>
          <p className="text-muted-foreground">
            Actualiza tu información personal y de identificación
          </p>
        </div>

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
      </div>
    </div>
  );
}
