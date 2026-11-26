import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createEpisode,
  deleteEpisode,
  getEpisode,
  listEpisodes,
  updateEpisode,
} from "@/services/episodes"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listEpisodesController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listEpisodes(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getEpisodeController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await getEpisode(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createEpisodeController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(201)
      .json({
        data: await createEpisode(await resolveActor(response), request.body),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateEpisodeController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await updateEpisode(
          await resolveActor(response),
          normalizeParams(request.params),
          request.body
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteEpisodeController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await deleteEpisode(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
