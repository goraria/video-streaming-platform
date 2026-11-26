import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createVideoAsset,
  deleteVideoAsset,
  getVideoAsset,
  listVideoAssets,
  updateVideoAsset,
} from "@/services/video-assets"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listVideoAssetsController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listVideoAssets(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getVideoAssetController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await getVideoAsset(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createVideoAssetController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(201).json({
      data: await createVideoAsset(await resolveActor(response), request.body),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateVideoAssetController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await updateVideoAsset(
        await resolveActor(response),
        normalizeParams(request.params),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteVideoAssetController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await deleteVideoAsset(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
