import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Sign in | MPI ERP" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center">
        <h2 className="text-lg font-semibold">Sign in to your account</h2>
        <p className="text-sm text-muted-foreground">
          Use the credentials provided by your institution administrator.
        </p>
      </div>
      <LoginForm next={next && next.startsWith("/") ? next : "/dashboard"} />
    </div>
  );
}
