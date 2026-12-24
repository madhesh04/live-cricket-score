\set ON_ERROR_STOP on
-- Runs after rls.sql. Users ...0a (admin) and ...0b (not admin) exist.
INSERT INTO teams (id, name, short_name) VALUES
  ('70000000-0000-0000-0000-000000000001', 'UA', 'UA'), ('70000000-0000-0000-0000-000000000002', 'UB', 'UB');
INSERT INTO players (id, name, team_id) VALUES
  ('70000000-0000-0000-0000-000000000003', 'u', '70000000-0000-0000-0000-000000000001');
INSERT INTO matches (id, team_a_id, team_b_id, status, result, winner_team_id, current_innings) VALUES
  ('80000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001',
   '70000000-0000-0000-0000-000000000002', 'completed', 'won', '70000000-0000-0000-0000-000000000001', 2);
INSERT INTO ball_events (id, match_id, innings, over_number, ball_number, striker_id, non_striker_id, bowler_id)
  SELECT v.id::uuid, '80000000-0000-0000-0000-000000000001', v.i, 0, 1, p.id, p.id, p.id
  FROM (VALUES ('90000000-0000-0000-0000-000000000001', 1), ('90000000-0000-0000-0000-000000000002', 2)) v(id, i),
       players p WHERE p.id = '70000000-0000-0000-0000-000000000003';

-- A non-admin cannot undo, and nothing changes.
SET ROLE authenticated;
SET request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
DO $$
BEGIN
  BEGIN
    PERFORM undo_delivery('90000000-0000-0000-0000-000000000002');
    RAISE EXCEPTION 'non-admin could undo';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

-- If the delete fails, the reopen is rolled back with it.
CREATE FUNCTION test_fail_write() RETURNS trigger LANGUAGE plpgsql AS
  $$ BEGIN RAISE EXCEPTION 'simulated failure'; END $$;
CREATE TRIGGER test_block BEFORE UPDATE ON ball_events FOR EACH ROW EXECUTE FUNCTION test_fail_write();
SET ROLE authenticated;
SET request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
DO $$
BEGIN
  BEGIN
    PERFORM undo_delivery('90000000-0000-0000-0000-000000000002');
    RAISE EXCEPTION 'expected the simulated failure';
  EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM = 'simulated failure', SQLERRM;
  END;
  ASSERT (SELECT status = 'completed' AND result = 'won' FROM matches WHERE id = '80000000-0000-0000-0000-000000000001'),
    'match was reopened although the delete failed';
END $$;
RESET ROLE;
DROP TRIGGER test_block ON ball_events;

-- If reopening the match fails, the delivery is not deleted.
CREATE TRIGGER test_block BEFORE UPDATE ON matches FOR EACH ROW EXECUTE FUNCTION test_fail_write();
SET ROLE authenticated;
DO $$
BEGIN
  BEGIN
    PERFORM undo_delivery('90000000-0000-0000-0000-000000000002');
    RAISE EXCEPTION 'expected the simulated failure';
  EXCEPTION WHEN raise_exception THEN ASSERT SQLERRM = 'simulated failure', SQLERRM;
  END;
  ASSERT (SELECT NOT is_deleted FROM ball_events WHERE id = '90000000-0000-0000-0000-000000000002'),
    'delivery was deleted although the reopen failed';
END $$;
RESET ROLE;
DROP TRIGGER test_block ON matches;

SET ROLE authenticated;
DO $$
DECLARE m uuid := '80000000-0000-0000-0000-000000000001';
BEGIN
  PERFORM undo_delivery('90000000-0000-0000-0000-000000000002');
  ASSERT (SELECT is_deleted FROM ball_events WHERE id = '90000000-0000-0000-0000-000000000002'), 'not deleted';
  ASSERT (SELECT status = 'live' AND result IS NULL AND winner_team_id IS NULL AND current_innings = 2
          FROM matches WHERE id = m), 'winning ball: match not reopened';
  -- Repeating after a lost reply does nothing.
  PERFORM undo_delivery('90000000-0000-0000-0000-000000000002');
  -- Undoing the first innings' last ball returns to that innings.
  PERFORM undo_delivery('90000000-0000-0000-0000-000000000001');
  ASSERT (SELECT current_innings = 1 FROM matches WHERE id = m), 'innings not restored';
END $$;
RESET ROLE;
\echo UNDO TESTS PASSED
