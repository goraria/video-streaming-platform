import type { Event } from "@/modules/utils/interface"
import {
  rawCreateVideoCaption as createVideoCaptionServices,
  rawDeleteVideoCaption as deleteVideoCaptionServices,
  rawGetVideoCaption as getVideoCaptionServices,
  rawListVideoCaptions as listVideoCaptionsServices,
  rawUpdateVideoCaption as updateVideoCaptionServices,
} from "@/models/video-caption"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoCaptions(context: Event) {
  try {
    return context.json(
      await listVideoCaptionsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoCaption(context: Event) {
  try {
    return context.json(
      {
        data: await getVideoCaptionServices(
          await resolveActor(context),
          normalizeParams(context.req.param())
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actCreateVideoCaption(context: Event) {
  try {
    return context.json(
      {
        data: await createVideoCaptionServices(
          await resolveActor(context),
          await context.req.json()
        ),
      },
      201
    )
  } catch (error) {
    throw error
  }
}

export async function actUpdateVideoCaption(context: Event) {
  try {
    return context.json(
      {
        data: await updateVideoCaptionServices(
          await resolveActor(context),
          normalizeParams(context.req.param()),
          await context.req.json()
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actDeleteVideoCaption(context: Event) {
  try {
    return context.json(
      {
        data: await deleteVideoCaptionServices(
          await resolveActor(context),
          normalizeParams(context.req.param())
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}
