\set ON_ERROR_STOP on
-- Runs after rls.sql. User ...0a is the only admin; ...0b is not.
-- Signed-out visitors cannot call it.
SET ROLE anon;
DO $$
BEGIN
  BEGIN
    PERFORM delete_own_account();
    RAISE EXCEPTION 'anon could call delete_own_account';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
-- The only admin is stopped, so the app cannot be left with no one to run it.
SET ROLE authenticated;
SET request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
DO $$
BEGIN
  BEGIN
    PERFORM delete_own_account();
    RAISE EXCEPTION 'the only admin deleted themselves' USING ERRCODE = 'assert_failure';
  EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM LIKE '%only admin%', SQLERRM;
  END;
END $$;
-- Anyone else can, and only their own account goes.
SET request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
SELECT delete_own_account();
RESET ROLE;
DO $$
BEGIN
  ASSERT NOT EXISTS (SELECT 1 FROM auth.users WHERE id = '00000000-0000-0000-0000-00000000000b'), 'account not deleted';
  ASSERT NOT EXISTS (SELECT 1 FROM user_roles WHERE user_id = '00000000-0000-0000-0000-00000000000b'), 'role not deleted';
  ASSERT EXISTS (SELECT 1 FROM auth.users WHERE id = '00000000-0000-0000-0000-00000000000a'), 'another account was deleted';
END $$;
\echo ACCOUNT TESTS PASSED
