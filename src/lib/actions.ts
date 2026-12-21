"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, atLimit, hashPassword, type Role } from "./db";
import { randomInt, createHash, timingSafeEqual } from "node:crypto";
import { getUser, requireRole, login, logout, homeFor, logEvent, clientIp, currentSessionHash, rateLimit } from "./auth";
import { checkPassword } from "./db";

export type FormState = { error?: string; ok?: string; code?: string; values?: Record<string, string> } | undefined;
// tira caracteres de controle e invisiveis (usados para esconder texto malicioso)
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const s = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").replace(INVISIBLE, "").trim().slice(0, max);
// bloqueia marcacao HTML e esquemas de script escondidos em textos
const hasMarkup = (t: string) => /<\s*\/?\s*[a-z!?]|javascript\s*:|data\s*:\s*text\/html|on[a-z]+\s*=/i.test(t);
const MARKUP = { error: "Esse texto tem caracteres não permitidos (como < ou >). Escreva só texto simples." };

// Demonstracao publica: so aceitamos videos do YouTube ou o video de exemplo.
const VIDEO_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtube-nocookie.com", "commondatastorage.googleapis.com", "interactive-examples.mdn.mozilla.net"];
const validVideo = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" && VIDEO_HOSTS.includes(x.hostname); } catch { return false; } };
const hasLink = (t: string) => /https?:\/\/|www\.|\.(com|net|org|br|io|xyz|ru)\b/i.test(t);
const FULL = { error: "A demonstração atingiu o limite de itens. Ela é reiniciada todos os dias." };

export async function loginAction(_: FormState, f: FormData): Promise<FormState> {
  const email = s(f, "email", 120), pw = String(f.get("password") ?? "").slice(0, 200);
  if (!email || !pw) return { error: "Preencha e-mail e senha." };
  const r = await login(email, pw);
  if (r.error || !r.role) return { error: r.error };
  redirect(homeFor(r.role));
}
export async function logoutAction() { await logout(); redirect("/"); }

// ---------- senha: trocar e redefinir ----------
const LOCKED = "As contas de demonstração originais ficam com a senha fixa para todos os visitantes. Crie um usuário novo na gerência (ex.: teste@prisma.demo) para testar a troca de senha.";
const codeHash = (email: string, code: string) => createHash("sha256").update(`${email}:${code}`).digest("hex");
const nowS = () => Math.floor(Date.now() / 1000);

export async function changePassword(_: FormState, f: FormData): Promise<FormState> {
  const u = await getUser();
  if (!u) redirect("/entrar");
  const cur = String(f.get("current") ?? "").slice(0, 200), next = String(f.get("next") ?? ""), again = String(f.get("again") ?? "");
  if (u.id <= 6) return { error: LOCKED };
  if (next.length < 10 || next.length > 200) return { error: "A nova senha precisa ter de 10 a 200 caracteres." };
  if (next !== again) return { error: "A confirmação não é igual à nova senha." };
  if (next === cur) return { error: "A nova senha precisa ser diferente da atual." };
  const row = await db().prepare("SELECT pass FROM users WHERE id=?").get(u.id) as { pass: string } | undefined;
  if (!row || !checkPassword(cur, row.pass)) {
    await logEvent("troca_senha_falhou", u.email);
    return { error: "A senha atual está incorreta." };
  }
  await db().prepare("UPDATE users SET pass=? WHERE id=?").run(hashPassword(next), u.id);
  await db().prepare("DELETE FROM sessions WHERE user_id=? AND token<>?").run(u.id, await currentSessionHash()); // derruba os outros aparelhos
  await logEvent("senha_trocada", u.email);
  return { ok: "Senha alterada. Os outros aparelhos conectados foram desconectados." };
}

export async function requestReset(_: FormState, f: FormData): Promise<FormState> {
  const email = s(f, "email", 120).toLowerCase();
  if (!/^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(email)) return { error: "Informe um e-mail válido." };
  const ipKey = [`r:${await clientIp()}`];
  if (await rateLimit.isBlocked(ipKey)) return { error: "Muitos pedidos. Aguarde 10 minutos." };
  await rateLimit.fail(ipKey[0], 30);
  const generic = "Se este e-mail tiver cadastro, enviamos um código de 6 dígitos. Ele vale por 15 minutos.";
  const user = await db().prepare("SELECT id FROM users WHERE email=?").get(email) as { id: number } | undefined;
  if (!user || user.id <= 6) { await logEvent("reset_pedido", email); return { ok: generic, values: { email } }; }
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db().prepare("INSERT INTO password_resets (email,code_hash,expires,tries) VALUES (?,?,?,0) ON CONFLICT(email) DO UPDATE SET code_hash=excluded.code_hash,expires=excluded.expires,tries=0").run(email, codeHash(email, code), nowS() + 900);
  await logEvent("reset_pedido", email);
  const key = process.env.RESEND_API_KEY, from = process.env.RESET_FROM;
  if (key && from) {
    await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [email], subject: "Seu código de redefinição de senha", text: `Seu código: ${code}\nEle vale por 15 minutos. Se não foi você, ignore este e-mail.` }) }).catch(() => {});
    return { ok: generic, values: { email } };
  }
  // sem servico de e-mail (demonstracao): so mostra o codigo para contas @prisma.demo, que sao ficticias
  return email.endsWith("@prisma.demo") ? { ok: generic, code, values: { email } } : { ok: generic, values: { email } };
}

export async function confirmReset(_: FormState, f: FormData): Promise<FormState> {
  const email = s(f, "email", 120).toLowerCase(), code = s(f, "code", 6), next = String(f.get("next") ?? "");
  if (!/^\d{6}$/.test(code)) return { error: "O código tem 6 números.", values: { email } };
  if (next.length < 10 || next.length > 200) return { error: "A nova senha precisa ter de 10 a 200 caracteres.", values: { email } };
  const ipKey = [`x:${await clientIp()}`];
  if (await rateLimit.isBlocked(ipKey)) return { error: "Muitas tentativas. Aguarde 10 minutos.", values: { email } };
  const r = await db().prepare("SELECT code_hash,expires,tries FROM password_resets WHERE email=?").get(email) as { code_hash: string; expires: number; tries: number } | undefined;
  const bad = async () => {
    await rateLimit.fail(ipKey[0], 30);
    if (r) { if (r.tries + 1 >= 5) await db().prepare("DELETE FROM password_resets WHERE email=?").run(email); else await db().prepare("UPDATE password_resets SET tries=tries+1 WHERE email=?").run(email); }
    await logEvent("reset_falhou", email);
    return { error: "Código inválido ou expirado. Peça um novo código.", values: { email } } as FormState;
  };
  if (!r || r.expires < nowS()) return bad();
  const a = Buffer.from(r.code_hash, "hex"), b = Buffer.from(codeHash(email, code), "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) return bad();
  const user = await db().prepare("SELECT id FROM users WHERE email=?").get(email) as { id: number } | undefined;
  if (!user || user.id <= 6) return bad();
  await db().prepare("UPDATE users SET pass=? WHERE id=?").run(hashPassword(next), user.id);
  await db().prepare("DELETE FROM password_resets WHERE email=?").run(email); // codigo de uso unico
  await db().prepare("DELETE FROM sessions WHERE user_id=?").run(user.id);
  await logEvent("senha_redefinida", email);
  return { ok: "Senha redefinida! Agora é só entrar com a nova senha.", values: { email } };
}

export async function enrollAction(_: FormState, f: FormData): Promise<FormState> {
  const name = s(f, "name", 100), email = s(f, "email", 120), phone = s(f, "phone", 30), course = Number(f.get("course"));
  if (name.length < 3) return { error: "Informe seu nome completo." };
  if (hasMarkup(name) || hasMarkup(phone)) { await logEvent("texto_bloqueado", "matrícula"); return MARKUP; }
  if (!/^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(email)) return { error: "Informe um e-mail válido." };
  if (!(await db().prepare("SELECT 1 FROM courses WHERE id=?").get(course))) return { error: "Escolha um curso." };
  if (await atLimit("enrollments", 60)) return FULL;
  await db().prepare("INSERT INTO enrollments (name,email,phone,course_id) VALUES (?,?,?,?)").run(name, email, phone, course);
  revalidatePath("/gerencia");
  return { ok: "Pré-matrícula recebida! A secretaria entra em contato por e-mail em até 2 dias úteis." };
}

// ---------- aluno ----------
async function visibleLesson(id: number) {
  return db().prepare("SELECT id FROM lessons WHERE id=? AND published=1").get(id);
}
export async function toggleLike(lessonId: number) {
  const u = await requireRole("aluno");
  if (!(await visibleLesson(lessonId))) return;
  const has = await db().prepare("SELECT 1 FROM likes WHERE user_id=? AND lesson_id=?").get(u.id, lessonId);
  if (has) await db().prepare("DELETE FROM likes WHERE user_id=? AND lesson_id=?").run(u.id, lessonId);
  else await db().prepare("INSERT INTO likes VALUES (?,?)").run(u.id, lessonId);
  revalidatePath(`/aluno/aula/${lessonId}`);
}
export async function rateLesson(lessonId: number, stars: number) {
  const u = await requireRole("aluno");
  if (!(await visibleLesson(lessonId)) || !Number.isInteger(stars) || stars < 1 || stars > 5) return;
  await db().prepare("INSERT INTO ratings VALUES (?,?,?) ON CONFLICT(user_id,lesson_id) DO UPDATE SET stars=excluded.stars").run(u.id, lessonId, stars);
  revalidatePath(`/aluno/aula/${lessonId}`);
}
export async function addComment(lessonId: number, _: FormState, f: FormData): Promise<FormState> {
  const u = await requireRole("aluno");
  const body = s(f, "body", 300);
  if (body.length < 2) return { error: "Escreva um comentário." };
  if (hasMarkup(body)) { await logEvent("texto_bloqueado", `comentário de ${u.email}`); return MARKUP; }
  if (hasLink(body)) return { error: "Nesta demonstração, comentários não podem ter links." };
  if (!(await visibleLesson(lessonId))) return { error: "Aula indisponível." };
  if (await atLimit("comments", 150)) return FULL;
  await db().prepare("INSERT INTO comments (lesson_id,user_id,body) VALUES (?,?,?)").run(lessonId, u.id, body);
  revalidatePath(`/aluno/aula/${lessonId}`);
  return { ok: "Comentário publicado." };
}
export async function deleteComment(id: number) {
  const u = await getUser();
  if (!u) return;
  const c = await db().prepare("SELECT user_id,lesson_id FROM comments WHERE id=?").get(id) as { user_id: number; lesson_id: number } | undefined;
  if (!c || (u.role !== "gerencia" && c.user_id !== u.id)) return;
  await db().prepare("DELETE FROM comments WHERE id=?").run(id);
  revalidatePath(`/aluno/aula/${c.lesson_id}`);
  revalidatePath("/gerencia");
}

// ---------- professor e gerencia ----------
export async function saveLesson(id: number | null, _: FormState, f: FormData): Promise<FormState> {
  const u = await requireRole("professor", "gerencia");
  const title = s(f, "title", 120), description = s(f, "description", 400), video = s(f, "video", 400), course = Number(f.get("course"));
  const published = f.get("published") === "on" ? 1 : 0;
  const bad = (error: string): FormState => ({ error, values: { title, description, video, course: String(course || ""), published: String(published) } });
  if (title.length < 3) return bad("Dê um título à aula.");
  if (hasMarkup(title) || hasMarkup(description)) { await logEvent("texto_bloqueado", `aula de ${u.email}`); return bad(MARKUP.error); }
  if (hasLink(title) || hasLink(description)) return bad("Título e descrição não podem ter links.");
  if (!validVideo(video)) return bad("Nesta demonstração, use um link do YouTube (https://youtube.com/...).");
  if (!(await db().prepare("SELECT 1 FROM courses WHERE id=?").get(course))) return bad("Escolha o curso.");
  if (id) {
    const l = await db().prepare("SELECT teacher_id FROM lessons WHERE id=?").get(id) as { teacher_id: number } | undefined;
    if (!l || (u.role !== "gerencia" && l.teacher_id !== u.id)) return { error: "Você não pode editar esta aula." };
    await db().prepare("UPDATE lessons SET course_id=?,title=?,description=?,video_url=?,published=? WHERE id=?").run(course, title, description, video, published, id);
  } else {
    if (await atLimit("lessons", 25)) return FULL;
    await db().prepare("INSERT INTO lessons (course_id,teacher_id,title,description,video_url,published) VALUES (?,?,?,?,?,?)").run(course, u.id, title, description, video, published);
  }
  revalidatePath("/professor"); revalidatePath("/aluno"); revalidatePath("/gerencia");
  redirect(u.role === "gerencia" ? "/gerencia?aba=aulas" : "/professor");
}
export async function setPublished(id: number, value: boolean) {
  const u = await requireRole("professor", "gerencia");
  const l = await db().prepare("SELECT teacher_id FROM lessons WHERE id=?").get(id) as { teacher_id: number } | undefined;
  if (!l || (u.role !== "gerencia" && l.teacher_id !== u.id)) return;
  await db().prepare("UPDATE lessons SET published=? WHERE id=?").run(value ? 1 : 0, id);
  revalidatePath("/professor"); revalidatePath("/aluno"); revalidatePath("/gerencia");
}
async function removeLesson(id: number) {
  for (const t of ["likes", "ratings", "comments"]) await db().prepare(`DELETE FROM ${t} WHERE lesson_id=?`).run(id);
  await db().prepare("DELETE FROM lessons WHERE id=?").run(id);
}
export async function deleteLesson(id: number) {
  const u = await requireRole("professor", "gerencia");
  const l = await db().prepare("SELECT teacher_id FROM lessons WHERE id=?").get(id) as { teacher_id: number } | undefined;
  if (!l || (u.role !== "gerencia" && l.teacher_id !== u.id)) return;
  await removeLesson(id);
  revalidatePath("/professor"); revalidatePath("/aluno"); revalidatePath("/gerencia");
}

// ---------- gerencia ----------
export async function createUser(_: FormState, f: FormData): Promise<FormState> {
  await requireRole("gerencia");
  const name = s(f, "name", 100), email = s(f, "email", 120).toLowerCase(), pw = String(f.get("password") ?? ""), role = s(f, "role", 20) as Role;
  if (name.length < 3) return { error: "Informe o nome." };
  if (hasMarkup(name)) return MARKUP;
  if (!/^[^@\s<>"']+@[^@\s<>"']+\.[^@\s<>"']+$/.test(email)) return { error: "E-mail inválido." };
  if (pw.length < 10 || pw.length > 200) return { error: "A senha precisa ter de 10 a 200 caracteres." };
  if (!["aluno", "professor", "gerencia"].includes(role)) return { error: "Escolha o tipo de acesso." };
  if (await db().prepare("SELECT 1 FROM users WHERE email=?").get(email)) return { error: "Já existe um usuário com este e-mail." };
  if (await atLimit("users", 30)) return FULL;
  await db().prepare("INSERT INTO users (name,email,pass,role) VALUES (?,?,?,?)").run(name, email, hashPassword(pw), role);
  revalidatePath("/gerencia");
  return { ok: "Usuário criado." };
}
export async function deleteUser(id: number) {
  const u = await requireRole("gerencia");
  if (id === u.id || id <= 6) return; // contas de demonstração originais não podem ser removidas
  const own = await db().prepare("SELECT id FROM lessons WHERE teacher_id=?").all(id) as { id: number }[];
  for (const l of own) await removeLesson(l.id);
  for (const t of ["likes", "ratings", "comments", "sessions"]) await db().prepare(`DELETE FROM ${t} WHERE user_id=?`).run(id);
  await db().prepare("DELETE FROM users WHERE id=?").run(id);
  revalidatePath("/gerencia");
}
export async function createCourse(_: FormState, f: FormData): Promise<FormState> {
  await requireRole("gerencia");
  const title = s(f, "title", 80), summary = s(f, "summary", 240), tone = s(f, "tone", 10), hours = Number(f.get("hours")) || 120;
  if (title.length < 3 || summary.length < 5) return { error: "Preencha título e descrição." };
  if (hasMarkup(title) || hasMarkup(summary)) return MARKUP;
  if (!["pink", "blue", "sand"].includes(tone)) return { error: "Escolha uma cor." };
  const slug = title.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `curso-${Date.now()}`;
  if (await db().prepare("SELECT 1 FROM courses WHERE slug=?").get(slug)) return { error: "Já existe um curso com este nome." };
  if (await atLimit("courses", 12)) return FULL;
  await db().prepare("INSERT INTO courses (slug,title,summary,tone,hours) VALUES (?,?,?,?,?)").run(slug, title, summary, tone, Math.min(Math.max(hours, 20), 4000));
  revalidatePath("/gerencia"); revalidatePath("/");
  return { ok: "Curso criado." };
}
export async function deleteCourse(id: number) {
  await requireRole("gerencia");
  const ls = await db().prepare("SELECT id FROM lessons WHERE course_id=?").all(id) as { id: number }[];
  for (const l of ls) await removeLesson(l.id);
  await db().prepare("DELETE FROM enrollments WHERE course_id=?").run(id);
  await db().prepare("DELETE FROM courses WHERE id=?").run(id);
  revalidatePath("/gerencia"); revalidatePath("/");
}
