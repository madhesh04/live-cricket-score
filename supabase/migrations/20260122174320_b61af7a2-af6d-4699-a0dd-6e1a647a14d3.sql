-- Create tournament format enum
CREATE TYPE public.tournament_format AS ENUM ('round_robin', 'knockout', 'group_knockout', 'league');

-- Create tournament status enum
CREATE TYPE public.tournament_status AS ENUM ('draft', 'active', 'completed');

-- Create tournaments table
CREATE TABLE public.tournaments (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    format tournament_format NOT NULL DEFAULT 'league',
    status tournament_status NOT NULL DEFAULT 'draft',
    overs_per_match INTEGER NOT NULL DEFAULT 20,
    win_points INTEGER NOT NULL DEFAULT 2,
    tie_points INTEGER NOT NULL DEFAULT 1,
    loss_points INTEGER NOT NULL DEFAULT 0,
    no_result_points INTEGER NOT NULL DEFAULT 1,
    start_date TIMESTAMP WITH TIME ZONE,
    end_date TIMESTAMP WITH TIME ZONE,
    venue TEXT,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create tournament_teams table (many-to-many relationship)
CREATE TABLE public.tournament_teams (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
    team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
    group_name TEXT, -- For group stage tournaments (e.g., 'A', 'B')
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(tournament_id, team_id)
);

-- Add tournament_id to matches table
ALTER TABLE public.matches ADD COLUMN tournament_id UUID REFERENCES public.tournaments(id) ON DELETE SET NULL;

-- Enable RLS
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_teams ENABLE ROW LEVEL SECURITY;

-- RLS policies for tournaments
CREATE POLICY "Tournaments are viewable by everyone" 
ON public.tournaments 
FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can insert tournaments" 
ON public.tournaments 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Authenticated users can update tournaments" 
ON public.tournaments 
FOR UPDATE 
USING (true);

CREATE POLICY "Authenticated users can delete tournaments" 
ON public.tournaments 
FOR DELETE 
USING (true);

-- RLS policies for tournament_teams
CREATE POLICY "Tournament teams are viewable by everyone" 
ON public.tournament_teams 
FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can insert tournament teams" 
ON public.tournament_teams 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Authenticated users can update tournament teams" 
ON public.tournament_teams 
FOR UPDATE 
USING (true);

CREATE POLICY "Authenticated users can delete tournament teams" 
ON public.tournament_teams 
FOR DELETE 
USING (true);

-- Add updated_at trigger to tournaments
CREATE TRIGGER update_tournaments_updated_at
BEFORE UPDATE ON public.tournaments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();