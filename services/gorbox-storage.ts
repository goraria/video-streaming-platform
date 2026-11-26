import "server-only"
import { z } from "@gorth-com/structure/cores/zod"
import * as env from "@/utils/environment"
import { rawVideoError } from "@/models/index"
export function rawVideoStorageCredential(raw: unknown) {
  const { bucketName } = z
    .object({ bucketName: z.string().min(1) })
    .strict()
    .parse(raw)
  if (bucketName !== env.awsBucket)
    rawVideoError(403, "storage_bucket_denied")
  if (
    !env.awsAccessKeyId ||
    !env.awsSecretAccessKey ||
    !env.awsEndpointUrlS3 ||
    !env.awsBucket
  )
    rawVideoError(503, "storage_not_configured")
  const endpoint = new URL(env.awsEndpointUrlS3)
  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password ||
    endpoint.pathname !== "/" ||
    endpoint.search ||
    endpoint.hash
  )
    rawVideoError(503, "invalid_storage_endpoint")
  return {
    accessKeyId: env.awsAccessKeyId,
    secretAccessKey: env.awsSecretAccessKey,
    endpoint: endpoint.origin,
    region: env.awsRegion,
    bucketName: env.awsBucket,
  }
}
