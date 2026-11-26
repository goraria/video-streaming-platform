import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createChannelMember,
  deleteChannelMember,
  getChannelMember,
  listChannelMembers,
  updateChannelMember,
} from "@/services/channel-members"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listChannelMembersController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listChannelMembers(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getChannelMemberController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await getChannelMember(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createChannelMemberController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(201).json({
      data: await createChannelMember(
        await resolveActor(response),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateChannelMemberController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await updateChannelMember(
        await resolveActor(response),
        normalizeParams(request.params),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteChannelMemberController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await deleteChannelMember(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
