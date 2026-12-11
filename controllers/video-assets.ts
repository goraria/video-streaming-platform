import type { Event } from "@/modules/utils/interface"
import {
  rawCreateVideoAsset as createVideoAssetServices,
  rawDeleteVideoAsset as deleteVideoAssetServices,
  rawGetVideoAsset as getVideoAssetServices,
  rawListVideoAssets as listVideoAssetsServices,
  rawUpdateVideoAsset as updateVideoAssetServices,
} from "@/models/video-asset"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListVideoAssets(context: Event) {
  try {
    return context.json(
      await listVideoAssetsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetVideoAsset(context: Event) {
  try {
    return context.json(
      {
        data: await getVideoAssetServices(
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

export async function actCreateVideoAsset(context: Event) {
  try {
    return context.json(
      {
        data: await createVideoAssetServices(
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

export async function actUpdateVideoAsset(context: Event) {
  try {
    return context.json(
      {
        data: await updateVideoAssetServices(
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

export async function actDeleteVideoAsset(context: Event) {
  try {
    return context.json(
      {
        data: await deleteVideoAssetServices(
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
