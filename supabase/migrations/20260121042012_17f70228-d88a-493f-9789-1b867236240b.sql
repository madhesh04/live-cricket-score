-- Add DELETE policies for authenticated users
CREATE POLICY "Authenticated users can delete teams" 
ON public.teams 
FOR DELETE 
USING (true);

CREATE POLICY "Authenticated users can delete players" 
ON public.players 
FOR DELETE 
USING (true);

CREATE POLICY "Authenticated users can delete matches" 
ON public.matches 
FOR DELETE 
USING (true);

CREATE POLICY "Authenticated users can delete ball events" 
ON public.ball_events 
FOR DELETE 
USING (true);