\set ON_ERROR_STOP on
INSERT INTO auth.users VALUES
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
UPDATE public.user_roles SET role = 'admin' WHERE user_id = '00000000-0000-0000-0000-00000000000a';

-- Admin can write every table.
SET ROLE authenticated;
SET request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
INSERT INTO teams (id, name, short_name) VALUES
  ('10000000-0000-0000-0000-000000000001', 'One', 'ONE'),
  ('10000000-0000-0000-0000-000000000002', 'Two', 'TWO');
INSERT INTO players (id, name, team_id) VALUES
  ('20000000-0000-0000-0000-000000000001', 'P1', '10000000-0000-0000-0000-000000000001');
INSERT INTO tournaments (id, name) VALUES ('30000000-0000-0000-0000-000000000001', 'Cup');
INSERT INTO tournament_teams (tournament_id, team_id) VALUES
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001');
INSERT INTO matches (id, team_a_id, team_b_id) VALUES
  ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002');
INSERT INTO ball_events (match_id, innings, over_number, ball_number, striker_id, non_striker_id, bowler_id)
  SELECT '40000000-0000-0000-0000-000000000001', 1, 0, 1, id, id, id FROM players;

-- A signed-up non-admin can read but not write.
SET request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
DO $$
DECLARE t text; n int;
BEGIN
  FOREACH t IN ARRAY ARRAY['teams','players','matches','ball_events','tournaments','tournament_teams'] LOOP
    EXECUTE format('SELECT count(*) FROM %I', t) INTO n;
    ASSERT n > 0, t || ': non-admin cannot read';
    EXECUTE format('UPDATE %I SET id = id', t);
    GET DIAGNOSTICS n = ROW_COUNT;
    ASSERT n = 0, t || ': non-admin could UPDATE';
  END LOOP;
  FOREACH t IN ARRAY ARRAY['ball_events','tournament_teams','tournaments','players'] LOOP
    EXECUTE format('DELETE FROM %I', t);
    GET DIAGNOSTICS n = ROW_COUNT;
    ASSERT n = 0, t || ': non-admin could DELETE';
  END LOOP;
  BEGIN
    INSERT INTO teams (name, short_name) VALUES ('Intruder', 'BAD');
    RAISE EXCEPTION 'teams: non-admin could INSERT';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  UPDATE user_roles SET role = 'admin' WHERE user_id = auth.uid();
  GET DIAGNOSTICS n = ROW_COUNT;
  ASSERT n = 0, 'user_roles: non-admin could promote itself';
END $$;

-- Signed-out visitors can read but not write.
SET ROLE anon;
SET request.jwt.claim.sub = '';
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM matches) = 1, 'anon cannot read';
  BEGIN
    INSERT INTO teams (name, short_name) VALUES ('Intruder', 'BAD');
    RAISE EXCEPTION 'teams: anon could INSERT';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
\echo RLS TESTS PASSED
