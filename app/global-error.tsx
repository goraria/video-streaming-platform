"use client";

import "@/styles/globals.css";
import InternalServerErrorPage from "@gorth-com/primitive/pages/internal-server-error";

export default function GlobalError() {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        <InternalServerErrorPage />
      </body>
    </html>
  );
}
