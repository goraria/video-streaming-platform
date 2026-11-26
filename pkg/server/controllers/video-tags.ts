import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createVideoTag,
  deleteVideoTag,
  getVideoTag,
  listVideoTags,
  updateVideoTag,
} from "@/services/video-tags"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listVideoTagsController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listVideoTags(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getVideoTagController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await getVideoTag(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createVideoTagController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(201).json({
      data: await createVideoTag(await resolveActor(response), request.body),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateVideoTagController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await updateVideoTag(
        await resolveActor(response),
        normalizeParams(request.params),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteVideoTagController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await deleteVideoTag(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
