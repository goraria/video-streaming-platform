import type { Event } from "@/modules/utils/interface"
import {
  rawCreateChannelMember as createChannelMemberServices,
  rawDeleteChannelMember as deleteChannelMemberServices,
  rawGetChannelMember as getChannelMemberServices,
  rawListChannelMembers as listChannelMembersServices,
  rawUpdateChannelMember as updateChannelMemberServices,
} from "@/models/channel-member"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListChannelMembers(context: Event) {
  try {
    return context.json(
      await listChannelMembersServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetChannelMember(context: Event) {
  try {
    return context.json(
      {
        data: await getChannelMemberServices(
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

export async function actCreateChannelMember(context: Event) {
  try {
    return context.json(
      {
        data: await createChannelMemberServices(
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

export async function actUpdateChannelMember(context: Event) {
  try {
    return context.json(
      {
        data: await updateChannelMemberServices(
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

export async function actDeleteChannelMember(context: Event) {
  try {
    return context.json(
      {
        data: await deleteChannelMemberServices(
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
