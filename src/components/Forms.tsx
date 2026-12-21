"use client";
import { useActionState } from "react";
import Link from "next/link";
import { enrollAction, loginAction, addComment, saveLesson, createUser, createCourse, changePassword, requestReset, confirmReset, type FormState } from "@/lib/actions";

export function Msg({ s }: { s: FormState }) {
  if (!s) return null;
  if (s.error) return <p role="alert" className="rounded-xl border-2 border-pink bg-pink/15 px-4 py-3 font-semibold">{s.error}</p>;
  if (s.ok) return <p role="status" className="rounded-xl border-2 border-blue bg-blue/10 px-4 py-3 font-semibold">{s.ok}</p>;
  return null;
}
const L = ({ t, children }: { t: string; children: React.ReactNode }) => <label className="block text-sm font-bold">{t}<div className="mt-1.5">{children}</div></label>;

export function EnrollForm({ courses, current }: { courses: { id: number; title: string; slug: string }[]; current?: string }) {
  const [s, act, pending] = useActionState(enrollAction, undefined);
  const sel = courses.find((c) => c.slug === current)?.id;
  return (
    <form action={act} className="space-y-4 rounded-3xl border-2 border-ink bg-surface p-6 md:p-8">
      <L t="Nome completo"><input name="name" autoComplete="name" required className="field" /></L>
      <L t="E-mail"><input name="email" type="email" autoComplete="email" required className="field" /></L>
      <L t="Telefone (opcional)"><input name="phone" type="tel" autoComplete="tel" className="field" /></L>
      <L t="Curso desejado">
        <select name="course" defaultValue={sel ?? ""} required className="field">
          <option value="" disabled>Escolha um curso</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </L>
      <Msg s={s} />
      <button disabled={pending} className="btn btn-pink w-full">{pending ? "Enviando..." : "Enviar pré-matrícula"}</button>
    </form>
  );
}

export function LoginForm() {
  const [s, act, pending] = useActionState(loginAction, undefined);
  return (
    <form action={act} className="space-y-4">
      <L t="E-mail"><input name="email" type="email" autoComplete="username" required className="field" /></L>
      <L t="Senha"><input name="password" type="password" autoComplete="current-password" required className="field" /></L>
      <Msg s={s} />
      <button disabled={pending} className="btn btn-blue btn-pop w-full">{pending ? "Entrando..." : "Entrar"}</button>
      <p className="text-center text-sm"><Link href="/esqueci" className="font-bold underline decoration-pink decoration-2 underline-offset-4">Esqueci minha senha</Link></p>
    </form>
  );
}

export function CommentForm({ lessonId }: { lessonId: number }) {
  const [s, act, pending] = useActionState(addComment.bind(null, lessonId), undefined);
  return (
    <form action={act} className="space-y-3">
      <label className="block text-sm font-bold" htmlFor="body">Deixe um comentário</label>
      <textarea id="body" name="body" rows={3} maxLength={300} required className="field" placeholder="O que você achou da aula?" />
      <Msg s={s} />
      <button disabled={pending} className="btn btn-blue">{pending ? "Publicando..." : "Publicar comentário"}</button>
    </form>
  );
}

type LessonVals = { title?: string; description?: string; video_url?: string; course_id?: number; published?: number };
export function LessonForm({ id, courses, v }: { id: number | null; courses: { id: number; title: string }[]; v?: LessonVals }) {
  const [s, act, pending] = useActionState(saveLesson.bind(null, id), undefined);
  return (
    <form key={JSON.stringify(s?.values ?? null)} action={act} className="space-y-4 rounded-3xl border-2 border-ink bg-surface p-6 md:p-8">
      <L t="Título da aula"><input name="title" defaultValue={s?.values?.title ?? v?.title} required maxLength={120} className="field" /></L>
      <L t="Curso">
        <select name="course" defaultValue={s?.values?.course ?? v?.course_id ?? ""} required className="field">
          <option value="" disabled>Escolha o curso</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      </L>
      <L t="Link do vídeo (YouTube; aceitamos só YouTube na demonstração)"><input name="video" type="url" defaultValue={s?.values?.video ?? v?.video_url} required placeholder="https://" className="field" /></L>
      <L t="Descrição"><textarea name="description" defaultValue={s?.values?.description ?? v?.description} rows={4} maxLength={400} className="field" /></L>
      <label className="flex min-h-11 items-center gap-3 font-bold"><input type="checkbox" name="published" defaultChecked={s?.values ? s.values.published === "1" : v?.published === 1} className="h-5 w-5 accent-[var(--blue)]" />Publicar para os alunos</label>
      <Msg s={s} />
      <button disabled={pending} className="btn btn-blue">{pending ? "Salvando..." : id ? "Salvar alterações" : "Criar aula"}</button>
    </form>
  );
}

export function UserForm() {
  const [s, act, pending] = useActionState(createUser, undefined);
  return (
    <form action={act} className="grid gap-3 sm:grid-cols-2">
      <L t="Nome"><input name="name" required className="field" /></L>
      <L t="E-mail"><input name="email" type="email" required className="field" /></L>
      <L t="Senha inicial (8+ caracteres)"><input name="password" type="text" minLength={8} required className="field" /></L>
      <L t="Tipo de acesso"><select name="role" defaultValue="aluno" className="field"><option value="aluno">Aluno</option><option value="professor">Professor</option><option value="gerencia">Gerência</option></select></L>
      <div className="space-y-3 sm:col-span-2"><Msg s={s} /><button disabled={pending} className="btn btn-blue">Criar usuário</button></div>
    </form>
  );
}

export function CourseForm() {
  const [s, act, pending] = useActionState(createCourse, undefined);
  return (
    <form action={act} className="grid gap-3 sm:grid-cols-2">
      <L t="Título"><input name="title" required className="field" /></L>
      <L t="Carga horária"><input name="hours" type="number" defaultValue={1200} min={20} max={4000} className="field" /></L>
      <div className="sm:col-span-2"><L t="Descrição curta"><input name="summary" required maxLength={240} className="field" /></L></div>
      <L t="Cor do card"><select name="tone" className="field"><option value="pink">Rosa</option><option value="blue">Azul</option><option value="sand">Bege</option></select></L>
      <div className="flex items-end"><button disabled={pending} className="btn btn-blue">Criar curso</button></div>
      <div className="sm:col-span-2"><Msg s={s} /></div>
    </form>
  );
}
