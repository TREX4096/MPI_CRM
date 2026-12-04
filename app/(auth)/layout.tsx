import Image from "next/image";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--brand-burgundy)] p-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Image
            src="/branding/mpi-logo.webp"
            alt="Magadh Professional Institute"
            width={88}
            height={88}
            priority
          />
          <div>
            <p className="text-sm font-medium tracking-wide text-[var(--brand-gold)] uppercase">
              Magadh Professional Institute
            </p>
            <h1 className="text-xl font-semibold text-white">Academic &amp; OBE ERP</h1>
          </div>
        </div>

        <div className="w-full rounded-xl border border-white/10 bg-card p-6 shadow-lg">
          {children}
        </div>
      </div>
    </div>
  );
}
