-- Add crowd audio sync columns to matches table
ALTER TABLE matches ADD COLUMN IF NOT EXISTS crowd_audio_enabled boolean DEFAULT false;
ALTER TABLE matches ADD COLUMN IF NOT EXISTS crowd_audio_started_at timestamp with time zone DEFAULT null;

-- Add comment for documentation
COMMENT ON COLUMN matches.crowd_audio_enabled IS 'Controls whether crowd audio should play on all viewer devices';
COMMENT ON COLUMN matches.crowd_audio_started_at IS 'Timestamp when crowd audio was last started';
