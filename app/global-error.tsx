"use client"

import NotFoundPage from "@gorth-com/primitive/pages/not-found"

export default function GlobalError({
  error: _error,
  reset: _reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html>
      <body>
        <NotFoundPage />
      </body>
    </html>
  )
}
