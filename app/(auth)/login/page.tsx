import { LoginForm } from "@/components/auth/login-form";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const metadata = { title: "Sign in | MPI ERP" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <h2 className="text-lg font-semibold">Sign in to your account</h2>
        <p className="text-sm text-muted-foreground">
          Use the credentials provided by your institution administrator.
        </p>
      </div>
      {error === "invalid-reset-link" ? (
        <Alert variant="destructive">
          <AlertDescription>
            That password reset link is invalid or has expired. Request a new one from the
            &quot;Forgot password?&quot; link below.
          </AlertDescription>
        </Alert>
      ) : null}
      <LoginForm next={next && next.startsWith("/") ? next : "/dashboard"} />
    </div>
  );
}
