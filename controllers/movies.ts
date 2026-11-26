import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateMovie as createMovieServices,
  rawDeleteMovie as deleteMovieServices,
  rawGetMovie as getMovieServices,
  rawListMovies as listMoviesServices,
  rawUpdateMovie as updateMovieServices,
} from "@/models/movie"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListMovies(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listMoviesServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetMovie(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getMovieServices(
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

export async function actCreateMovie(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createMovieServices(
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

export async function actUpdateMovie(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateMovieServices(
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

export async function actDeleteMovie(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteMovieServices(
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
