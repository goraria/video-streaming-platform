"use client";

import { use } from "react";
import { Lock } from "@gorth-com/primitive/cores/lucide";
import MiscellaneousLayout from "@gorth-com/primitive/layouts/miscellaneous";

export default function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; error_description?: string | string[] }>;
}) {
  const { error, error_description } = use(searchParams);
  const detail = (Array.isArray(error_description) ? error_description[0] : error_description)?.trim();
  const code = (Array.isArray(error) ? error[0] : error)?.trim();

  return (
    <div className="[&_p]:max-w-prose [&_p]:px-6 [&_p]:wrap-anywhere">
      <MiscellaneousLayout
        name={401}
        icon={Lock}
        color="text-professional-danger"
        title="Unable to sign in"
        description={[detail || code || "Please return and try again.", detail ? (code ?? "") : ""]}
      />
    </div>
  );
}
