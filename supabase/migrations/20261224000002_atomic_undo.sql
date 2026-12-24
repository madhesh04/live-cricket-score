-- Undo removes a delivery and, where that delivery ended the match or an innings,
-- reopens it. One function so that both happen or neither does.
-- SECURITY INVOKER: the admin-only write policies still apply to the caller.
CREATE OR REPLACE FUNCTION public.undo_delivery(_ball_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE ball public.ball_events;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can undo a delivery' USING ERRCODE = 'insufficient_privilege';
  END IF;

  SELECT * INTO ball FROM public.ball_events WHERE id = _ball_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Delivery not found';
  END IF;
  -- Already undone, for example when the reply to an earlier call was lost.
  IF ball.is_deleted THEN
    RETURN;
  END IF;

  UPDATE public.matches SET status = 'live', result = NULL, winner_team_id = NULL
    WHERE id = ball.match_id AND status = 'completed' AND result IN ('won', 'tied');
  UPDATE public.matches SET current_innings = ball.innings
    WHERE id = ball.match_id AND current_innings > ball.innings;
  UPDATE public.ball_events SET is_deleted = true WHERE id = _ball_id;
END $$;
