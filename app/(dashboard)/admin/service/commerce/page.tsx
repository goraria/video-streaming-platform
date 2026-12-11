import { AdminService } from "@/components/admin-service";
import { authUrl } from "@/utils/environment";

export const metadata = { title: "Commerce administration" };

export default function Page() {
  return <AdminService title="Commerce" service="commerce" ssoUrl={authUrl} />;
}
