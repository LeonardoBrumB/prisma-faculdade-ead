import { requireRole } from "@/lib/auth";
import LessonEdit from "@/components/LessonEdit";

export const dynamic = "force-dynamic";

export default async function Editar({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("gerencia");
  return <LessonEdit user={user} id={Number((await params).id)} back="/gerencia?aba=aulas" links={[["/gerencia", "Painel"]]} />;
}
