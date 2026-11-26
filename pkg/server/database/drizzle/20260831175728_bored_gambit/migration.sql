CREATE TYPE "public"."category_type" AS ENUM('genre', 'topic', 'audience', 'format');--> statement-breakpoint
CREATE TYPE "public"."series_status" AS ENUM('planned', 'ongoing', 'hiatus', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."video_type" AS ENUM('video', 'short', 'movie', 'episode', 'trailer', 'extra');--> statement-breakpoint
CREATE TABLE "episodes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"series_id" uuid NOT NULL,
	"season_id" uuid NOT NULL,
	"video_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"absolute_number" integer,
	"air_date" date,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "episodes_video_id_unique" UNIQUE("video_id")
);
--> statement-breakpoint
CREATE TABLE "movies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"tagline" text,
	"release_date" date,
	"country_code" varchar(2),
	"budget" integer,
	"revenue" integer,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "movies_video_id_unique" UNIQUE("video_id")
);
--> statement-breakpoint
CREATE TABLE "seasons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"series_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"poster_url" text,
	"trailer_url" text,
	"release_date" date,
	"visibility" "video_visibility" DEFAULT 'draft' NOT NULL,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "seasons_id_series_id_unique" UNIQUE("id","series_id")
);
--> statement-breakpoint
CREATE TABLE "series_categories" (
	"series_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "series_categories_series_id_category_id_pk" PRIMARY KEY("series_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "series" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel_id" uuid NOT NULL,
	"title" text NOT NULL,
	"original_title" text,
	"slug" varchar(255) NOT NULL,
	"description" text,
	"status" "series_status" DEFAULT 'planned' NOT NULL,
	"visibility" "video_visibility" DEFAULT 'draft' NOT NULL,
	"original_language" varchar(16),
	"age_rating" varchar(32),
	"poster_url" text,
	"backdrop_url" text,
	"trailer_url" text,
	"release_date" date,
	"end_date" date,
	"is_premium" boolean DEFAULT false NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"published_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "series_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "shorts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"video_id" uuid NOT NULL,
	"loop_playback" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "shorts_video_id_unique" UNIQUE("video_id")
);
--> statement-breakpoint
CREATE TABLE "video_categories" (
	"video_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "video_categories_video_id_category_id_pk" PRIMARY KEY("video_id","category_id")
);
--> statement-breakpoint
INSERT INTO "video_categories" ("video_id", "category_id", "is_primary")
SELECT "id", "category_id", true
FROM "videos"
WHERE "category_id" IS NOT NULL
ON CONFLICT DO NOTHING;--> statement-breakpoint
ALTER TABLE "videos" DROP CONSTRAINT "videos_category_id_categories_id_fk";
--> statement-breakpoint
DROP INDEX "videos_category_id_idx";--> statement-breakpoint
DROP INDEX "videos_visibility_status_idx";--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "parent_id" uuid;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "type" "category_type" DEFAULT 'genre' NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "position" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "videos" ADD COLUMN "type" "video_type" DEFAULT 'video' NOT NULL;--> statement-breakpoint
ALTER TABLE "videos" ADD COLUMN "original_title" text;--> statement-breakpoint
ALTER TABLE "videos" ADD COLUMN "language_code" varchar(16);--> statement-breakpoint
ALTER TABLE "videos" ADD COLUMN "age_rating" varchar(32);--> statement-breakpoint
ALTER TABLE "videos" ADD COLUMN "is_premium" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "videos" ADD COLUMN "is_featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "episodes" ADD CONSTRAINT "episodes_series_id_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episodes" ADD CONSTRAINT "episodes_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episodes" ADD CONSTRAINT "episodes_season_series_fkey" FOREIGN KEY ("season_id","series_id") REFERENCES "public"."seasons"("id","series_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movies" ADD CONSTRAINT "movies_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seasons" ADD CONSTRAINT "seasons_series_id_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series_categories" ADD CONSTRAINT "series_categories_series_id_series_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series_categories" ADD CONSTRAINT "series_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series" ADD CONSTRAINT "series_channel_id_channels_id_fk" FOREIGN KEY ("channel_id") REFERENCES "public"."channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shorts" ADD CONSTRAINT "shorts_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_categories" ADD CONSTRAINT "video_categories_video_id_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_categories" ADD CONSTRAINT "video_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "episodes_season_number_unique" ON "episodes" USING btree ("season_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "episodes_series_absolute_number_unique" ON "episodes" USING btree ("series_id","absolute_number");--> statement-breakpoint
CREATE INDEX "episodes_series_id_idx" ON "episodes" USING btree ("series_id");--> statement-breakpoint
CREATE INDEX "episodes_season_id_idx" ON "episodes" USING btree ("season_id");--> statement-breakpoint
CREATE INDEX "episodes_video_id_idx" ON "episodes" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "movies_video_id_idx" ON "movies" USING btree ("video_id");--> statement-breakpoint
CREATE UNIQUE INDEX "seasons_series_number_unique" ON "seasons" USING btree ("series_id","number");--> statement-breakpoint
CREATE INDEX "seasons_series_id_idx" ON "seasons" USING btree ("series_id");--> statement-breakpoint
CREATE INDEX "series_categories_category_id_idx" ON "series_categories" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "series_channel_id_idx" ON "series" USING btree ("channel_id");--> statement-breakpoint
CREATE INDEX "series_visibility_status_idx" ON "series" USING btree ("visibility","status");--> statement-breakpoint
CREATE INDEX "series_published_at_idx" ON "series" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "shorts_video_id_idx" ON "shorts" USING btree ("video_id");--> statement-breakpoint
CREATE INDEX "video_categories_category_id_idx" ON "video_categories" USING btree ("category_id");--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "categories_parent_id_idx" ON "categories" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "categories_type_position_idx" ON "categories" USING btree ("type","position");--> statement-breakpoint
CREATE INDEX "videos_type_idx" ON "videos" USING btree ("type");--> statement-breakpoint
CREATE INDEX "videos_type_visibility_status_idx" ON "videos" USING btree ("type","visibility","status");--> statement-breakpoint
ALTER TABLE "videos" DROP COLUMN "category_id";
