import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createShort,
  deleteShort,
  getShort,
  listShorts,
  updateShort,
} from "@/services/shorts"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listShortsController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listShorts(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getShortController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await getShort(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createShortController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(201)
      .json({
        data: await createShort(await resolveActor(response), request.body),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateShortController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await updateShort(
          await resolveActor(response),
          normalizeParams(request.params),
          request.body
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteShortController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await deleteShort(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
