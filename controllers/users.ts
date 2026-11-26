import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import {
  rawCreateUserManagement as createUserServices,
  rawDeleteUser as deleteUserServices,
  rawGetUserByExternalId as getUserByExternalIdServices,
  rawGetUser as getUserServices,
  rawListUsers as listUsersServices,
  rawUpdateUser as updateUserServices,
} from "@/models/user"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListUsers(context: Context<ApiEnv>) {
  try {
    return context.json(
      await listUsersServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetCurrentUser(context: Context<ApiEnv>) {
  try {
    const auth = context.get("auth")
    const user = await getUserByExternalIdServices(auth.user.id)
    return user
      ? context.json({ data: user }, 200)
      : context.json({ error: "user_not_found" }, 404)
  } catch (error) {
    throw error
  }
}

export async function actGetUser(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await getUserServices(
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

export async function actCreateUser(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await createUserServices(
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

export async function actUpdateUser(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await updateUserServices(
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

export async function actDeleteUser(context: Context<ApiEnv>) {
  try {
    return context.json(
      {
        data: await deleteUserServices(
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
