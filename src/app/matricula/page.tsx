import { db } from "@/lib/db";
import { SiteHeader, SiteFooter } from "@/components/Shell";
import { EnrollForm } from "@/components/Forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pré-matrícula | Prisma" };

export default async function Matricula({ searchParams }: { searchParams: Promise<{ curso?: string }> }) {
  const { curso } = await searchParams;
  const courses = await db().prepare("SELECT id,title,slug FROM courses ORDER BY id").all() as { id: number; title: string; slug: string }[];
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-7xl gap-12 px-5 py-14 md:px-8 md:py-24 lg:grid-cols-2">
        <div>
          <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight md:text-7xl">Comece pela pré-matrícula.</h1>
          <p className="mt-6 max-w-md text-lg text-soft">Sem pagamento agora. Você escolhe o curso, a secretaria confirma seus dados e explica os próximos passos por e-mail.</p>
          <ul className="mt-8 space-y-3 text-lg font-semibold">
            <li className="flex gap-3"><span className="text-pink" aria-hidden="true">●</span>Resposta em até 2 dias úteis</li>
            <li className="flex gap-3"><span className="text-blue" aria-hidden="true">●</span>Aulas no seu horário</li>
            <li className="flex gap-3"><span className="text-pink" aria-hidden="true">●</span>Acesso ao portal do aluno</li>
          </ul>
        </div>
        <EnrollForm courses={courses} current={curso} />
      </main>
      <SiteFooter />
    </>
  );
}
