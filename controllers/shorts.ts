import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateShort as createShortServices,
  rawDeleteShort as deleteShortServices,
  rawGetShort as getShortServices,
  rawListShorts as listShortsServices,
  rawUpdateShort as updateShortServices,
} from "@/models/short"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListShorts(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listShortsServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetShort(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getShortServices(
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

export async function actCreateShort(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createShortServices(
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

export async function actUpdateShort(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateShortServices(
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

export async function actDeleteShort(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteShortServices(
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
