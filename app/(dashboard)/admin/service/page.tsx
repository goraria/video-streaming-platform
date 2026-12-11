import { PlatformServicesTable } from "@/features/admin/platform-service";

export default async function Page({ searchParams }: { searchParams: Promise<{ endpoint?: string | string[] }> }) {
  const { endpoint } = await searchParams;
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <h1 className="text-2xl font-semibold">Service administration</h1>
      <PlatformServicesTable endpoint={typeof endpoint === "string" ? endpoint : undefined} />
    </section>
  );
}
