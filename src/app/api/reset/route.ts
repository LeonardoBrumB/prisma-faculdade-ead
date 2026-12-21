import { timingSafeEqual } from "node:crypto";
import { resetDemo } from "@/lib/db";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const a = Buffer.from(req.headers.get("authorization") ?? "");
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Chamado todo dia pela Vercel (cron). Apaga o que os visitantes criaram e recria os dados de demonstracao.
export async function GET(req: Request) {
  if (!authorized(req)) return new Response("Não autorizado", { status: 401 });
  await resetDemo();
  return Response.json({ ok: true });
}
