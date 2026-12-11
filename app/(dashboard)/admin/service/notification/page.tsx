import { AdminService } from "@/components/admin-service";
import { authUrl } from "@/utils/environment";

export const metadata = { title: "Notification administration" };

export default function Page() {
  return <AdminService title="Notification" service="notify" ssoUrl={authUrl} />;
}
