ALTER TABLE "users" RENAME TO "user";--> statement-breakpoint
ALTER TABLE "user" DROP CONSTRAINT "users_external_user_id_unique";--> statement-breakpoint
ALTER TABLE "user" DROP CONSTRAINT "users_email_unique";--> statement-breakpoint
ALTER TABLE "channel_member" DROP CONSTRAINT "channel_member_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "channel" DROP CONSTRAINT "channel_owner_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "comment_report" DROP CONSTRAINT "comment_report_reporter_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "comment_report" DROP CONSTRAINT "comment_report_reviewed_by_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "playlist_video" DROP CONSTRAINT "playlist_video_added_by_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "playlist" DROP CONSTRAINT "playlist_owner_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "video_report" DROP CONSTRAINT "video_report_reporter_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "video_report" DROP CONSTRAINT "video_report_reviewed_by_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "video_upload" DROP CONSTRAINT "video_upload_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "video_view_event" DROP CONSTRAINT "video_view_event_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "watch_history" DROP CONSTRAINT "watch_history_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "channel_member" ADD CONSTRAINT "channel_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "channel" ADD CONSTRAINT "channel_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_report" ADD CONSTRAINT "comment_report_reporter_user_id_user_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_report" ADD CONSTRAINT "comment_report_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist_video" ADD CONSTRAINT "playlist_video_added_by_user_id_user_id_fk" FOREIGN KEY ("added_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playlist" ADD CONSTRAINT "playlist_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_report" ADD CONSTRAINT "video_report_reporter_user_id_user_id_fk" FOREIGN KEY ("reporter_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_report" ADD CONSTRAINT "video_report_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_upload" ADD CONSTRAINT "video_upload_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_view_event" ADD CONSTRAINT "video_view_event_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watch_history" ADD CONSTRAINT "watch_history_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_external_user_id_unique" UNIQUE("external_user_id");--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_email_unique" UNIQUE("email");