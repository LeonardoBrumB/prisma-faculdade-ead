import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { SiteHeader } from "@/components/Shell";
import { LoginForm } from "@/components/Forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entrar | Prisma" };

export default async function Entrar() {
  const u = await getUser();
  if (u) redirect(homeFor(u.role));
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-5xl gap-10 px-5 py-14 md:px-8 md:py-24 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight md:text-6xl">Portal Prisma</h1>
          <p className="mt-5 max-w-sm text-lg text-soft">Entre e vá direto ao seu ambiente.</p>
          <details className="mt-8 rounded-2xl border-2 border-dashed border-ink/50 p-4 text-sm">
            <summary className="cursor-pointer font-bold">Ver contas de demonstração</summary>
            <p className="mt-3 text-soft">Senha de todas: demo1234</p>
            <ul className="mt-2 space-y-1 text-soft">
              <li>aluno@prisma.demo</li>
              <li>professor@prisma.demo</li>
              <li>gerencia@prisma.demo</li>
            </ul>
          </details>
        </div>
        <div className="rounded-3xl border-2 border-ink bg-surface p-6 shadow-[8px_8px_0_var(--pink)] md:p-8"><LoginForm /></div>
      </main>
    </>
  );
}
