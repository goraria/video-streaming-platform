CREATE TABLE IF NOT EXISTS public.platform_service (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  environment text NOT NULL CONSTRAINT platform_service_environment CHECK (environment IN ('local', 'production')),
  endpoint text NOT NULL CONSTRAINT platform_service_endpoint CHECK (endpoint ~ '^[a-z][a-z0-9-]{0,63}$' AND endpoint <> 'legacy'),
  name text NOT NULL,
  resource_identifier text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0 CONSTRAINT platform_service_sort_order CHECK (sort_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS platform_service_environment_endpoint
  ON public.platform_service (environment, endpoint) WHERE deleted_at IS NULL;
