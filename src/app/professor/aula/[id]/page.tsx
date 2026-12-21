import { requireRole } from "@/lib/auth";
import LessonEdit from "@/components/LessonEdit";

export const dynamic = "force-dynamic";

export default async function Editar({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("professor");
  return <LessonEdit user={user} id={Number((await params).id)} back="/professor" links={[["/professor", "Minhas aulas"]]} />;
}
