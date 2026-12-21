import Link from "next/link";
import { db } from "@/lib/db";
import { SiteHeader, SiteFooter } from "@/components/Shell";

export const dynamic = "force-dynamic";

type Course = { id: number; slug: string; title: string; summary: string; tone: "pink" | "blue" | "sand"; hours: number };
const tone = {
  pink: "bg-pink text-[var(--on-pink)]",
  blue: "bg-blue text-[var(--on-blue)]",
  sand: "bg-sand text-ink",
} as const;

const marquee = ["Tipografia", "UX Research", "Motion", "Branding", "Design de Produto", "Ilustração", "Design de Interface", "Direção de Arte", "Portfólio"];

const steps = [
  ["Pré-matrícula", "Você escolhe o curso e envia seus dados. A secretaria confirma por e-mail."],
  ["Aulas quando der", "Vídeos curtos e objetivos, no seu horário, com projeto prático em cada módulo."],
  ["Feedback de verdade", "Professores comentam seus projetos e respondem dúvidas nas aulas."],
  ["Portfólio pronto", "Você termina o curso com trabalhos reais para mostrar no mercado."],
];

export default async function Home() {
  const courses = await db().prepare("SELECT * FROM courses ORDER BY id").all() as Course[];
  return (
    <>
      <SiteHeader />
      <main>
        {/* HERO */}
        <section className="relative overflow-hidden px-5 pb-20 pt-12 md:px-8 md:pb-28 md:pt-20">
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
            <div>
              <p className="rise mb-5 inline-block rounded-full border-2 border-ink px-4 py-1.5 text-sm font-bold">Faculdade de design 100% online</p>
              <h1 className="rise font-display text-[3.4rem] font-extrabold leading-[0.95] tracking-tight [animation-delay:.08s] sm:text-7xl lg:text-[5.6rem]">
                Design se aprende <span className="relative inline-block"><span className="relative z-10">fazendo</span><span aria-hidden="true" className="absolute inset-x-0 bottom-1 -z-0 h-[0.32em] -rotate-1 rounded-full bg-pink" /></span>.
              </h1>
              <p className="rise mt-7 max-w-xl text-lg text-soft [animation-delay:.18s] md:text-xl">Aulas com profissionais de mercado, projetos reais em cada módulo e um portal feito para você assistir, perguntar e evoluir no seu ritmo.</p>
              <div className="rise mt-9 flex flex-wrap gap-3 [animation-delay:.28s]">
                <Link href="/matricula" className="btn btn-blue btn-pop">Fazer pré-matrícula</Link>
                <a href="#como-funciona" className="btn btn-ghost">Ver como funciona</a>
              </div>
            </div>

            <div aria-hidden="true" className="rise relative mx-auto aspect-square w-full max-w-[34rem] [animation-delay:.2s]">
              <div className="drift absolute left-[4%] top-[6%] h-[58%] w-[58%] rounded-full bg-pink" style={{ ["--r" as string]: "0deg" }} />
              <div className="drift absolute bottom-[4%] right-[4%] h-[64%] w-[46%] rounded-t-full bg-blue [animation-delay:-2s]" style={{ ["--r" as string]: "0deg" }} />
              <div className="drift absolute bottom-[8%] left-[6%] h-[34%] w-[34%] rounded-3xl bg-sand [animation-delay:-4s]" style={{ ["--r" as string]: "-8deg" }} />
              <svg className="drift absolute right-[10%] top-[4%] h-[26%] w-[26%] [animation-delay:-1s]" viewBox="0 0 40 40" style={{ ["--r" as string]: "10deg" }}>
                <path d="M20 3 L37 35 H3 Z" fill="var(--ink)" />
                <path d="M20 3 L37 35 H20 Z" fill="var(--pink)" />
              </svg>
              <div className="absolute inset-x-[14%] top-[38%] rounded-2xl border-2 border-ink bg-surface p-4 shadow-[8px_8px_0_var(--ink)]">
                <div className="aspect-video rounded-lg bg-blue" />
                <div className="mt-3 flex items-center justify-between text-sm font-bold"><span>Grade e hierarquia</span><span className="rounded-full bg-pink px-2.5 py-0.5 text-[var(--on-pink)]">★ 4,8</span></div>
              </div>
            </div>
          </div>
        </section>

        {/* FAIXA */}
        <div aria-hidden="true" className="overflow-hidden border-y-2 border-ink bg-blue py-4 text-[var(--on-blue)]">
          <div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-2xl font-bold md:text-3xl">
            {[...marquee, ...marquee].map((t, i) => <span key={i} className="flex items-center gap-10">{t}<span className="text-pink">●</span></span>)}
          </div>
        </div>

        {/* COMO FUNCIONA */}
        <section id="como-funciona" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 md:px-8 md:py-28">
          <h2 className="font-display max-w-3xl text-4xl font-extrabold leading-none tracking-tight md:text-6xl">Do primeiro clique ao portfólio.</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map(([t, d], i) => (
              <li key={t} className="rounded-3xl border-2 border-ink bg-surface p-6">
                <span className="font-display grid aspect-square size-12 shrink-0 place-items-center rounded-full bg-ink text-xl font-extrabold leading-none text-bg">{i + 1}</span>
                <h3 className="font-display mt-5 text-2xl font-bold">{t}</h3>
                <p className="mt-2 text-soft">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* CURSOS */}
        <section id="cursos" className="scroll-mt-24 border-y-2 border-ink bg-sand/60 px-5 py-20 md:px-8 md:py-28">
          <div className="mx-auto max-w-7xl">
            <h2 className="font-display max-w-3xl text-4xl font-extrabold leading-none tracking-tight md:text-6xl">Cinco cursos, um jeito de pensar.</h2>
            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c) => (
                <li key={c.id}>
                  <Link href={`/matricula?curso=${c.slug}`} className={`group relative flex h-full min-h-72 flex-col justify-between overflow-hidden rounded-3xl border-2 border-ink p-7 transition-transform duration-300 hover:-translate-y-1.5 ${tone[c.tone] ?? tone.sand}`}>
                    <span aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-ink/10 transition-transform duration-500 group-hover:scale-125" />
                    <h3 className="font-display relative text-3xl font-extrabold leading-tight">{c.title}</h3>
                    <div className="relative">
                      <p className="mb-5 opacity-90">{c.summary}</p>
                      <div className="flex items-center justify-between text-sm font-bold"><span>{c.hours} horas</span><span className="rounded-full border-2 border-current px-4 py-1.5">Quero este curso</span></div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* PORTAL */}
        <section id="portal" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-20 md:px-8 md:py-28">
          <h2 className="font-display max-w-3xl text-4xl font-extrabold leading-none tracking-tight md:text-6xl">Um portal, cada um no seu lugar.</h2>
          <p className="mt-5 max-w-2xl text-lg text-soft">Você entra com e-mail e senha e o portal abre o ambiente certo para o seu perfil.</p>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {[
              ["Aluno", "bg-pink text-[var(--on-pink)]", ["Assiste às aulas publicadas", "Curte e avalia de 1 a 5 estrelas", "Comenta e tira dúvidas"]],
              ["Professor", "bg-blue text-[var(--on-blue)]", ["Cria e edita as próprias aulas", "Publica ou guarda como rascunho", "Acompanha curtidas e notas"]],
              ["Gerência", "bg-surface text-ink", ["Gerencia usuários e cursos", "Modera aulas e comentários", "Recebe as pré-matrículas"]],
            ].map(([t, cls, items]) => (
              <article key={t as string} className={`rounded-3xl border-2 border-ink p-7 ${cls}`}>
                <h3 className="font-display text-3xl font-extrabold">{t as string}</h3>
                <ul className="mt-5 space-y-3 text-lg">
                  {(items as string[]).map((i) => <li key={i} className="flex gap-3"><span aria-hidden="true">✦</span>{i}</li>)}
                </ul>
              </article>
            ))}
          </div>
          <div className="mt-8"><Link href="/entrar" className="btn btn-blue btn-pop">Entrar no portal</Link></div>
        </section>

        {/* CTA */}
        <section className="px-5 pb-24 md:px-8">
          <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] border-2 border-ink bg-pink p-8 text-[var(--on-pink)] md:p-14">
            <h2 className="font-display max-w-3xl text-4xl font-extrabold leading-none tracking-tight md:text-6xl">Sua próxima turma começa em breve.</h2>
            <p className="mt-5 max-w-xl text-lg">Pré-matrícula sem compromisso. A secretaria entra em contato para explicar tudo.</p>
            <Link href="/matricula" className="btn btn-blue btn-pop mt-8 min-h-14 px-8 text-lg">Quero me matricular</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
