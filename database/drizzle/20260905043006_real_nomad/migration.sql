ALTER TABLE "comment_reactions" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "comments" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "subscriptions" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "video_reactions" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "comment_reports" DROP CONSTRAINT IF EXISTS "comment_reports_comment_id_comments_id_fk";--> statement-breakpoint
DROP TABLE "comment_reactions" CASCADE;--> statement-breakpoint
DROP TABLE "comments" CASCADE;--> statement-breakpoint
DROP TABLE "subscriptions" CASCADE;--> statement-breakpoint
DROP TABLE "video_reactions" CASCADE;--> statement-breakpoint
DROP TYPE "public"."comment_status";--> statement-breakpoint
DROP TYPE "public"."notification_level";--> statement-breakpoint
DROP TYPE "public"."reaction_type";
