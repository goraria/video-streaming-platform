import { AdminService } from "@/components/admin-service";
import { authUrl } from "@/utils/environment";

export const metadata = { title: "Payment administration" };

export default function Page() {
  return <AdminService title="Payment" service="payment" ssoUrl={authUrl} />;
}
