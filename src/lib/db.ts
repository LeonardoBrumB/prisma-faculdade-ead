import "server-only";
import { createClient, type Client, type InValue } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";

// Dados FICTICIOS, so para demonstracao de portfolio.
// Local: arquivo data/prisma.db. Na Vercel: banco Turso (TURSO_DATABASE_URL e TURSO_AUTH_TOKEN).
export type Role = "aluno" | "professor" | "gerencia";

export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 32).toString("hex")}`;
}
export function checkPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(pw, salt, 32);
  return a.length === b.length && timingSafeEqual(a, b);
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, pass TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('aluno','professor','gerencia')), created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS courses (id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, summary TEXT NOT NULL, tone TEXT NOT NULL DEFAULT 'pink', hours INTEGER NOT NULL DEFAULT 120)`,
  `CREATE TABLE IF NOT EXISTS lessons (id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', video_url TEXT NOT NULL DEFAULT '', published INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS likes (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE, PRIMARY KEY (user_id, lesson_id))`,
  `CREATE TABLE IF NOT EXISTS ratings (user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE, stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5), PRIMARY KEY (user_id, lesson_id))`,
  `CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY, lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, body TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS enrollments (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS attempts (key TEXT PRIMARY KEY, n INTEGER NOT NULL, first INTEGER NOT NULL, until INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS security_log (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, kind TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', ip TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS password_resets (email TEXT PRIMARY KEY, code_hash TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0)`,
];
const TABLES = ["password_resets", "attempts", "sessions", "likes", "ratings", "comments", "enrollments", "lessons", "courses", "users"];

const g = globalThis as unknown as { __client?: Client; __ready?: Promise<Client> };

async function init(): Promise<Client> {
  // em producao, sem as variaveis do banco o site nao sobe (nunca cai para arquivo local)
  if (process.env.VERCEL && (!process.env.TURSO_DATABASE_URL || !process.env.TURSO_AUTH_TOKEN || !process.env.CRON_SECRET)) {
    throw new Error("Variáveis de ambiente ausentes: TURSO_DATABASE_URL, TURSO_AUTH_TOKEN e CRON_SECRET.");
  }
  if (!process.env.TURSO_DATABASE_URL) mkdirSync("data", { recursive: true });
  const client = createClient({
    url: process.env.TURSO_DATABASE_URL || "file:data/prisma.db",
    authToken: process.env.TURSO_AUTH_TOKEN,
  });
  g.__client = client;
  await client.execute("PRAGMA foreign_keys = ON");
  await client.batch(SCHEMA, "write");
  const n = Number((await client.execute("SELECT COUNT(*) c FROM users")).rows[0].c);
  if (n === 0) {
    try { await seed(client); } catch (e) {
      const again = Number((await client.execute("SELECT COUNT(*) c FROM users")).rows[0].c);
      if (again === 0) throw e;
    }
  }
  // o host antigo do video de exemplo parou de servir: migra as aulas de demonstracao
  await client.execute({ sql: "UPDATE lessons SET video_url=? WHERE video_url LIKE '%commondatastorage%'", args: [VIDEO] });
  return client;
}
const ready = () => (g.__ready ??= init());

// objetos comuns, para poderem ir aos componentes cliente
function rowsOf(r: { columns: string[]; rows: Record<string, unknown>[] }) {
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c) => [c, row[c]])));
}

type Params = InValue[];
const wrap = () => ({
  prepare(sql: string) {
    return {
      all: async (...a: Params) => rowsOf(await (await ready()).execute({ sql, args: a })) as unknown[],
      get: async (...a: Params) => rowsOf(await (await ready()).execute({ sql, args: a }))[0] as unknown,
      run: async (...a: Params) => { await (await ready()).execute({ sql, args: a }); },
    };
  },
});
const w = wrap();
export function db() { return w; }

/** Limite de linhas por tabela, para a demo nao encher de lixo. */
export async function atLimit(table: "comments" | "lessons" | "users" | "courses" | "enrollments", max: number) {
  const r = await (await ready()).execute(`SELECT COUNT(*) c FROM ${table}`);
  return Number(r.rows[0].c) >= max;
}

/** Apaga tudo e recria os dados de demonstracao. */
export async function resetDemo() {
  const c = await ready();
  await c.batch(TABLES.map((t) => `DELETE FROM ${t}`), "write");
  await seed(c);
}

const VIDEO = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

async function seed(c: Client) {
  const pw = hashPassword("demo1234");
  const stmts: { sql: string; args: InValue[] }[] = [];
  const add = (sql: string, ...args: InValue[]) => stmts.push({ sql, args });
  const U = "INSERT INTO users (name,email,pass,role) VALUES (?,?,?,?)";
  add(U, "Marina Duarte", "gerencia@prisma.demo", pw, "gerencia");
  add(U, "Prof. Caio Menezes", "professor@prisma.demo", pw, "professor");
  add(U, "Prof. Lia Tavares", "lia@prisma.demo", pw, "professor");
  add(U, "Aluno Demo", "aluno@prisma.demo", pw, "aluno");
  add(U, "Bia Rocha", "bia@prisma.demo", pw, "aluno");
  add(U, "Theo Campos", "theo@prisma.demo", pw, "aluno");

  const C = "INSERT INTO courses (slug,title,summary,tone,hours) VALUES (?,?,?,?,?)";
  add(C, "design-grafico", "Design Gráfico", "Composição, tipografia e identidade visual, do rascunho à peça final.", "pink", 1600);
  add(C, "ux-ui", "UX/UI Design", "Pesquisa com usuários, arquitetura de informação e interfaces que funcionam.", "blue", 1600);
  add(C, "motion", "Motion Design", "Princípios de animação, ritmo e narrativa em movimento.", "sand", 1400);
  add(C, "branding", "Branding e Estratégia", "Posicionamento, naming e sistemas de marca que se sustentam.", "pink", 1400);
  add(C, "design-produto", "Design de Produto", "Do problema ao protótipo: forma, uso e materiais.", "blue", 1500);

  const L = "INSERT INTO lessons (course_id,teacher_id,title,description,video_url,published) VALUES (?,?,?,?,?,?)";
  add(L, 1, 2, "Grade e hierarquia: por onde o olho começa", "Como organizar uma página para guiar a leitura sem o leitor perceber.", VIDEO, 1);
  add(L, 1, 2, "Tipografia em uso real", "Pares tipográficos, escala e ritmo vertical aplicados a um caso.", VIDEO, 1);
  add(L, 2, 3, "Pesquisa rápida com usuários", "Três métodos de pesquisa que cabem em uma semana de projeto.", VIDEO, 1);
  add(L, 2, 3, "Do wireframe ao protótipo clicável", "Fluxo completo de uma tela de cadastro, testada com pessoas.", VIDEO, 1);
  add(L, 3, 3, "Os 12 princípios da animação na interface", "Antecipação, follow through e easing explicados com exemplos curtos.", VIDEO, 1);
  add(L, 4, 2, "Posicionamento em uma frase", "Como transformar uma estratégia em uma promessa clara de marca.", VIDEO, 1);
  add(L, 3, 3, "Rascunho: transições entre telas", "Aula ainda em revisão, não aparece para os alunos.", VIDEO, 0);

  add("INSERT INTO likes VALUES (4,1),(5,1),(6,1),(4,3),(5,3),(5,5)");
  add("INSERT INTO ratings VALUES (4,1,5),(5,1,4),(6,1,5),(4,3,5),(5,3,4),(5,5,5)");
  const CM = "INSERT INTO comments (lesson_id,user_id,body) VALUES (?,?,?)";
  add(CM, 1, 5, "A parte da hierarquia com contraste de tamanho mudou meu portfólio.");
  add(CM, 1, 6, "Dá para ver essa aula com um exercício no final?");
  add(CM, 3, 4, "Muito direto. Vou aplicar os três métodos no meu projeto de TCC.");
  await c.batch(stmts, "write");
}
