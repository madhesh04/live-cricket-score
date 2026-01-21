-- Create enum for player roles
CREATE TYPE public.player_role AS ENUM ('batsman', 'bowler', 'all_rounder', 'wicket_keeper');

-- Create enum for match status
CREATE TYPE public.match_status AS ENUM ('scheduled', 'live', 'completed');

-- Create enum for extras type
CREATE TYPE public.extras_type AS ENUM ('none', 'wide', 'no_ball', 'bye', 'leg_bye', 'penalty');

-- Create enum for wicket type
CREATE TYPE public.wicket_type AS ENUM ('none', 'bowled', 'caught', 'lbw', 'run_out', 'stumped', 'hit_wicket', 'retired', 'timed_out', 'obstructing');

-- Create teams table
CREATE TABLE public.teams (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    logo_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create players table
CREATE TABLE public.players (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    role player_role NOT NULL DEFAULT 'batsman',
    team_id UUID REFERENCES public.teams(id) ON DELETE CASCADE NOT NULL,
    jersey_number INTEGER,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create matches table
CREATE TABLE public.matches (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    team_a_id UUID REFERENCES public.teams(id) NOT NULL,
    team_b_id UUID REFERENCES public.teams(id) NOT NULL,
    total_overs INTEGER NOT NULL DEFAULT 20,
    status match_status NOT NULL DEFAULT 'scheduled',
    toss_winner_id UUID REFERENCES public.teams(id),
    toss_decision TEXT CHECK (toss_decision IN ('bat', 'bowl')),
    current_innings INTEGER DEFAULT 1 CHECK (current_innings IN (1, 2)),
    venue TEXT,
    match_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create ball_events table (immutable scoring records)
CREATE TABLE public.ball_events (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    match_id UUID REFERENCES public.matches(id) ON DELETE CASCADE NOT NULL,
    innings INTEGER NOT NULL CHECK (innings IN (1, 2)),
    over_number INTEGER NOT NULL CHECK (over_number >= 0),
    ball_number INTEGER NOT NULL CHECK (ball_number >= 1 AND ball_number <= 6),
    striker_id UUID REFERENCES public.players(id) NOT NULL,
    non_striker_id UUID REFERENCES public.players(id) NOT NULL,
    bowler_id UUID REFERENCES public.players(id) NOT NULL,
    runs INTEGER NOT NULL DEFAULT 0 CHECK (runs >= 0),
    extras_type extras_type NOT NULL DEFAULT 'none',
    extras_runs INTEGER NOT NULL DEFAULT 0 CHECK (extras_runs >= 0),
    is_wicket BOOLEAN NOT NULL DEFAULT false,
    wicket_type wicket_type NOT NULL DEFAULT 'none',
    wicket_player_id UUID REFERENCES public.players(id),
    fielder_id UUID REFERENCES public.players(id),
    is_legal_delivery BOOLEAN NOT NULL DEFAULT true,
    is_boundary_four BOOLEAN NOT NULL DEFAULT false,
    is_boundary_six BOOLEAN NOT NULL DEFAULT false,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create innings_summary view for quick score lookups
CREATE VIEW public.innings_summary AS
SELECT 
    match_id,
    innings,
    COALESCE(SUM(runs + extras_runs), 0) AS total_runs,
    COUNT(*) FILTER (WHERE is_wicket = true AND is_deleted = false) AS wickets,
    MAX(over_number) AS current_over,
    COUNT(*) FILTER (WHERE is_legal_delivery = true AND is_deleted = false) AS legal_balls
FROM public.ball_events
WHERE is_deleted = false
GROUP BY match_id, innings;

-- Enable Row Level Security
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ball_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for teams (public read, authenticated write)
CREATE POLICY "Teams are viewable by everyone" 
ON public.teams FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can insert teams" 
ON public.teams FOR INSERT 
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update teams" 
ON public.teams FOR UPDATE 
TO authenticated
USING (true);

-- RLS Policies for players (public read, authenticated write)
CREATE POLICY "Players are viewable by everyone" 
ON public.players FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can insert players" 
ON public.players FOR INSERT 
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update players" 
ON public.players FOR UPDATE 
TO authenticated
USING (true);

-- RLS Policies for matches (public read, authenticated write)
CREATE POLICY "Matches are viewable by everyone" 
ON public.matches FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can insert matches" 
ON public.matches FOR INSERT 
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update matches" 
ON public.matches FOR UPDATE 
TO authenticated
USING (true);

-- RLS Policies for ball_events (public read, authenticated write)
CREATE POLICY "Ball events are viewable by everyone" 
ON public.ball_events FOR SELECT 
USING (true);

CREATE POLICY "Authenticated users can insert ball events" 
ON public.ball_events FOR INSERT 
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update ball events" 
ON public.ball_events FOR UPDATE 
TO authenticated
USING (true);

-- Enable realtime for live scoring
ALTER PUBLICATION supabase_realtime ADD TABLE public.ball_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.matches;

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_teams_updated_at
    BEFORE UPDATE ON public.teams
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_players_updated_at
    BEFORE UPDATE ON public.players
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_matches_updated_at
    BEFORE UPDATE ON public.matches
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();