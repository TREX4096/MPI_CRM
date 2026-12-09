import Link from "next/link";

export default function SignUpSuccessPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-semibold text-slate-900">Account created</h1>
      <p className="max-w-sm text-sm text-slate-600">
        Ask a family admin to approve your membership. You will not see any family records until an
        existing admin adds you to a family workspace with a role.
      </p>
      <Link href="/login" className="text-sm font-medium text-slate-900 underline">
        Back to sign in
      </Link>
    </main>
  );
}
