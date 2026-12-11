-- Retire the two tables left over from the pre-Better-Auth migration.
DROP TABLE IF EXISTS public.legacy_session, public.legacy_verification RESTRICT;
