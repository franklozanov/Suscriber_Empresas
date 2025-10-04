import { ProfileForm } from "../ProfileForm";

export default function ProfileFormExample() {
  return (
    <div className="p-4 max-w-2xl">
      <ProfileForm
        initialData={{
          fullName: "Juan Pérez",
          email: "juan@example.com",
          phone: "+57 300 123 4567",
          documentType: "CC",
          documentNumber: "1234567890",
        }}
        onSubmit={(data) => console.log("Form submitted:", data)}
      />
    </div>
  );
}
