import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { PortalHeader } from "@/components/Shell";
import { UserForm, CourseForm } from "@/components/Forms";
import { deleteUser, deleteCourse, deleteLesson, setPublished, deleteComment } from "@/lib/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gerência | Prisma" };

const tabs = [["visao", "Visão geral"], ["usuarios", "Usuários"], ["cursos", "Cursos"], ["aulas", "Aulas"], ["comentarios", "Comentários"], ["matriculas", "Pré-matrículas"], ["seguranca", "Segurança"]] as const;
const roleName = { aluno: "Aluno", professor: "Professor", gerencia: "Gerência" } as const;
const date = (s: string) => new Date(s.replace(" ", "T") + "Z").toLocaleDateString("pt-BR");
const OVERVIEW = [["Alunos", "SELECT COUNT(*) c FROM users WHERE role='aluno'", "bg-pink text-[var(--on-pink)]"], ["Professores", "SELECT COUNT(*) c FROM users WHERE role='professor'", "bg-blue text-[var(--on-blue)]"], ["Aulas publicadas", "SELECT COUNT(*) c FROM lessons WHERE published=1", "bg-sand text-ink"], ["Cursos", "SELECT COUNT(*) c FROM courses", "bg-surface text-ink"], ["Comentários", "SELECT COUNT(*) c FROM comments", "bg-surface text-ink"], ["Pré-matrículas", "SELECT COUNT(*) c FROM enrollments", "bg-pink text-[var(--on-pink)]"], ["Alertas de segurança (24 h)", "SELECT COUNT(*) c FROM security_log WHERE kind IN ('login_falhou','login_bloqueado','acesso_negado','texto_bloqueado','reset_falhou','troca_senha_falhou') AND at > strftime('%s','now') - 86400", "bg-blue text-[var(--on-blue)]"]];
const SQL_LOG = "SELECT at,kind,detail,ip FROM security_log ORDER BY id DESC LIMIT 100";
const KIND: Record<string, string> = { login_falhou: "Login falhou", login_bloqueado: "Login bloqueado", acesso_negado: "Acesso negado", texto_bloqueado: "Texto bloqueado", login_gerencia: "Login da gerência", reset_pedido: "Pedido de código", reset_falhou: "Código errado", senha_redefinida: "Senha redefinida", senha_trocada: "Senha trocada", troca_senha_falhou: "Troca de senha falhou" };
const ALERT = new Set(["login_falhou", "login_bloqueado", "acesso_negado", "texto_bloqueado", "reset_falhou", "troca_senha_falhou"]);
const SQL_USERS = "SELECT id,name,email,role,created FROM users ORDER BY role,name";
const SQL_COURSES = "SELECT id,title,summary,hours FROM courses ORDER BY id";
const SQL_LESSONS = "SELECT l.id,l.title,l.published,c.title course,u.name teacher FROM lessons l JOIN courses c ON c.id=l.course_id JOIN users u ON u.id=l.teacher_id ORDER BY l.id DESC";
const SQL_COMMENTS = "SELECT c.id,c.body,u.name,l.title lesson FROM comments c JOIN users u ON u.id=c.user_id JOIN lessons l ON l.id=c.lesson_id ORDER BY c.id DESC";
const SQL_ENROLL = "SELECT e.id,e.name,e.email,e.phone,e.created,c.title course FROM enrollments e JOIN courses c ON c.id=e.course_id ORDER BY e.id DESC";
const BY_TAB: Record<string, string[]> = { visao: OVERVIEW.map((o) => o[1]), usuarios: [SQL_USERS], cursos: [SQL_COURSES], aulas: [SQL_LESSONS], comentarios: [SQL_COMMENTS], matriculas: [SQL_ENROLL], seguranca: [SQL_LOG] };
const del = "btn !min-h-11 !px-3 text-sm underline decoration-pink decoration-2 underline-offset-4";

export default async function Gerencia({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const user = await requireRole("gerencia");
  const sp = await searchParams;
  const aba = tabs.find((t) => t[0] === sp.aba)?.[0] ?? "visao";
  const R = new Map<string, unknown[]>(await Promise.all(BY_TAB[aba].map(async (sql) => [sql, await db().prepare(sql).all()] as [string, unknown[]])));
  const q = <T,>(sql: string) => (R.get(sql) ?? []) as T[];

  return (
    <>
      <PortalHeader user={user} links={[["/gerencia", "Painel"]]} />
      <main className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-16">
        <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight md:text-6xl">Painel da gerência</h1>
        <nav aria-label="Seções do painel" className="mt-8 flex gap-2 overflow-x-auto pb-2">
          {tabs.map(([k, t]) => (
            <Link key={k} href={`/gerencia?aba=${k}`} aria-current={aba === k ? "page" : undefined} className={`shrink-0 rounded-full border-2 border-ink px-5 py-2.5 font-bold ${aba === k ? "bg-ink text-bg" : "hover:bg-sand"}`}>{t}</Link>
          ))}
        </nav>

        <div className="mt-8">
          {aba === "visao" && (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {OVERVIEW.map(([t, sql, cls]) => (
                <li key={t} className={`rounded-3xl border-2 border-ink p-6 ${cls}`}>
                  <p className="font-bold">{t}</p>
                  <p className="font-display text-6xl font-extrabold">{String(q<{ c: number }>(sql)[0]?.c ?? 0)}</p>
                </li>
              ))}
            </ul>
          )}

          {aba === "usuarios" && (
            <div className="space-y-8">
              <section className="rounded-3xl border-2 border-ink bg-surface p-6"><h2 className="font-display mb-4 text-2xl font-bold">Novo usuário</h2><UserForm /></section>
              <ul className="space-y-3">
                {q<{ id: number; name: string; email: string; role: keyof typeof roleName; created: string }>(SQL_USERS).map((u) => (
                  <li key={u.id} className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-line bg-surface p-4">
                    <div className="min-w-0 flex-1 basis-56"><p className="font-bold">{u.name}</p><p className="truncate text-soft">{u.email}</p></div>
                    <span className="rounded-full border-2 border-ink px-3 py-1 text-sm font-bold">{roleName[u.role]}</span>
                    {u.id !== user.id ? <form action={deleteUser.bind(null, u.id)}><button className={del}>Remover</button></form> : <span className="text-sm text-soft">você</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {aba === "cursos" && (
            <div className="space-y-8">
              <section className="rounded-3xl border-2 border-ink bg-surface p-6"><h2 className="font-display mb-4 text-2xl font-bold">Novo curso</h2><CourseForm /></section>
              <ul className="space-y-3">
                {q<{ id: number; title: string; summary: string; hours: number }>(SQL_COURSES).map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-line bg-surface p-4">
                    <div className="min-w-0 flex-1 basis-64"><p className="font-bold">{c.title} · {c.hours} h</p><p className="text-soft">{c.summary}</p></div>
                    <form action={deleteCourse.bind(null, c.id)}><button className={del}>Remover</button></form>
                  </li>
                ))}
              </ul>
              <p className="text-sm text-soft">Remover um curso também remove as aulas dele.</p>
            </div>
          )}

          {aba === "aulas" && (
            <div className="space-y-4">
              <Link href="/gerencia/aula/nova" className="btn btn-pink">+ Nova aula</Link>
              <ul className="space-y-3">
                {q<{ id: number; title: string; course: string; teacher: string; published: number }>(SQL_LESSONS).map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-line bg-surface p-4">
                    <div className="min-w-0 flex-1 basis-64"><p className="font-bold">{l.title}</p><p className="text-soft">{l.course} · {l.teacher}</p></div>
                    <span className={`rounded-full px-3 py-1 text-sm font-bold ${l.published ? "bg-blue text-[var(--on-blue)]" : "border-2 border-dashed border-ink"}`}>{l.published ? "Publicada" : "Rascunho"}</span>
                    <div className="flex flex-wrap gap-2">
                      <form action={setPublished.bind(null, l.id, !l.published)}><button className="btn btn-ghost !min-h-11 !px-3 text-sm">{l.published ? "Despublicar" : "Publicar"}</button></form>
                      <Link href={`/gerencia/aula/${l.id}`} className="btn btn-ghost !min-h-11 !px-3 text-sm">Editar</Link>
                      <form action={deleteLesson.bind(null, l.id)}><button className={del}>Excluir</button></form>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {aba === "comentarios" && (
            <ul className="space-y-3">
              {q<{ id: number; body: string; name: string; lesson: string }>(SQL_COMMENTS).map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-line bg-surface p-4">
                  <div className="min-w-0 flex-1 basis-64"><p className="text-sm text-soft">{c.name} em “{c.lesson}”</p><p>{c.body}</p></div>
                  <form action={deleteComment.bind(null, c.id)}><button className={del}>Excluir</button></form>
                </li>
              ))}
              {q(SQL_COMMENTS).length === 0 && <li className="text-soft">Nenhum comentário.</li>}
            </ul>
          )}

          {aba === "matriculas" && (
            <ul className="space-y-3">
              {q<{ id: number; name: string; email: string; phone: string; course: string; created: string }>(SQL_ENROLL).map((e) => (
                <li key={e.id} className="rounded-2xl border-2 border-line bg-surface p-4">
                  <p className="font-bold">{e.name} <span className="font-normal text-soft">· {e.course}</span></p>
                  <p className="text-soft">{e.email}{e.phone ? ` · ${e.phone}` : ""} · {date(e.created)}</p>
                </li>
              ))}
              {q(SQL_ENROLL).length === 0 && <li className="text-soft">Nenhuma pré-matrícula ainda.</li>}
            </ul>
          )}

          {aba === "seguranca" && (
            <div className="space-y-4">
              <p className="text-soft">Últimos 100 eventos. Falhas de login, bloqueios, acessos negados e textos barrados aparecem em destaque.</p>
              <ul className="space-y-2">
                {q<{ at: number; kind: string; detail: string; ip: string }>(SQL_LOG).map((e, i) => (
                  <li key={i} className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 rounded-2xl border-2 p-4 ${ALERT.has(e.kind) ? "border-pink bg-pink/15" : "border-line bg-surface"}`}>
                    <span className="font-bold">{KIND[e.kind] ?? e.kind}</span>
                    <span className="min-w-0 flex-1 basis-48 break-words text-soft">{e.detail}</span>
                    <span className="text-sm text-soft">{e.ip} · {new Date(e.at * 1000).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
                  </li>
                ))}
                {q(SQL_LOG).length === 0 && <li className="text-soft">Nenhum evento registrado.</li>}
              </ul>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
