import { eq, or } from "drizzle-orm"
import { database } from "@/database"
import { userTable, type User } from "@/database/schema"
import { authUserSchema } from "@/schemas/database"
import {
  createCrudRepository,
  crudKey,
  CrudError,
  requireAdmin,
  type CrudActor,
  type CrudListOptions,
} from "@/database/crud"

const repository = createCrudRepository(
  "user",
  {
    table: userTable,
    keys: [crudKey("id", userTable.id)],
    createFields: [
      "externalUserId",
      "name",
      "username",
      "email",
      "image",
      "metadata",
      "lastSeenAt",
    ],
    updateFields: [
      "externalUserId",
      "name",
      "username",
      "email",
      "image",
      "metadata",
      "lastSeenAt",
    ],
    dateFields: ["lastSeenAt"],
    orderBy: userTable.createdAt,
    touchUpdatedAt: true,
  },
  {
    read: (row, actor) => {
      if (!actor.isAdmin && row.id !== actor.userId) {
        throw new CrudError(403, "forbidden", "User belongs to another account")
      }
    },
    create: (_payload, actor) => requireAdmin(actor),
    mutate: (row, actor) => {
      if (!actor.isAdmin && row.id !== actor.userId) {
        throw new CrudError(403, "forbidden", "User belongs to another account")
      }
    },
  }
)

function serializeUser(user: User) {
  return {
    id: user.id,
    externalUserId: user.externalUserId,
    name: user.name,
    username: user.username,
    role: user.role,
    status: user.status,
    email: user.email,
    image: user.image,
    metadata: user.metadata,
    lastSeenAt: user.lastSeenAt?.toISOString() ?? null,
    syncedAt: user.syncedAt.toISOString(),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

export async function getUserByExternalId(externalUserId: string) {
  try {
    const [user] = await database
      .select()
      .from(userTable)
      .where(eq(userTable.externalUserId, externalUserId))
      .limit(1)
    return user ?? null
  } catch (error) {
    throw error
  }
}

export async function syncUser(rawInput: unknown) {
  try {
    const input = authUserSchema.parse(rawInput)
    const [existing] = await database
      .select()
      .from(userTable)
      .where(
        or(
          eq(userTable.externalUserId, input.externalUserId),
          eq(userTable.email, input.email)
        )
      )
      .limit(1)

    if (existing) {
      const [updated] = await database
        .update(userTable)
        .set({
          externalUserId: input.externalUserId,
          name: input.name,
          username: input.username ?? existing.username,
          email: input.email,
          image: input.image === undefined ? existing.image : input.image,
          status: input.status,
          lastSeenAt: new Date(),
          syncedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(userTable.id, existing.id))
        .returning()
      return serializeUser(updated ?? existing)
    }

    const [created] = await database
      .insert(userTable)
      .values({
        externalUserId: input.externalUserId,
        name: input.name,
        username: input.username ?? null,
        email: input.email,
        image: input.image ?? null,
        status: input.status,
        lastSeenAt: new Date(),
        syncedAt: new Date(),
      })
      .returning()
    if (!created)
      throw new CrudError(500, "user_create_failed", "Could not create user")
    return serializeUser(created)
  } catch (error) {
    throw error
  }
}

export async function listUsers(actor: CrudActor, options?: CrudListOptions) {
  try {
    return await repository.list(actor, options)
  } catch (error) {
    throw error
  }
}

export async function getUser(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.get(actor, params)
  } catch (error) {
    throw error
  }
}

export async function createUser(actor: CrudActor, input: unknown) {
  try {
    return await repository.create(actor, input)
  } catch (error) {
    throw error
  }
}

export async function updateUser(
  actor: CrudActor,
  params: Record<string, string | undefined>,
  input: unknown
) {
  try {
    return await repository.update(actor, params, input)
  } catch (error) {
    throw error
  }
}

export async function deleteUser(
  actor: CrudActor,
  params: Record<string, string | undefined>
) {
  try {
    return await repository.remove(actor, params)
  } catch (error) {
    throw error
  }
}
