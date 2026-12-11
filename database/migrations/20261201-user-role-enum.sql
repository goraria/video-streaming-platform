DO $$
DECLARE
  current_type regtype;
  expected_roles constant text[] := ARRAY['user', 'admin', 'vice', 'master'];
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('gorth:user-role-enum'));

  SELECT atttypid::regtype INTO STRICT current_type
    FROM pg_attribute
    WHERE attrelid = 'public."user"'::regclass
      AND attname = 'role' AND NOT attisdropped;

  IF to_regtype('public.user_role_enum') IS NULL THEN
    CREATE TYPE public.user_role_enum AS ENUM ('user', 'admin', 'vice', 'master');
  END IF;

  IF (SELECT array_agg(enumlabel::text ORDER BY enumsortorder)
      FROM pg_enum WHERE enumtypid = 'public.user_role_enum'::regtype)
      IS DISTINCT FROM expected_roles THEN
    RAISE EXCEPTION 'Unexpected values in public.user_role_enum';
  END IF;

  IF current_type <> 'public.user_role_enum'::regtype THEN
    IF EXISTS (SELECT 1 FROM public."user" WHERE role IS NULL OR NOT (role::text = ANY(expected_roles))) THEN
      RAISE EXCEPTION 'Unexpected user.role values. Resolve legacy roles before migration';
    END IF;

    ALTER TABLE public."user"
      ALTER COLUMN role DROP DEFAULT,
      ALTER COLUMN role TYPE public.user_role_enum USING (role::text::public.user_role_enum);
  END IF;

  ALTER TABLE public."user"
    ALTER COLUMN role SET DEFAULT 'user'::public.user_role_enum,
    ALTER COLUMN role SET NOT NULL;
END
$$;
