import ProfilePage from "./"

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { handle } = await params
  const { tab } = await searchParams
  const initialTab = [
    "home",
    "shorts",
    "playlists",
    "community",
    "about",
  ].includes(tab ?? "")
    ? tab
    : "home"

  return <ProfilePage handle={handle} initialTab={initialTab} />
}
