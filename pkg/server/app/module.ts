import { Hono, type Context } from "hono"
import { configureHono } from "@gorth/principle/configs/hono"
import { HTTPException } from "hono/http-exception"

import {
  getCorsOrigins,
  isProduction,
  rateLimitEnabled,
} from "@/utils/environment"
import { DatabaseRateLimitStore } from "@/lib/rate-limit/database-store"
import { getOAuthProtectedResourceMetadata } from "@/services/sso"
import backchannelRoutes from "@/routes/backchannel"
import sessionRoutes from "@/routes/session"
import { authRoutes } from "@/routes/auth"
import { categoriesRoutes } from "@/routes/categories"
import { channelMembersRoutes } from "@/routes/channel-members"
import { channelsRoutes } from "@/routes/channels"
import { commentReportsRoutes } from "@/routes/comment-reports"
import { episodesRoutes } from "@/routes/episodes"
import { moviesRoutes } from "@/routes/movies"
import { playlistVideosRoutes } from "@/routes/playlist-videos"
import { playlistsRoutes } from "@/routes/playlists"
import { recommendationsRoutes } from "@/routes/recommendations"
import { searchRoutes } from "@/routes/search"
import { seasonsRoutes } from "@/routes/seasons"
import { seriesCategoriesRoutes } from "@/routes/series-categories"
import { seriesRoutes } from "@/routes/series"
import sharedRoutes from "@/routes/shared"
import { shortsRoutes } from "@/routes/shorts"
import { tagsRoutes } from "@/routes/tags"
import { usersRoutes } from "@/routes/users"
import { videoAssetsRoutes } from "@/routes/video-assets"
import { videoCaptionsRoutes } from "@/routes/video-captions"
import { videoCategoriesRoutes } from "@/routes/video-categories"
import { videoChaptersRoutes } from "@/routes/video-chapters"
import { videoDailyStatsRoutes } from "@/routes/video-daily-stats"
import { videoImagesRoutes } from "@/routes/video-images"
import { videoReportsRoutes } from "@/routes/video-reports"
import { videoTagsRoutes } from "@/routes/video-tags"
import { videoUploadsRoutes } from "@/routes/video-uploads"
import { videoViewEventsRoutes } from "@/routes/video-view-events"
import { videosRoutes } from "@/routes/videos"
import { watchHistoryRoutes } from "@/routes/watch-history"

function getRateLimitKey(context: Context) {
  const forwardedFor =
    context.req.header("x-vercel-forwarded-for") ??
    context.req.header("x-forwarded-for")

  return (
    context.req.header("cf-connecting-ip") ??
    forwardedFor?.split(",")[0]?.trim() ??
    context.req.header("x-real-ip") ??
    "unknown"
  )
}

export function createApp() {
  const app = new Hono()
  const corsOrigins = getCorsOrigins()

  configureHono(app, {
    development: !isProduction,
    cors: {
      origin: (origin) =>
        !isProduction || corsOrigins.includes(origin) ? origin : null,
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowHeaders: ["Authorization", "Content-Type", "X-Request-Id", "DPoP"],
      exposeHeaders: [
        "Content-Length",
        "X-Request-Id",
        "Server-Timing",
        "RateLimit-Limit",
        "RateLimit-Remaining",
        "RateLimit-Reset",
        "Retry-After",
        "WWW-Authenticate",
        "DPoP-Nonce",
      ],
      credentials: true,
      maxAge: 86400,
    },
    csrf: {
      origin: (origin, context) =>
        corsOrigins.includes(origin) ||
        origin === new URL(context.req.url).origin,
      skip: (context) =>
        context.req.path === "/auth/backchannel-logout" ||
        context.req.header("authorization")?.startsWith("Bearer ") === true,
    },
    rateLimit: rateLimitEnabled
      ? {
          store: new DatabaseRateLimitStore(),
          keyGenerator: getRateLimitKey,
          skip: (context) => context.req.path === "/health",
        }
      : false,
    bodyLimit: {
      maxSize: 50 * 1024 * 1024,
      onError: (context) => context.json({ error: "payload_too_large" }, 413),
    },
    compress: true,
  })

  app.route("/auth", backchannelRoutes)
  app.route("/auth", sessionRoutes)
  app.route("/auth", authRoutes().hono)
  app.route("/user", usersRoutes().hono)
  app.route("/channel", channelsRoutes().hono)
  app.route("/channel-member", channelMembersRoutes().hono)
  app.route("/category", categoriesRoutes().hono)
  app.route("/video", videosRoutes().hono)
  app.route("/video-asset", videoAssetsRoutes().hono)
  app.route("/video-image", videoImagesRoutes().hono)
  app.route("/tag", tagsRoutes().hono)
  app.route("/video-tag", videoTagsRoutes().hono)
  app.route("/playlist", playlistsRoutes().hono)
  app.route("/playlist-video", playlistVideosRoutes().hono)
  app.route("/watch-history", watchHistoryRoutes().hono)
  app.route("/video-view-event", videoViewEventsRoutes().hono)
  app.route("/video-daily-stat", videoDailyStatsRoutes().hono)
  app.route("/video-upload", videoUploadsRoutes().hono)
  app.route("/video-caption", videoCaptionsRoutes().hono)
  app.route("/video-chapter", videoChaptersRoutes().hono)
  app.route("/video-report", videoReportsRoutes().hono)
  app.route("/comment-report", commentReportsRoutes().hono)
  app.route("/series", seriesRoutes().hono)
  app.route("/season", seasonsRoutes().hono)
  app.route("/episode", episodesRoutes().hono)
  app.route("/movie", moviesRoutes().hono)
  app.route("/short", shortsRoutes().hono)
  app.route("/video-category", videoCategoriesRoutes().hono)
  app.route("/series-category", seriesCategoriesRoutes().hono)
  app.route("/search", searchRoutes().hono)
  app.route("/recommendation", recommendationsRoutes().hono)
  app.route("/", sharedRoutes.hono)
  app.get("/.well-known/oauth-protected-resource", (context) =>
    context.json(getOAuthProtectedResourceMetadata())
  )

  app.get("/health", (context) =>
    context.json({ status: "ok", timestamp: new Date().toISOString() })
  )

  app.notFound((context) =>
    context.json(
      {
        error: "not_found",
        message: `Route ${context.req.method} ${context.req.path} not found`,
      },
      404
    )
  )
  app.onError((error, context) => {
    console.error("[server-error]", error)
    if (error instanceof HTTPException) return error.getResponse()
    return context.json(
      {
        error: "internal_server_error",
        message: isProduction ? undefined : error.message,
      },
      500
    )
  })

  return app
}

export default createApp
