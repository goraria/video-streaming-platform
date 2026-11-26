-- Additive Video domain migration. Existing auth and other application schemas are untouched.
-- Retain historical IDs and URLs for operator recovery, but retire their provider integration.
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_enum e JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typname='asset_provider' AND e.enumlabel<>'media') THEN
  UPDATE video_asset SET status='errored',error_code='media_reupload_required' WHERE provider::text<>'media';
  ALTER TABLE video_asset ALTER COLUMN provider DROP DEFAULT;
  ALTER TABLE video_upload ALTER COLUMN provider DROP DEFAULT;
  ALTER TABLE video_asset ALTER COLUMN provider TYPE text USING 'media'::text;
  ALTER TABLE video_upload ALTER COLUMN provider TYPE text USING 'media'::text;
  DROP TYPE asset_provider;
  CREATE TYPE asset_provider AS ENUM('media');
  ALTER TABLE video_asset ALTER COLUMN provider TYPE asset_provider USING provider::asset_provider;
  ALTER TABLE video_upload ALTER COLUMN provider TYPE asset_provider USING provider::asset_provider;
  ALTER TABLE video_asset ALTER COLUMN provider SET DEFAULT 'media';
  ALTER TABLE video_upload ALTER COLUMN provider SET DEFAULT 'media';
 END IF;
END $$;
ALTER TABLE video ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1;
ALTER TABLE video ADD COLUMN IF NOT EXISTS media_asset_id uuid;
ALTER TABLE video ADD COLUMN IF NOT EXISTS media_owner_subject text;
ALTER TABLE video ADD COLUMN IF NOT EXISTS view_count bigint NOT NULL DEFAULT 0;
ALTER TABLE video_caption ADD COLUMN IF NOT EXISTS vtt text;
-- Legacy provider assets are retained for recovery, but cannot be played or republished.
UPDATE video SET status='preparing',visibility='draft',version=version+1
WHERE media_asset_id IS NULL AND status='ready';
CREATE TABLE IF NOT EXISTS video_playback_session (
 id uuid PRIMARY KEY,video_id uuid NOT NULL REFERENCES video(id) ON DELETE CASCADE,
 user_id uuid REFERENCES "user"(id) ON DELETE CASCADE,position double precision NOT NULL DEFAULT 0,
 credited double precision NOT NULL DEFAULT 0,sequence integer NOT NULL DEFAULT -1,
 counted boolean NOT NULL DEFAULT false,created_at timestamptz NOT NULL DEFAULT now(),
 touched_at timestamptz NOT NULL DEFAULT now(),expires_at timestamptz NOT NULL DEFAULT now()+interval '6 hours'
);
CREATE INDEX IF NOT EXISTS video_playback_expiry_idx ON video_playback_session(expires_at);
CREATE TABLE IF NOT EXISTS video_view_dedup (
 video_id uuid NOT NULL REFERENCES video(id) ON DELETE CASCADE,user_id uuid NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
 day date NOT NULL DEFAULT current_date,PRIMARY KEY(video_id,user_id,day)
);
CREATE TABLE IF NOT EXISTS video_delivery_outbox (
 id uuid PRIMARY KEY,video_id uuid NOT NULL REFERENCES video(id) ON DELETE CASCADE,
 kind text NOT NULL,version integer NOT NULL,checkpoint integer NOT NULL DEFAULT 0,
 attempts integer NOT NULL DEFAULT 0,available_at timestamptz NOT NULL DEFAULT now(),
 lease_id uuid,lease_until timestamptz,completed_at timestamptz,error text,
 UNIQUE(video_id,kind,version)
);
CREATE INDEX IF NOT EXISTS video_delivery_due_idx ON video_delivery_outbox(available_at) WHERE completed_at IS NULL;
ALTER TABLE video_delivery_outbox ADD COLUMN IF NOT EXISTS notification_cursor uuid;
ALTER TABLE video_delivery_outbox ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE video_delivery_outbox ADD COLUMN IF NOT EXISTS payload jsonb NOT NULL DEFAULT '{}';
