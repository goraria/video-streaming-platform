import ProfilePage from ".."

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const { handle } = await params
  const { page } = await searchParams
  const parsedPage = Number.parseInt(page ?? "1", 10)
  const currentPage = Number.isFinite(parsedPage) && parsedPage > 0
    ? parsedPage
    : 1

  return (
    <ProfilePage
      handle={handle}
      initialTab="videos"
      initialPageIndex={currentPage - 1}
      videoRoute
    />
  )
}
