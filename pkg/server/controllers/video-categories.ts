import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createVideoCategory,
  deleteVideoCategory,
  getVideoCategory,
  listVideoCategories,
  updateVideoCategory,
} from "@/services/video-categories"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listVideoCategoriesController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listVideoCategories(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getVideoCategoryController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await getVideoCategory(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createVideoCategoryController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(201)
      .json({
        data: await createVideoCategory(
          await resolveActor(response),
          request.body
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateVideoCategoryController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await updateVideoCategory(
          await resolveActor(response),
          normalizeParams(request.params),
          request.body
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteVideoCategoryController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await deleteVideoCategory(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
