export { externalOriginTable } from "./external-origin"
import { userTable } from "@/database/auth"
export {
  userRole,
  userStatus,
  userTable,
  sessionTable,
  verificationTable,
  revocationTable,
  proofTable,
  accountTable,
  rateLimitTable,
} from "./auth"
import { sql } from "drizzle-orm"
import {
  boolean,
  bigint,
  date,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core"

export const channelRole = pgEnum("channel_role", [
  "owner",
  "admin",
  "editor",
  "viewer",
])
export const channelVisibility = pgEnum("channel_visibility", [
  "public",
  "private",
])
export const videoVisibility = pgEnum("video_visibility", [
  "draft",
  "private",
  "unlisted",
  "public",
  "scheduled",
])
export const videoStatus = pgEnum("video_status", [
  "preparing",
  "uploading",
  "processing",
  "ready",
  "failed",
])
export const videoType = pgEnum("video_type", [
  "video",
  "short",
  "movie",
  "episode",
  "trailer",
  "extra",
])
export const categoryType = pgEnum("category_type", [
  "genre",
  "topic",
  "audience",
  "format",
])
export const seriesStatus = pgEnum("series_status", [
  "planned",
  "ongoing",
  "hiatus",
  "completed",
  "cancelled",
])
export const assetProvider = pgEnum("asset_provider", ["media"])
export const assetStatus = pgEnum("asset_status", [
  "waiting",
  "preparing",
  "ready",
  "errored",
])
export const videoImageType = pgEnum("video_image_type", [
  "thumbnail",
  "preview",
  "storyboard",
])
export const playlistVisibility = pgEnum("playlist_visibility", [
  "private",
  "unlisted",
  "public",
])
export const reportStatus = pgEnum("report_status", [
  "pending",
  "reviewing",
  "resolved",
  "rejected",
])

export const channelsTable = pgTable(
  "channel",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    handle: varchar("handle", { length: 64 }).notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    avatarUrl: text("avatar_url"),
    bannerUrl: text("banner_url"),
    visibility: channelVisibility("visibility").notNull().default("public"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("channel_owner_user_id_idx").on(table.ownerUserId)]
)

export const channelMembersTable = pgTable(
  "channel_member",
  {
    channelId: uuid("channel_id")
      .notNull()
      .references(() => channelsTable.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    role: channelRole("role").notNull().default("viewer"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.channelId, table.userId] }),
    index("channel_member_user_id_idx").on(table.userId),
  ]
)

export const categoriesTable = pgTable(
  "category",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    parentId: uuid("parent_id"),
    type: categoryType("type").notNull().default("genre"),
    name: text("name").notNull(),
    slug: varchar("slug", { length: 128 }).notNull().unique(),
    description: text("description"),
    imageUrl: text("image_url"),
    position: integer("position").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: "category_parent_id_fkey",
    }).onDelete("set null"),
    index("category_parent_id_idx").on(table.parentId),
    index("category_type_position_idx").on(table.type, table.position),
  ]
)

export const seriesTable = pgTable(
  "series",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    channelId: uuid("channel_id")
      .notNull()
      .references(() => channelsTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    originalTitle: text("original_title"),
    slug: varchar("slug", { length: 255 }).notNull().unique(),
    description: text("description"),
    status: seriesStatus("status").notNull().default("planned"),
    visibility: videoVisibility("visibility").notNull().default("draft"),
    originalLanguage: varchar("original_language", { length: 16 }),
    ageRating: varchar("age_rating", { length: 32 }),
    posterUrl: text("poster_url"),
    backdropUrl: text("backdrop_url"),
    trailerUrl: text("trailer_url"),
    releaseDate: date("release_date", { mode: "string" }),
    endDate: date("end_date", { mode: "string" }),
    isPremium: boolean("is_premium").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    publishedAt: timestamp("published_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [
    index("series_channel_id_idx").on(table.channelId),
    index("series_visibility_status_idx").on(table.visibility, table.status),
    index("series_published_at_idx").on(table.publishedAt),
  ]
)

export const seasonsTable = pgTable(
  "season",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => seriesTable.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    posterUrl: text("poster_url"),
    trailerUrl: text("trailer_url"),
    releaseDate: date("release_date", { mode: "string" }),
    visibility: videoVisibility("visibility").notNull().default("draft"),
    publishedAt: timestamp("published_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("season_series_number_unique").on(table.seriesId, table.number),
    unique("season_id_series_id_unique").on(table.id, table.seriesId),
    index("season_series_id_idx").on(table.seriesId),
  ]
)

export const videosTable = pgTable(
  "video",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    channelId: uuid("channel_id")
      .notNull()
      .references(() => channelsTable.id, { onDelete: "cascade" }),
    type: videoType("type").notNull().default("video"),
    title: text("title").notNull(),
    originalTitle: text("original_title"),
    description: text("description"),
    slug: varchar("slug", { length: 255 }).notNull().unique(),
    languageCode: varchar("language_code", { length: 16 }),
    ageRating: varchar("age_rating", { length: 32 }),
    visibility: videoVisibility("visibility").notNull().default("draft"),
    status: videoStatus("status").notNull().default("preparing"),
    duration: integer("duration").notNull().default(0),
    version: integer("version").notNull().default(1),
    mediaAssetId: uuid("media_asset_id"),
    mediaOwnerSubject: text("media_owner_subject"),
    viewCount: bigint("view_count", { mode: "number" }).notNull().default(0),
    isPremium: boolean("is_premium").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    publishedAt: timestamp("published_at", { mode: "date" }),
    scheduledAt: timestamp("scheduled_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [
    index("video_channel_id_idx").on(table.channelId),
    index("video_type_idx").on(table.type),
    index("video_type_visibility_status_idx").on(
      table.type,
      table.visibility,
      table.status
    ),
    index("video_published_at_idx").on(table.publishedAt),
  ]
)

export const shortsTable = pgTable(
  "short",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .unique()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    loopPlayback: boolean("loop_playback").notNull().default(true),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("short_video_id_idx").on(table.videoId)]
)

export const moviesTable = pgTable(
  "movie",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .unique()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    tagline: text("tagline"),
    releaseDate: date("release_date", { mode: "string" }),
    countryCode: varchar("country_code", { length: 2 }),
    budget: integer("budget"),
    revenue: integer("revenue"),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("movie_video_id_idx").on(table.videoId)]
)

export const episodesTable = pgTable(
  "episode",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    seriesId: uuid("series_id")
      .notNull()
      .references(() => seriesTable.id, { onDelete: "cascade" }),
    seasonId: uuid("season_id").notNull(),
    videoId: uuid("video_id")
      .notNull()
      .unique()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    absoluteNumber: integer("absolute_number"),
    airDate: date("air_date", { mode: "string" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.seasonId, table.seriesId],
      foreignColumns: [seasonsTable.id, seasonsTable.seriesId],
      name: "episode_season_series_fkey",
    }).onDelete("cascade"),
    uniqueIndex("episode_season_number_unique").on(
      table.seasonId,
      table.number
    ),
    uniqueIndex("episode_series_absolute_number_unique").on(
      table.seriesId,
      table.absoluteNumber
    ),
    index("episode_series_id_idx").on(table.seriesId),
    index("episode_season_id_idx").on(table.seasonId),
    index("episode_video_id_idx").on(table.videoId),
  ]
)

export const videoCategoriesTable = pgTable(
  "video_category",
  {
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categoriesTable.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.videoId, table.categoryId] }),
    index("video_category_category_id_idx").on(table.categoryId),
  ]
)

export const seriesCategoriesTable = pgTable(
  "series_category",
  {
    seriesId: uuid("series_id")
      .notNull()
      .references(() => seriesTable.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categoriesTable.id, { onDelete: "cascade" }),
    isPrimary: boolean("is_primary").notNull().default(false),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.seriesId, table.categoryId] }),
    index("series_category_category_id_idx").on(table.categoryId),
  ]
)

export const videoAssetsTable = pgTable(
  "video_asset",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    provider: assetProvider("provider").notNull().default("media"),
    uploadId: text("upload_id").unique(),
    assetId: text("asset_id").unique(),
    playbackId: text("playback_id").unique(),
    url: text("url"),
    trackId: text("track_id").unique(),
    status: assetStatus("status").notNull().default("waiting"),
    aspectRatio: text("aspect_ratio"),
    duration: integer("duration").notNull().default(0),
    maxResolution: text("max_resolution"),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    metadata: jsonb("metadata").notNull().default(sql.raw("'{}'::jsonb")),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("video_asset_video_id_idx").on(table.videoId)]
)

export const videoImagesTable = pgTable(
  "video_image",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    type: videoImageType("type").notNull(),
    url: text("url").notNull(),
    storageKey: text("storage_key"),
    isDefault: boolean("is_default").notNull().default(false),
    width: integer("width"),
    height: integer("height"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("video_image_video_id_type_idx").on(table.videoId, table.type),
  ]
)

export const tagsTable = pgTable("tag", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: varchar("slug", { length: 128 }).notNull().unique(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
})

export const videoTagsTable = pgTable(
  "video_tag",
  {
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tagsTable.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.videoId, table.tagId] }),
    index("video_tag_tag_id_idx").on(table.tagId),
  ]
)

export const playlistsTable = pgTable(
  "playlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    channelId: uuid("channel_id").references(() => channelsTable.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    description: text("description"),
    visibility: playlistVisibility("visibility").notNull().default("private"),
    thumbnailUrl: text("thumbnail_url"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { mode: "date" }),
  },
  (table) => [index("playlist_owner_user_id_idx").on(table.ownerUserId)]
)

export const playlistVideosTable = pgTable(
  "playlist_video",
  {
    playlistId: uuid("playlist_id")
      .notNull()
      .references(() => playlistsTable.id, { onDelete: "cascade" }),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    addedByUserId: uuid("added_by_user_id").references(() => userTable.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.playlistId, table.videoId] }),
    uniqueIndex("playlist_video_position_unique").on(
      table.playlistId,
      table.position
    ),
    index("playlist_video_video_id_idx").on(table.videoId),
  ]
)

export const watchHistoryTable = pgTable(
  "watch_history",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    lastPositionSeconds: integer("last_position_seconds").notNull().default(0),
    watchedSeconds: integer("watched_seconds").notNull().default(0),
    completed: boolean("completed").notNull().default(false),
    lastWatchedAt: timestamp("last_watched_at", { mode: "date" })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.videoId] }),
    index("watch_history_user_last_watched_idx").on(
      table.userId,
      table.lastWatchedAt
    ),
  ]
)

export const videoViewEventsTable = pgTable(
  "video_view_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => userTable.id, {
      onDelete: "set null",
    }),
    sessionId: text("session_id").notNull(),
    viewerHash: text("viewer_hash"),
    startedAt: timestamp("started_at", { mode: "date" }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { mode: "date" }),
    watchSeconds: integer("watch_seconds").notNull().default(0),
    completionPercent: real("completion_percent").notNull().default(0),
    source: text("source"),
    deviceType: text("device_type"),
    countryCode: varchar("country_code", { length: 2 }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("video_view_event_video_created_idx").on(
      table.videoId,
      table.createdAt
    ),
    index("video_view_event_user_id_idx").on(table.userId),
    index("video_view_event_session_id_idx").on(table.sessionId),
  ]
)

export const videoDailyStatsTable = pgTable(
  "video_daily_stat",
  {
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    views: integer("views").notNull().default(0),
    uniqueViewers: integer("unique_viewers").notNull().default(0),
    watchSeconds: integer("watch_seconds").notNull().default(0),
    likes: integer("likes").notNull().default(0),
    comments: integer("comments").notNull().default(0),
    impressions: integer("impressions").notNull().default(0),
    clicks: integer("clicks").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.videoId, table.date] })]
)

export const videoUploadsTable = pgTable(
  "video_upload",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    provider: assetProvider("provider").notNull().default("media"),
    providerUploadId: text("provider_upload_id").notNull().unique(),
    uploadUrl: text("upload_url"),
    status: assetStatus("status").notNull().default("waiting"),
    expiresAt: timestamp("expires_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("video_upload_video_id_idx").on(table.videoId)]
)

export const videoCaptionsTable = pgTable(
  "video_caption",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    languageCode: varchar("language_code", { length: 16 }).notNull(),
    label: text("label").notNull(),
    url: text("url"),
    providerTrackId: text("provider_track_id").unique(),
    vtt: text("vtt"),
    status: assetStatus("status").notNull().default("waiting"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("video_caption_language_unique").on(
      table.videoId,
      table.languageCode
    ),
  ]
)

export const videoChaptersTable = pgTable(
  "video_chapter",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    startSeconds: integer("start_seconds").notNull(),
    position: integer("position").notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("video_chapter_position_unique").on(
      table.videoId,
      table.position
    ),
    uniqueIndex("video_chapter_start_unique").on(
      table.videoId,
      table.startSeconds
    ),
  ]
)

export const videoReportsTable = pgTable(
  "video_report",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    videoId: uuid("video_id")
      .notNull()
      .references(() => videosTable.id, { onDelete: "cascade" }),
    reporterUserId: uuid("reporter_user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    description: text("description"),
    status: reportStatus("status").notNull().default("pending"),
    reviewedByUserId: uuid("reviewed_by_user_id").references(
      () => userTable.id,
      {
        onDelete: "set null",
      }
    ),
    reviewedAt: timestamp("reviewed_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("video_report_video_id_idx").on(table.videoId),
    index("video_report_status_idx").on(table.status),
  ]
)

export const commentReportsTable = pgTable(
  "comment_report",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    commentId: uuid("comment_id").notNull(),
    reporterUserId: uuid("reporter_user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    description: text("description"),
    status: reportStatus("status").notNull().default("pending"),
    reviewedByUserId: uuid("reviewed_by_user_id").references(
      () => userTable.id,
      {
        onDelete: "set null",
      }
    ),
    reviewedAt: timestamp("reviewed_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("comment_report_comment_id_idx").on(table.commentId),
    index("comment_report_status_idx").on(table.status),
  ]
)

export type User = typeof userTable.$inferSelect
export type Channel = typeof channelsTable.$inferSelect
export type ChannelMember = typeof channelMembersTable.$inferSelect
export type Category = typeof categoriesTable.$inferSelect
export type Series = typeof seriesTable.$inferSelect
export type Season = typeof seasonsTable.$inferSelect
export type Video = typeof videosTable.$inferSelect
export type Short = typeof shortsTable.$inferSelect
export type Movie = typeof moviesTable.$inferSelect
export type Episode = typeof episodesTable.$inferSelect
export type VideoCategory = typeof videoCategoriesTable.$inferSelect
export type SeriesCategory = typeof seriesCategoriesTable.$inferSelect
export type VideoAsset = typeof videoAssetsTable.$inferSelect
export type VideoImage = typeof videoImagesTable.$inferSelect
export type Tag = typeof tagsTable.$inferSelect
export type VideoTag = typeof videoTagsTable.$inferSelect
export type Playlist = typeof playlistsTable.$inferSelect
export type PlaylistVideo = typeof playlistVideosTable.$inferSelect
export type WatchHistory = typeof watchHistoryTable.$inferSelect
export type VideoViewEvent = typeof videoViewEventsTable.$inferSelect
export type VideoDailyStat = typeof videoDailyStatsTable.$inferSelect
export type VideoUpload = typeof videoUploadsTable.$inferSelect
export type VideoCaption = typeof videoCaptionsTable.$inferSelect
export type VideoChapter = typeof videoChaptersTable.$inferSelect
export type VideoReport = typeof videoReportsTable.$inferSelect
export type CommentReport = typeof commentReportsTable.$inferSelect

export const videoPlaybackSessionsTable = pgTable(
  "video_playback_session",
  {
    id: uuid("id").primaryKey(),
    videoId: uuid("video_id").notNull(),
    userId: uuid("user_id"),
    position: doublePrecision("position").notNull().default(0),
    credited: doublePrecision("credited").notNull().default(0),
    sequence: integer("sequence").notNull().default(-1),
    counted: boolean("counted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    touchedAt: timestamp("touched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true })
      .notNull()
      .default(sql`now()+interval '6 hours'`),
  },
  (t) => [
    index("video_playback_expiry_idx").on(t.expiresAt),
    foreignKey({
      name: "video_playback_session_video_id_fkey",
      columns: [t.videoId],
      foreignColumns: [videosTable.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "video_playback_session_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [userTable.id],
    }).onDelete("cascade"),
  ]
)
export const videoViewDedupTable = pgTable(
  "video_view_dedup",
  {
    videoId: uuid("video_id").notNull(),
    userId: uuid("user_id").notNull(),
    day: date("day", { mode: "string" })
      .notNull()
      .default(sql`current_date`),
  },
  (t) => [
    primaryKey({ columns: [t.videoId, t.userId, t.day] }),
    foreignKey({
      name: "video_view_dedup_video_id_fkey",
      columns: [t.videoId],
      foreignColumns: [videosTable.id],
    }).onDelete("cascade"),
    foreignKey({
      name: "video_view_dedup_user_id_fkey",
      columns: [t.userId],
      foreignColumns: [userTable.id],
    }).onDelete("cascade"),
  ]
)
export const videoDeliveryOutboxTable = pgTable(
  "video_delivery_outbox",
  {
    id: uuid("id").primaryKey(),
    videoId: uuid("video_id").notNull(),
    kind: text("kind").notNull(),
    version: integer("version").notNull(),
    checkpoint: integer("checkpoint").notNull().default(0),
    attempts: integer("attempts").notNull().default(0),
    availableAt: timestamp("available_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    leaseId: uuid("lease_id"),
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    error: text("error"),
    notificationCursor: uuid("notification_cursor"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    payload: jsonb("payload")
      .notNull()
      .default(sql`'{}'::jsonb`),
  },
  (t) => [
    foreignKey({
      name: "video_delivery_outbox_video_id_fkey",
      columns: [t.videoId],
      foreignColumns: [videosTable.id],
    }).onDelete("cascade"),
    unique("video_delivery_outbox_video_id_kind_version_key").on(
      t.videoId,
      t.kind,
      t.version
    ),
    index("video_delivery_due_idx")
      .on(t.availableAt)
      .where(sql`${t.completedAt} IS NULL`),
  ]
)

export type ChannelRole = (typeof channelRole.enumValues)[number]
export type ChannelVisibility = (typeof channelVisibility.enumValues)[number]
export type VideoVisibility = (typeof videoVisibility.enumValues)[number]
export type VideoStatus = (typeof videoStatus.enumValues)[number]
export type VideoType = (typeof videoType.enumValues)[number]
export type CategoryType = (typeof categoryType.enumValues)[number]
export type SeriesStatus = (typeof seriesStatus.enumValues)[number]
export type AssetProvider = (typeof assetProvider.enumValues)[number]
export type AssetStatus = (typeof assetStatus.enumValues)[number]
export type VideoImageType = (typeof videoImageType.enumValues)[number]
export type PlaylistVisibility = (typeof playlistVisibility.enumValues)[number]
export type ReportStatus = (typeof reportStatus.enumValues)[number]

export type UserRow = typeof userTable.$inferSelect
export { platformServiceTable } from "./platform-service";
