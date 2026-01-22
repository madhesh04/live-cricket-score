-- Add result column to matches table for tied/super over tracking
ALTER TABLE public.matches 
ADD COLUMN result TEXT DEFAULT NULL,
ADD COLUMN winner_team_id UUID DEFAULT NULL,
ADD COLUMN is_super_over BOOLEAN DEFAULT false,
ADD COLUMN parent_match_id UUID DEFAULT NULL;