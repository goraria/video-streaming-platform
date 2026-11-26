import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateVideoCategory as createVideoCategoryServices,
  rawDeleteVideoCategory as deleteVideoCategoryServices,
  rawGetVideoCategory as getVideoCategoryServices,
  rawListVideoCategories as listVideoCategoriesServices,
  rawUpdateVideoCategory as updateVideoCategoryServices,
} from "@/models/video-category"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoCategories(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listVideoCategoriesServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoCategory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getVideoCategoryServices(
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

export async function actCreateVideoCategory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createVideoCategoryServices(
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

export async function actUpdateVideoCategory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateVideoCategoryServices(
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

export async function actDeleteVideoCategory(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteVideoCategoryServices(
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
