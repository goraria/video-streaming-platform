import { SettingsServices } from "@/components/settings-services";

export const metadata = { title: "Settings" };

export default function Page() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Settings</h1>
      <SettingsServices />
    </>
  );
}
