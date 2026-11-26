import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
export default function Downloads() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Offline viewing</CardTitle>
        <CardDescription>
          Offline downloads are not available in this web release.
        </CardDescription>
      </CardHeader>
      <CardContent>
        Watch published videos online. No files have been downloaded to this
        device.
      </CardContent>
    </Card>
  )
}
