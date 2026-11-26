"use client"
interface Upload {
  asset: { id: string }
  upload: { id: string; url: string; headers: Record<string, string> }
}
async function json<T>(response: Response): Promise<T> {
  const body = await response.json()
  if (!response.ok) throw new Error(body.error ?? "media_upload_failed")
  return body
}
export async function uploadGorboxVideo(
  bucket: string,
  videoId: string,
  file: File,
  signal: AbortSignal,
  onProgress: (percent: number) => void
) {
  if (
    !["video/mp4", "video/webm", "video/quicktime"].includes(file.type) ||
    file.size <= 0 ||
    file.size > 512 * 1024 * 1024
  )
    throw new Error("Use MP4, WebM or MOV up to 512 MiB.")
  const init = await json<Upload>(
    await fetch("/external/media/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      signal,
      body: JSON.stringify({
        bucket,
        filename: file.name,
        type: "video",
        contentType: file.type,
        size: file.size,
        visibility: "private",
        resourceType: "video-content",
        resourceId: videoId,
        multipart: false,
      }),
    })
  )
  try {
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      const abort = () => xhr.abort()
      signal.addEventListener("abort", abort, { once: true })
      xhr.open("PUT", init.upload.url)
      for (const [key, value] of Object.entries(init.upload.headers))
        xhr.setRequestHeader(key, value)
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable)
          onProgress(Math.round((e.loaded / e.total) * 100))
      }
      const cleanup = () => signal.removeEventListener("abort", abort)
      xhr.onload = () => {
        cleanup()
        if (xhr.status >= 200 && xhr.status < 300) resolve()
        else reject(new Error("storage_upload_failed"))
      }
      xhr.onerror = () => {
        cleanup()
        reject(new Error("storage_network_error"))
      }
      xhr.onabort = () => {
        cleanup()
        reject(new DOMException("Upload cancelled", "AbortError"))
      }
      if (signal.aborted) {
        cleanup()
        reject(new DOMException("Upload cancelled", "AbortError"))
        return
      }
      xhr.send(file)
    })
    await json(
      await fetch("/external/media/upload/" + init.upload.id + "/complete", {
        method: "POST",
        credentials: "same-origin",
        signal,
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })
    )
    return init.asset.id
  } catch (error) {
    await fetch("/external/media/upload/" + init.upload.id, {
      method: "DELETE",
      credentials: "same-origin",
    }).catch(() => {})
    throw error
  }
}
