import { PlatformServicesTable } from "@/features/admin/platform-service";

export default async function Page({ params }: { params: Promise<{ endpoint: string }> }) {
  const { endpoint } = await params;
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <h1 className="text-2xl font-semibold">Service administration</h1>
      <PlatformServicesTable key={endpoint} endpoint={endpoint} />
    </section>
  );
}
