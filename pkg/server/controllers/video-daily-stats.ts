import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createVideoDailyStat,
  deleteVideoDailyStat,
  getVideoDailyStat,
  listVideoDailyStats,
  updateVideoDailyStat,
} from "@/services/video-daily-stats"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listVideoDailyStatsController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listVideoDailyStats(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getVideoDailyStatController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await getVideoDailyStat(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createVideoDailyStatController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(201).json({
      data: await createVideoDailyStat(
        await resolveActor(response),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateVideoDailyStatController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await updateVideoDailyStat(
        await resolveActor(response),
        normalizeParams(request.params),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteVideoDailyStatController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await deleteVideoDailyStat(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
