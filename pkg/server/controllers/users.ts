import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createUser,
  deleteUser,
  getUserByExternalId,
  getUser,
  listUsers,
  updateUser,
} from "@/services/users"
import type { AuthContext } from "@/middlewares/auth"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listUsersController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listUsers(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getCurrentUserController(
  _request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    const auth = response.locals.auth as AuthContext
    const user = await getUserByExternalId(auth.user.id)
    return user
      ? response.status(200).json({ data: user })
      : response.status(404).json({ error: "user_not_found" })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getUserController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await getUser(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createUserController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(201).json({
      data: await createUser(await resolveActor(response), request.body),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateUserController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await updateUser(
        await resolveActor(response),
        normalizeParams(request.params),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteUserController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await deleteUser(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
