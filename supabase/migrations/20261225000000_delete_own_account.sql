-- Google Play requires that people who can sign up can also delete their account.
-- Removes the signed-in user; user_roles rows go with it (ON DELETE CASCADE).
-- Match records hold no reference to accounts and are kept.
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me uuid := auth.uid();
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'Sign in first' USING ERRCODE = 'insufficient_privilege';
  END IF;
  -- One deletion at a time, so two admins cannot each count the other and both leave.
  PERFORM pg_advisory_xact_lock(hashtext('public.delete_own_account'));
  IF public.has_role(me, 'admin')
     AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin' AND user_id <> me) THEN
    RAISE EXCEPTION 'You are the only admin. Make someone else an admin first.';
  END IF;
  DELETE FROM auth.users WHERE id = me;
END $$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
