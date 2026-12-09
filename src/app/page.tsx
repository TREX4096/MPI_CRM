import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-3xl font-semibold text-slate-900">Family Land Registry</h1>
      <p className="max-w-md text-sm text-slate-600">
        A private, bilingual record of family land, ownership, documents and legal matters for
        authorized family members only. This is a recordkeeping and monitoring tool, not a
        government land-record system or a substitute for professional legal advice.
      </p>
      <div className="flex gap-3">
        <Link href="/login" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
          Sign in
        </Link>
        <Link href="/signup" className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-100">
          Request access
        </Link>
      </div>
    </main>
  );
}
