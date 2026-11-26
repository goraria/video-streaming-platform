import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createMovie,
  deleteMovie,
  getMovie,
  listMovies,
  updateMovie,
} from "@/services/movies"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listMoviesController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listMovies(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getMovieController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await getMovie(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createMovieController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(201)
      .json({
        data: await createMovie(await resolveActor(response), request.body),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateMovieController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await updateMovie(
          await resolveActor(response),
          normalizeParams(request.params),
          request.body
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteMovieController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response
      .status(200)
      .json({
        data: await deleteMovie(
          await resolveActor(response),
          normalizeParams(request.params)
        ),
      })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
