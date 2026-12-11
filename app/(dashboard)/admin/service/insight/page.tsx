import { AdminService } from "@/components/admin-service";
import { authUrl } from "@/utils/environment";

export const metadata = { title: "Insight administration" };

export default function Page() {
  return <AdminService title="Insight" service="insight" ssoUrl={authUrl} />;
}
