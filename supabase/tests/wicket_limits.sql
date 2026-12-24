\set ON_ERROR_STOP on
-- Runs after rls.sql, as the database owner.
INSERT INTO teams (id, name, short_name) VALUES
  ('50000000-0000-0000-0000-000000000001', 'Six', 'SIX'),
  ('50000000-0000-0000-0000-000000000002', 'Full', 'FUL');
INSERT INTO players (name, team_id)
  SELECT 'p' || n, '50000000-0000-0000-0000-000000000001' FROM generate_series(1, 6) n;
INSERT INTO players (name, team_id)
  SELECT 'q' || n, '50000000-0000-0000-0000-000000000002' FROM generate_series(1, 12) n;
INSERT INTO matches (id, team_a_id, team_b_id) VALUES
  ('60000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000002');

DO $$
DECLARE m uuid := '60000000-0000-0000-0000-000000000001'; a int; b int;
BEGIN
  UPDATE matches SET status = 'completed' WHERE id = m;
  SELECT team_a_wicket_limit, team_b_wicket_limit INTO a, b FROM matches WHERE id = m;
  ASSERT a = 5 AND b = 10, format('on completion: expected 5/10, got %s/%s', a, b);

  INSERT INTO players (name, team_id) VALUES ('late', '50000000-0000-0000-0000-000000000001');
  UPDATE matches SET status = 'completed' WHERE id = m;
  SELECT team_a_wicket_limit INTO a FROM matches WHERE id = m;
  ASSERT a = 5, 'a later squad change must not alter a completed match';

  UPDATE matches SET status = 'live' WHERE id = m;
  SELECT team_a_wicket_limit INTO a FROM matches WHERE id = m;
  ASSERT a IS NULL, 'reopening must clear the recorded limit';

  UPDATE matches SET status = 'completed' WHERE id = m;
  SELECT team_a_wicket_limit INTO a FROM matches WHERE id = m;
  ASSERT a = 6, 'completing again records the current squad';
END $$;
\echo WICKET LIMIT TESTS PASSED
