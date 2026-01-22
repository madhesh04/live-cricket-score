-- Add break duration column (in seconds)
ALTER TABLE public.matches 
ADD COLUMN IF NOT EXISTS break_duration_seconds integer DEFAULT 300;

-- Add break started timestamp to track countdown
ALTER TABLE public.matches 
ADD COLUMN IF NOT EXISTS break_started_at timestamp with time zone;