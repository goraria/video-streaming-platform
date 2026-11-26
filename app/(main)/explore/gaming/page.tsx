import Category from "@/app/(main)/explore/[category]/page"
export default function Page() {
  return <Category params={Promise.resolve({ category: "gaming" })} />
}
