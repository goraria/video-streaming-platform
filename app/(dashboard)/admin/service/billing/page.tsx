import { AdminService } from "@/components/admin-service";
import { authUrl } from "@/utils/environment";

export const metadata = { title: "Billing administration" };

export default function Page() {
  return <AdminService title="Billing" service="billing" ssoUrl={authUrl} />;
}
