import type { Event } from "@/modules/utils/interface"
import {
  rawCreateVideoViewEvent as createVideoViewEventServices,
  rawDeleteVideoViewEvent as deleteVideoViewEventServices,
  rawGetVideoViewEvent as getVideoViewEventServices,
  rawListVideoViewEvents as listVideoViewEventsServices,
  rawUpdateVideoViewEvent as updateVideoViewEventServices,
} from "@/models/video-view-event"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoViewEvents(context: Event) {
  try {
    return context.json(
      await listVideoViewEventsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoViewEvent(context: Event) {
  try {
    return context.json(
      {
        data: await getVideoViewEventServices(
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

export async function actCreateVideoViewEvent(context: Event) {
  try {
    return context.json(
      {
        data: await createVideoViewEventServices(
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

export async function actUpdateVideoViewEvent(context: Event) {
  try {
    return context.json(
      {
        data: await updateVideoViewEventServices(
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

export async function actDeleteVideoViewEvent(context: Event) {
  try {
    return context.json(
      {
        data: await deleteVideoViewEventServices(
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
