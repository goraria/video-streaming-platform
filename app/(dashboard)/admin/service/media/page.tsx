import { AdminService } from "@/components/admin-service";
import { authUrl } from "@/utils/environment";

export const metadata = { title: "Media administration" };

export default function Page() {
  return <AdminService title="Media" service="media" ssoUrl={authUrl} />;
}
