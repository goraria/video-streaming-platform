import { ServiceHealth } from "@/components/service-health";

export const metadata = { title: "Notification settings" };

export default function Page() {
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <h1 className="text-2xl font-semibold">Notification</h1>
      <ServiceHealth service="notify" />
    </section>
  );
}
