import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateVideoUpload as createVideoUploadServices,
  rawDeleteVideoUpload as deleteVideoUploadServices,
  rawGetVideoUpload as getVideoUploadServices,
  rawListVideoUploads as listVideoUploadsServices,
  rawUpdateVideoUpload as updateVideoUploadServices,
} from "@/models/video-upload"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoUploads(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listVideoUploadsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoUpload(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getVideoUploadServices(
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

export async function actCreateVideoUpload(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createVideoUploadServices(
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

export async function actUpdateVideoUpload(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateVideoUploadServices(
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

export async function actDeleteVideoUpload(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteVideoUploadServices(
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
