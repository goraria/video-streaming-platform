import { Suspense } from "react";
import { headers } from "next/headers";
import { LoadingScreen } from "@/features/shared/loading";
import { DashboardNavigation } from "@/features/dashboard/navigation";
import { rawReadAppIdentity } from "@/models/session";

async function DashboardRedirect() {
  const identity = await rawReadAppIdentity(await headers());
  const role = identity?.user.role;
  const href = role === "admin" || role === "master" ? "/admin"
    : role === "vice" ? "/vice"
    : role === "user" ? "/user"
    : identity ? "/settings" : "/auth/sign-in";
  return <DashboardNavigation href={href} />;
}

export default function Page() {
  return (
    <>
      <LoadingScreen />
      <Suspense fallback={null}>
        <DashboardRedirect />
      </Suspense>
    </>
  );
}
