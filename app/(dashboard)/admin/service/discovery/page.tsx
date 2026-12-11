import { AdminService } from "@/components/admin-service";
import { authUrl } from "@/utils/environment";

export const metadata = { title: "Discovery administration" };

export default function Page() {
  return <AdminService title="Discovery" service="discovery" ssoUrl={authUrl} />;
}
