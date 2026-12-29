import { EmailLoginForm } from "@/components/auth/EmailLoginForm";

export default function JudgeLoginPage() {
  return (
    <EmailLoginForm
      role="judge"
      title="Judge Sign In"
      subtitle="Sign in with the judge account created by the admin."
      redirectTo="/judge"
    />
  );
}
