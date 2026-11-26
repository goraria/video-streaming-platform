CREATE TYPE "public"."user_status" AS ENUM('active', 'inactive', 'suspended', 'deleted');--> statement-breakpoint
ALTER TABLE "categories" RENAME TO "category";--> statement-breakpoint
ALTER TABLE "channel_members" RENAME TO "channel_member";--> statement-breakpoint
ALTER TABLE "channels" RENAME TO "channel";--> statement-breakpoint
ALTER TABLE "comment_reports" RENAME TO "comment_report";--> statement-breakpoint
ALTER TABLE "episodes" RENAME TO "episode";--> statement-breakpoint
ALTER TABLE "movies" RENAME TO "movie";--> statement-breakpoint
ALTER TABLE "playlist_videos" RENAME TO "playlist_video";--> statement-breakpoint
ALTER TABLE "playlists" RENAME TO "playlist";--> statement-breakpoint
ALTER TABLE "seasons" RENAME TO "season";--> statement-breakpoint
ALTER TABLE "series_categories" RENAME TO "series_category";--> statement-breakpoint
ALTER TABLE "shorts" RENAME TO "short";--> statement-breakpoint
ALTER TABLE "tags" RENAME TO "tag";--> statement-breakpoint
ALTER TABLE "video_assets" RENAME TO "video_asset";--> statement-breakpoint
ALTER TABLE "video_captions" RENAME TO "video_caption";--> statement-breakpoint
ALTER TABLE "video_categories" RENAME TO "video_category";--> statement-breakpoint
ALTER TABLE "video_chapters" RENAME TO "video_chapter";--> statement-breakpoint
ALTER TABLE "video_daily_stats" RENAME TO "video_daily_stat";--> statement-breakpoint
ALTER TABLE "video_images" RENAME TO "video_image";--> statement-breakpoint
ALTER TABLE "video_reports" RENAME TO "video_report";--> statement-breakpoint
ALTER TABLE "video_tags" RENAME TO "video_tag";--> statement-breakpoint
ALTER TABLE "video_uploads" RENAME TO "video_upload";--> statement-breakpoint
ALTER TABLE "video_view_events" RENAME TO "video_view_event";--> statement-breakpoint
ALTER TABLE "videos" RENAME TO "video";--> statement-breakpoint
ALTER TABLE "category" DROP CONSTRAINT "categories_slug_unique";--> statement-breakpoint
ALTER TABLE "channel" DROP CONSTRAINT "channels_handle_unique";--> statement-breakpoint
ALTER TABLE "episode" DROP CONSTRAINT "episodes_video_id_unique";--> statement-breakpoint
ALTER TABLE "movie" DROP CONSTRAINT "movies_video_id_unique";--> statement-breakpoint
ALTER TABLE "season" DROP CONSTRAINT "seasons_id_series_id_unique";--> statement-breakpoint
ALTER TABLE "short" DROP CONSTRAINT "shorts_video_id_unique";--> statement-breakpoint
ALTER TABLE "tag" DROP CONSTRAINT "tags_slug_unique";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_username_unique";--> statement-breakpoint
ALTER TABLE "video_asset" DROP CONSTRAINT "video_assets_upload_id_unique";--> statement-breakpoint
ALTER TABLE "video_asset" DROP CONSTRAINT "video_assets_asset_id_unique";--> statement-breakpoint
ALTER TABLE "video_asset" DROP CONSTRAINT "video_assets_playback_id_unique";--> statement-breakpoint
ALTER TABLE "video_asset" DROP CONSTRAINT "video_assets_track_id_unique";--> statement-breakpoint
ALTER TABLE "video_caption" DROP CONSTRAINT "video_captions_provider_track_id_unique";--> statement-breakpoint
ALTER TABLE "video_upload" DROP CONSTRAINT "video_uploads_provider_upload_id_unique";--> statement-breakpoint
ALTER TABLE "video" DROP CONSTRAINT "videos_slug_unique";--> statement-breakpoint
ALTER TABLE "category" DROP CONSTRAINT "categories_parent_id_fkey";
--> statement-breakpoint
ALTER TABLE "channel_member" DROP CONSTRAINT "channel_members_channel_id_channels_id_fk";
--> statement-breakpoint
ALTER TABLE "channel_member" DROP CONSTRAINT "channel_members_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "channel" DROP CONSTRAINT "channels_owner_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "comment_report" DROP CONSTRAINT "comment_reports_reporter_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "comment_report" DROP CONSTRAINT "comment_reports_reviewed_by_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "episode" DROP CONSTRAINT "episodes_series_id_series_id_fk";
--> statement-breakpoint
ALTER TABLE "episode" DROP CONSTRAINT "episodes_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "episode" DROP CONSTRAINT "episodes_season_series_fkey";
--> statement-breakpoint
ALTER TABLE "movie" DROP CONSTRAINT "movies_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "playlist_video" DROP CONSTRAINT "playlist_videos_playlist_id_playlists_id_fk";
--> statement-breakpoint
ALTER TABLE "playlist_video" DROP CONSTRAINT "playlist_videos_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "playlist_video" DROP CONSTRAINT "playlist_videos_added_by_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "playlist" DROP CONSTRAINT "playlists_owner_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "playlist" DROP CONSTRAINT "playlists_channel_id_channels_id_fk";
--> statement-breakpoint
ALTER TABLE "season" DROP CONSTRAINT "seasons_series_id_series_id_fk";
--> statement-breakpoint
ALTER TABLE "series_category" DROP CONSTRAINT "series_categories_series_id_series_id_fk";
--> statement-breakpoint
ALTER TABLE "series_category" DROP CONSTRAINT "series_categories_category_id_categories_id_fk";
--> statement-breakpoint
ALTER TABLE "series" DROP CONSTRAINT "series_channel_id_channels_id_fk";
--> statement-breakpoint
ALTER TABLE "short" DROP CONSTRAINT "shorts_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_asset" DROP CONSTRAINT "video_assets_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_caption" DROP CONSTRAINT "video_captions_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_category" DROP CONSTRAINT "video_categories_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_category" DROP CONSTRAINT "video_categories_category_id_categories_id_fk";
--> statement-breakpoint
ALTER TABLE "video_chapter" DROP CONSTRAINT "video_chapters_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_daily_stat" DROP CONSTRAINT "video_daily_stats_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_image" DROP CONSTRAINT "video_images_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_report" DROP CONSTRAINT "video_reports_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_report" DROP CONSTRAINT "video_reports_reporter_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "video_report" DROP CONSTRAINT "video_reports_reviewed_by_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "video_tag" DROP CONSTRAINT "video_tags_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_tag" DROP CONSTRAINT "video_tags_tag_id_tags_id_fk";
--> statement-breakpoint
ALTER TABLE "video_upload" DROP CONSTRAINT "video_uploads_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_upload" DROP CONSTRAINT "video_uploads_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "video_view_event" DROP CONSTRAINT "video_view_events_video_id_videos_id_fk";
--> statement-breakpoint
ALTER TABLE "video_view_event" DROP CONSTRAINT "video_view_events_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "video" DROP CONSTRAINT "videos_channel_id_channels_id_fk";
--> statement-breakpoint
ALTER TABLE "watch_history" DROP CONSTRAINT "watch_history_video_id_videos_id_fk";
--> statement-breakpoint
DROP INDEX "categories_parent_id_idx";--> statement-breakpoint
DROP INDEX "categories_type_position_idx";--> statement-breakpoint
DROP INDEX "channel_members_user_id_idx";--> statement-breakpoint
DROP INDEX "channels_owner_user_id_idx";--> statement-breakpoint
DROP INDEX "comment_reports_comment_id_idx";--> statement-breakpoint
DROP INDEX "comment_reports_status_idx";--> statement-breakpoint
DROP INDEX "episodes_season_number_unique";--> statement-breakpoint
DROP INDEX "episodes_series_absolute_number_unique";--> statement-breakpoint
DROP INDEX "episodes_series_id_idx";--> statement-breakpoint
DROP INDEX "episodes_season_id_idx";--> statement-breakpoint
DROP INDEX "episodes_video_id_idx";--> statement-breakpoint
DROP INDEX "movies_video_id_idx";--> statement-breakpoint
DROP INDEX "playlist_videos_position_unique";--> statement-breakpoint
DROP INDEX "playlist_videos_video_id_idx";--> statement-breakpoint
DROP INDEX "playlists_owner_user_id_idx";--> statement-breakpoint
DROP INDEX "seasons_series_number_unique";--> statement-breakpoint
DROP INDEX "seasons_series_id_idx";--> statement-breakpoint
DROP INDEX "series_categories_category_id_idx";--> statement-breakpoint
DROP INDEX "shorts_video_id_idx";--> statement-breakpoint
DROP INDEX "users_last_seen_at_idx";--> statement-breakpoint
DROP INDEX "video_assets_video_id_idx";--> statement-breakpoint
DROP INDEX "video_captions_language_unique";--> statement-breakpoint
DROP INDEX "video_categories_category_id_idx";--> statement-breakpoint
DROP INDEX "video_chapters_position_unique";--> statement-breakpoint
DROP INDEX "video_chapters_start_unique";--> statement-breakpoint
DROP INDEX "video_images_video_id_type_idx";--> statement-breakpoint
DROP INDEX "video_reports_video_id_idx";--> statement-breakpoint
DROP INDEX "video_reports_status_idx";--> statement-breakpoint
DROP INDEX "video_tags_tag_id_idx";--> statement-breakpoint
DROP INDEX "video_uploads_video_id_idx";--> statement-breakpoint
DROP INDEX "video_view_events_video_created_idx";--> statement-breakpoint
DROP INDEX "video_view_events_user_id_idx";--> statement-breakpoint
DROP INDEX "video_view_events_session_id_idx";--> statement-breakpoint
DROP INDEX "videos_channel_id_idx";--> statement-breakpoint
DROP INDEX "videos_type_idx";--> statement-breakpoint
DROP INDEX "videos_type_visibility_status_idx";--> statement-breakpoint
DROP INDEX "videos_published_at_idx";--> statement-breakpoint
ALTER TABLE "channel_member" DROP CONSTRAINT "channel_members_channel_id_user_id_pk";--> statement-breakpoint
ALTER TABLE "playlist_video" DROP CONSTRAINT "playlist_videos_playlist_id_video_id_pk";--> statement-breakpoint
ALTER TABLE "series_category" DROP CONSTRAINT "series_categories_series_id_category_id_pk";--> statement-breakpoint
ALTER TABLE "video_category" DROP CONSTRAINT "video_categories_video_id_category_id_pk";--> statement-breakpoint
ALTER TABLE "video_daily_stat" DROP CONSTRAINT "video_daily_stats_video_id_date_pk";--> statement-breakpoint
ALTER TABLE "video_tag" DROP CONSTRAINT "video_tags_video_id_tag_id_pk";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "username" SET DATA TYPE varchar(64);--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "last_seen_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "channel_member" ADD CONSTRAINT "channel_member_channel_id_user_id_pk" PRIMARY KEY("channel_id","user_id");--> statement-breakpoint
ALTER TABLE "playlist_video" ADD CONSTRAINT "playlist_video_playlist_id_video_id_pk" PRIMARY KEY("playlist_id","video_id");--> statement-breakpoint
ALTER TABLE "series_category" ADD CONSTRAINT "series_category_series_id_category_id_pk" PRIMARY KEY("series_id","category_id");--> statement-breakpoint
ALTER TABLE "video_category" ADD CONSTRAINT "video_category_video_id_category_id_pk" PRIMARY KEY("video_id","category_id");--> statement-breakpoint
ALTER TABLE "video_daily_stat" ADD CONSTRAINT "video_daily_stat_video_id_date_pk" PRIMARY KEY("video_id","date");--> statement-breakpoint
ALTER TABLE "video_tag" ADD CONSTRAINT "video_tag_video_id_tag_id_pk" PRIMARY KEY("video_id","tag_id");--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "status" "user_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "ban_expires" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "banned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "synced_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."category"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "channel_member" ADD CONSTRAINT "channel_member_channel_id_channel_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channel"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "channel_member" ADD CONSTRAINT "channel_member_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "channel" ADD CONSTRAINT "channel_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_report" ADD CONSTRAINT "comment_report_reporter_user_id_users_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_report" ADD CONSTRAINT "comment_report_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode" ADD CONSTRAINT "episode_series_id_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode" ADD CONSTRAINT "episode_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode" ADD CONSTRAINT "episode_season_series_fkey" FOREIGN KEY ("season_id","series_id") REFERENCES "public"."season"("id","series_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movie" ADD CONSTRAINT "movie_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_video" ADD CONSTRAINT "playlist_video_playlist_id_playlist_id_fk" FOREIGN KEY ("playlist_id") REFERENCES "public"."playlist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_video" ADD CONSTRAINT "playlist_video_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_video" ADD CONSTRAINT "playlist_video_added_by_user_id_users_id_fk" FOREIGN KEY ("added_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist" ADD CONSTRAINT "playlist_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist" ADD CONSTRAINT "playlist_channel_id_channel_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channel"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season" ADD CONSTRAINT "season_series_id_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series_category" ADD CONSTRAINT "series_category_series_id_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series_category" ADD CONSTRAINT "series_category_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series" ADD CONSTRAINT "series_channel_id_channel_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channel"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "short" ADD CONSTRAINT "short_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_caption" ADD CONSTRAINT "video_caption_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_category" ADD CONSTRAINT "video_category_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_category" ADD CONSTRAINT "video_category_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_chapter" ADD CONSTRAINT "video_chapter_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_daily_stat" ADD CONSTRAINT "video_daily_stat_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_image" ADD CONSTRAINT "video_image_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_report" ADD CONSTRAINT "video_report_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_report" ADD CONSTRAINT "video_report_reporter_user_id_users_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_report" ADD CONSTRAINT "video_report_reviewed_by_user_id_users_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_tag" ADD CONSTRAINT "video_tag_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_tag" ADD CONSTRAINT "video_tag_tag_id_tag_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tag"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_upload" ADD CONSTRAINT "video_upload_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_upload" ADD CONSTRAINT "video_upload_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_view_event" ADD CONSTRAINT "video_view_event_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_view_event" ADD CONSTRAINT "video_view_event_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video" ADD CONSTRAINT "video_channel_id_channel_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channel"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watch_history" ADD CONSTRAINT "watch_history_video_id_video_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."video"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "category_parent_id_idx" ON "category" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "category_type_position_idx" ON "category" USING btree ("type","position");--> statement-breakpoint
CREATE INDEX "channel_member_user_id_idx" ON "channel_member" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "channel_owner_user_id_idx" ON "channel" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "comment_report_comment_id_idx" ON "comment_report" USING btree ("comment_id");--> statement-breakpoint
CREATE INDEX "comment_report_status_idx" ON "comment_report" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "episode_season_number_unique" ON "episode" USING btree ("season_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "episode_series_absolute_number_unique" ON "episode" USING btree ("series_id","absolute_number");--> statement-breakpoint
CREATE INDEX "episode_series_id_idx" ON "episode" USING btree ("series_id");--> statement-breakpoint
CREATE INDEX "episode_season_id_idx" ON "episode" USING btree ("season_id");--> statement-breakpoint
CREATE INDEX "episode_video_id_idx" ON "episode" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "movie_video_id_idx" ON "movie" USING btree ("video_id");--> statement-breakpoint
CREATE UNIQUE INDEX "playlist_video_position_unique" ON "playlist_video" USING btree ("playlist_id","position");--> statement-breakpoint
CREATE INDEX "playlist_video_video_id_idx" ON "playlist_video" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "playlist_owner_user_id_idx" ON "playlist" USING btree ("owner_user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "season_series_number_unique" ON "season" USING btree ("series_id","number");--> statement-breakpoint
CREATE INDEX "season_series_id_idx" ON "season" USING btree ("series_id");--> statement-breakpoint
CREATE INDEX "series_category_category_id_idx" ON "series_category" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "short_video_id_idx" ON "short" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "user_last_seen_at_idx" ON "users" USING btree ("last_seen_at");--> statement-breakpoint
CREATE INDEX "user_external_user_id_idx" ON "users" USING btree ("external_user_id");--> statement-breakpoint
CREATE INDEX "user_status_idx" ON "users" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "user_username_lower_key" ON "users" USING btree (lower("username"));--> statement-breakpoint
CREATE INDEX "video_asset_video_id_idx" ON "video_asset" USING btree ("video_id");--> statement-breakpoint
CREATE UNIQUE INDEX "video_caption_language_unique" ON "video_caption" USING btree ("video_id","language_code");--> statement-breakpoint
CREATE INDEX "video_category_category_id_idx" ON "video_category" USING btree ("category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "video_chapter_position_unique" ON "video_chapter" USING btree ("video_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "video_chapter_start_unique" ON "video_chapter" USING btree ("video_id","start_seconds");--> statement-breakpoint
CREATE INDEX "video_image_video_id_type_idx" ON "video_image" USING btree ("video_id","type");--> statement-breakpoint
CREATE INDEX "video_report_video_id_idx" ON "video_report" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "video_report_status_idx" ON "video_report" USING btree ("status");--> statement-breakpoint
CREATE INDEX "video_tag_tag_id_idx" ON "video_tag" USING btree ("tag_id");--> statement-breakpoint
CREATE INDEX "video_upload_video_id_idx" ON "video_upload" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "video_view_event_video_created_idx" ON "video_view_event" USING btree ("video_id","created_at");--> statement-breakpoint
CREATE INDEX "video_view_event_user_id_idx" ON "video_view_event" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "video_view_event_session_id_idx" ON "video_view_event" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "video_channel_id_idx" ON "video" USING btree ("channel_id");--> statement-breakpoint
CREATE INDEX "video_type_idx" ON "video" USING btree ("type");--> statement-breakpoint
CREATE INDEX "video_type_visibility_status_idx" ON "video" USING btree ("type","visibility","status");--> statement-breakpoint
CREATE INDEX "video_published_at_idx" ON "video" USING btree ("published_at");--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_slug_unique" UNIQUE("slug");--> statement-breakpoint
ALTER TABLE "channel" ADD CONSTRAINT "channel_handle_unique" UNIQUE("handle");--> statement-breakpoint
ALTER TABLE "episode" ADD CONSTRAINT "episode_video_id_unique" UNIQUE("video_id");--> statement-breakpoint
ALTER TABLE "movie" ADD CONSTRAINT "movie_video_id_unique" UNIQUE("video_id");--> statement-breakpoint
ALTER TABLE "season" ADD CONSTRAINT "season_id_series_id_unique" UNIQUE("id","series_id");--> statement-breakpoint
ALTER TABLE "short" ADD CONSTRAINT "short_video_id_unique" UNIQUE("video_id");--> statement-breakpoint
ALTER TABLE "tag" ADD CONSTRAINT "tag_slug_unique" UNIQUE("slug");--> statement-breakpoint
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_upload_id_unique" UNIQUE("upload_id");--> statement-breakpoint
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_asset_id_unique" UNIQUE("asset_id");--> statement-breakpoint
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_playback_id_unique" UNIQUE("playback_id");--> statement-breakpoint
ALTER TABLE "video_asset" ADD CONSTRAINT "video_asset_track_id_unique" UNIQUE("track_id");--> statement-breakpoint
ALTER TABLE "video_caption" ADD CONSTRAINT "video_caption_provider_track_id_unique" UNIQUE("provider_track_id");--> statement-breakpoint
ALTER TABLE "video_upload" ADD CONSTRAINT "video_upload_provider_upload_id_unique" UNIQUE("provider_upload_id");--> statement-breakpoint
ALTER TABLE "video" ADD CONSTRAINT "video_slug_unique" UNIQUE("slug");