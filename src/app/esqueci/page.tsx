import { SiteHeader } from "@/components/Shell";
import { ResetForm } from "@/components/PasswordForms";

export const metadata = { title: "Redefinir senha | Prisma" };

export default function Esqueci() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-5xl gap-10 px-5 py-14 md:px-8 md:py-24 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight md:text-6xl">Redefinir senha</h1>
          <p className="mt-5 max-w-sm text-lg text-soft">Informe o e-mail da sua conta. Enviamos um código de 6 números que vale por 15 minutos e só funciona uma vez.</p>
          <aside className="mt-8 rounded-2xl border-2 border-dashed border-ink/50 p-5 text-sm text-soft">
            As três contas de demonstração do login têm senha fixa e não podem ser redefinidas. Para testar, peça à gerência para criar um usuário com e-mail terminado em @prisma.demo.
          </aside>
        </div>
        <div className="rounded-3xl border-2 border-ink bg-surface p-6 shadow-[8px_8px_0_var(--pink)] md:p-8"><ResetForm /></div>
      </main>
    </>
  );
}
