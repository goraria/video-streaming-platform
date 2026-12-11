import { EditExternalOrigin } from "@/features/admin/external-origin";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditExternalOrigin id={id} />;
}
