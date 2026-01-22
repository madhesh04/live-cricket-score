-- Add break_audio_enabled column to matches table
ALTER TABLE public.matches 
ADD COLUMN break_audio_enabled boolean NOT NULL DEFAULT false;