import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createSeries,
  deleteSeries,
  getSeries,
  listSeries,
  updateSeries,
} from "@/services/series"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listSeriesController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listSeries(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getSeriesController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await getSeries(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createSeriesController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(201)
      .json({
        data: await createSeries(await resolveActor(response), request.body),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateSeriesController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await updateSeries(
          await resolveActor(response),
          normalizeParams(request.params),
          request.body
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteSeriesController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await deleteSeries(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
