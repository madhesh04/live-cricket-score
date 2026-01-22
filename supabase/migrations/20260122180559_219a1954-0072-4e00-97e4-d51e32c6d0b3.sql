-- Add columns for summary visibility and break mode control
ALTER TABLE public.matches 
ADD COLUMN IF NOT EXISTS show_summary_on_live boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS is_break_active boolean DEFAULT false;