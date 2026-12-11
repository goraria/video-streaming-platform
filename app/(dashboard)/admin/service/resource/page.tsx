import { AdminService } from "@/components/admin-service";
import { authUrl } from "@/utils/environment";

export const metadata = { title: "Resource administration" };

export default function Page() {
  return <AdminService title="Resource" service="resource" ssoUrl={authUrl} />;
}
