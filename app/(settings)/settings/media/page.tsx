import { ServiceHealth } from "@/components/service-health";

export const metadata = { title: "Media settings" };

export default function Page() {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <h1 className="text-2xl font-semibold">Media</h1>
      <ServiceHealth service="media" />
    </section>
  );
}
