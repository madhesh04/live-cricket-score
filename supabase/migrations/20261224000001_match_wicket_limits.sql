-- Record each side's wicket limit when a match completes, so that editing a squad
-- later cannot change past "all out" results or net run rate.
ALTER TABLE public.matches
  ADD COLUMN IF NOT EXISTS team_a_wicket_limit integer,
  ADD COLUMN IF NOT EXISTS team_b_wicket_limit integer;

-- One fewer than the squad, at most 10; 10 when the squad is not registered.
CREATE OR REPLACE FUNCTION public.squad_wicket_limit(_team_id uuid)
RETURNS integer LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE WHEN count(*) > 1 THEN least(count(*) - 1, 10)::integer ELSE 10 END
  FROM public.players WHERE team_id = _team_id
$$;

CREATE OR REPLACE FUNCTION public.record_wicket_limits()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.status = 'completed' THEN
    NEW.team_a_wicket_limit := coalesce(NEW.team_a_wicket_limit, public.squad_wicket_limit(NEW.team_a_id));
    NEW.team_b_wicket_limit := coalesce(NEW.team_b_wicket_limit, public.squad_wicket_limit(NEW.team_b_id));
  ELSE
    NEW.team_a_wicket_limit := NULL;
    NEW.team_b_wicket_limit := NULL;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS record_match_wicket_limits ON public.matches;
CREATE TRIGGER record_match_wicket_limits
  BEFORE INSERT OR UPDATE OF status ON public.matches
  FOR EACH ROW EXECUTE FUNCTION public.record_wicket_limits();

-- Already completed matches are fixed at today's squad sizes.
UPDATE public.matches SET status = status WHERE status = 'completed';
