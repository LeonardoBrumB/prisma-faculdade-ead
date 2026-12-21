import { redirect } from "next/navigation";
import { getUser, homeFor } from "@/lib/auth";
import { PortalHeader } from "@/components/Shell";
import { ChangePasswordForm } from "@/components/PasswordForms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Minha conta | Prisma" };

const roleLabel = { aluno: "Aluno", professor: "Professor", gerencia: "Gerência" } as const;

export default async function Conta() {
  const user = await getUser();
  if (!user) redirect("/entrar");
  return (
    <>
      <PortalHeader user={user} links={[[homeFor(user.role), "Início do portal"]]} />
      <main className="mx-auto max-w-2xl px-5 py-12 md:px-8 md:py-16">
        <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight md:text-6xl">Minha conta</h1>
        <dl className="mt-8 grid gap-4 rounded-3xl border-2 border-ink bg-surface p-6 sm:grid-cols-3">
          <div><dt className="text-sm text-soft">Nome</dt><dd className="font-bold">{user.name}</dd></div>
          <div><dt className="text-sm text-soft">E-mail</dt><dd className="break-all font-bold">{user.email}</dd></div>
          <div><dt className="text-sm text-soft">Perfil</dt><dd className="font-bold">{roleLabel[user.role]}</dd></div>
        </dl>
        <p className="mt-3 text-sm text-soft">O nome e o perfil são definidos pela secretaria e não podem ser alterados aqui.</p>
        <section className="mt-10 rounded-3xl border-2 border-ink bg-surface p-6 md:p-8">
          <h2 className="font-display text-2xl font-bold">Trocar senha</h2>
          <div className="mt-5"><ChangePasswordForm /></div>
        </section>
      </main>
    </>
  );
}
