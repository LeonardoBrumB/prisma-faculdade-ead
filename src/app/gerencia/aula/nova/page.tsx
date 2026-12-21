import { requireRole } from "@/lib/auth";
import LessonEdit from "@/components/LessonEdit";

export const dynamic = "force-dynamic";

export default async function Nova() {
  const user = await requireRole("gerencia");
  return <LessonEdit user={user} id={null} back="/gerencia?aba=aulas" links={[["/gerencia", "Painel"]]} />;
}
