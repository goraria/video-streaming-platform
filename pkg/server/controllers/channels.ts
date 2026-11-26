import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createChannel,
  deleteChannel,
  getChannel,
  getMyChannel,
  getPublicChannelByHandle,
  listChannels,
  updateChannel,
} from "@/services/channels"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function getMyChannelController(
  _request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    const actor = await resolveActor(response)
    return response.status(200).json({ data: await getMyChannel(actor.userId) })
  } catch (error) {
    if (error instanceof Error && error.message === "channel_not_found") {
      return response.status(404).json({ error: error.message })
    }
    return sendControllerError(error, response, next)
  }
}

export async function getPublicChannelByHandleController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    const { handle } = normalizeParams(request.params)

    if (!handle) {
      return response.status(400).json({ error: "channel_handle_required" })
    }

    return response.status(200).json({
      data: await getPublicChannelByHandle(handle),
    })
  } catch (error) {
    if (error instanceof Error && error.message === "channel_not_found") {
      return response.status(404).json({ error: error.message })
    }
    return sendControllerError(error, response, next)
  }
}

export async function listChannelsController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listChannels(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getChannelController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await getChannel(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createChannelController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(201).json({
      data: await createChannel(await resolveActor(response), request.body),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateChannelController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await updateChannel(
        await resolveActor(response),
        normalizeParams(request.params),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteChannelController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await deleteChannel(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
