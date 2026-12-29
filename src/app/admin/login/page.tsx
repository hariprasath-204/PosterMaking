import { EmailLoginForm } from "@/components/auth/EmailLoginForm";

export default function AdminLoginPage() {
  return (
    <EmailLoginForm
      role="admin"
      title="Admin Sign In"
      subtitle="Sign in with your coordinator email and password."
      redirectTo="/admin"
    />
  );
}
