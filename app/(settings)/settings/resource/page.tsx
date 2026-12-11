import { ServiceHealth } from "@/components/service-health";

export const metadata = { title: "Resource settings" };

export default function Page() {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <h1 className="text-2xl font-semibold">Resource</h1>
      <ServiceHealth service="resource" />
    </section>
  );
}
