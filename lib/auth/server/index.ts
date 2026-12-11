import { oauthCookiePrefix } from "@/utils/environment"
import "server-only"
import { listOAuthPlatformResources } from "@/services/platform-service";
import { APIError, betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { decodeJwt } from "@gorth-com/structure/cores/jose"
import { and, eq } from "drizzle-orm"
import { getDatabase } from "@/database"
import {
  accountTable,
  sessionTable,
  userTable,
  verificationTable,
  rateLimitTable,
} from "@/database/auth"
import { getAuthConfig } from "@/lib/auth/config"
import { gorthProvider, validateGorthUser } from "@gorth-com/structure/modules/auth/server/gorth-provider"
import { nodeEnv, sessionMaxAgeSeconds } from "@/utils/environment"

function createAuth(platformResources: string[] = []) {
  const config = getAuthConfig()
  const database = getDatabase()
  const expiresIn = Number(sessionMaxAgeSeconds ?? 2592000)
  if (
    !Number.isSafeInteger(expiresIn) ||
    expiresIn < 120 ||
    expiresIn > 2592000
  )
    throw new Error("Invalid session lifetime")
  return betterAuth({
    appName: "Gorth Video",
    baseURL: config.origin,
    basePath: "/auth",
    secret: config.secret,
    trustedOrigins: [config.origin],
    // Credentials stay server-only; identities remain managed by Gorth SSO.
    disabledPaths: [
      "/get-access-token",
      "/refresh-token",
      "/account-info",
      "/link-social",
      "/unlink-account",
      "/update-user",
      "/delete-user",
      "/sign-up/email",
      "/sign-in/email",
    ],
    emailAndPassword: { enabled: false },
    database: drizzleAdapter(database, {
      provider: "pg",
      schema: {
        user: userTable,
        session: sessionTable,
        account: accountTable,
        verification: verificationTable,
        rateLimit: rateLimitTable,
      },
    }),
    plugins: [
      gorthProvider(config.ssoOrigin, config.clientId, config.clientSecret, {
        resources: [...new Set([config.origin, ...platformResources])],
        scopes: ["video:read", "video:write"],
      }),
    ],
    user: {
      additionalFields: {
        externalUserId: { type: "string", required: true },
        username: { type: "string", required: false },
        ssoStatus: { type: "string", required: false },
      },
      validateUserInfo: validateGorthUser,
    },
    account: {
      encryptOAuthTokens: true,
      accountLinking: { enabled: false },
      additionalFields: {
        ssoSessionId: { type: "string", required: false, input: false },
      },
    },
    session: {
      expiresIn,
      cookieCache: { enabled: true, maxAge: 120 },
      additionalFields: {
        ssoSessionId: { type: "string", required: false, input: false },
      },
    },
    rateLimit: { enabled: nodeEnv === "production", storage: "database" },
    advanced: {
      useSecureCookies: false,
      defaultCookieAttributes: {
        secure: nodeEnv === "production" || new URL(config.origin).protocol === "https:",
      },
      database: { generateId: false },
      cookiePrefix: oauthCookiePrefix,
    },
    databaseHooks: {
      account: {
        create: {
          before: async (account) => ({
            data: {
              ...account,
              // Better Auth verified the ID token before persisting this account.
              ssoSessionId: account.idToken
                ? String(decodeJwt(account.idToken).sid ?? "")
                : null,
            },
          }),
        },
        update: {
          before: async (account) => ({
            data: {
              ...account,
              ...(account.idToken
                ? { ssoSessionId: String(decodeJwt(account.idToken).sid ?? "") }
                : {}),
            },
          }),
        },
      },
      session: {
        create: {
          before: async (session) => {
            const [localUser] = await database
              .select()
              .from(userTable)
              .where(eq(userTable.id, session.userId))
              .limit(1)
            if (
              !localUser ||
              localUser.status !== "active" ||
              localUser.deletedAt ||
              (localUser.bannedAt &&
                (!localUser.banExpires || localUser.banExpires > new Date()))
            )
              throw new APIError("FORBIDDEN", {
                message: "Account is unavailable",
              })
            const [account] = await database
              .select({ sid: accountTable.ssoSessionId })
              .from(accountTable)
              .where(
                and(
                  eq(accountTable.userId, session.userId),
                  eq(accountTable.providerId, "gorth")
                )
              )
              .limit(1)
            if (!account?.sid)
              throw new APIError("UNAUTHORIZED", {
                message: "SSO session identity is missing",
              })
            return { data: { ...session, ssoSessionId: account?.sid ?? null } }
          },
        },
      },
    },
  })
}

let signInInstance: { key: string; auth: ReturnType<typeof createAuth> } | undefined;
let instance: ReturnType<typeof createAuth> | undefined
export type AuthServer = ReturnType<typeof createAuth>;

export const authServer = {
  get api() {
    return (instance ??= createAuth()).api;
  },
  async handler(request: Request) {
    const pathname = new URL(request.url).pathname.replace(/\/+$/, "");
    if (request.method === "POST" && (pathname === "/auth/sign-in/social" || pathname === "/auth/sign-in/oauth2")) {
      try {
        const resources = await listOAuthPlatformResources();
        const key = JSON.stringify(resources);
        if (signInInstance?.key !== key) signInInstance = { key, auth: createAuth(resources) };
        return signInInstance.auth.handler(request);
      } catch {
        return Response.json({ error: "platform_configuration_unavailable" }, { status: 503 });
      }
    }
    return (instance ??= createAuth()).handler(request);
  },
};
