import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateTagManagement as createTagServices,
  rawDeleteTagManagement as deleteTagServices,
  rawGetTag as getTagServices,
  rawListTags as listTagsServices,
  rawUpdateTagManagement as updateTagServices,
} from "@/models/tag"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListTags(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listTagsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetTag(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getTagServices(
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

export async function actCreateTag(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createTagServices(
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

export async function actUpdateTag(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateTagServices(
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

export async function actDeleteTag(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteTagServices(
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
