-- Run this in your Supabase SQL Editor to create the transcripts table securely

CREATE TABLE IF NOT EXISTS public.transcripts (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  text text NOT NULL,
  source text NOT NULL DEFAULT 'user',
  session_id text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS (Row Level Security) - Patient Data is Untouchable
ALTER TABLE public.transcripts ENABLE ROW LEVEL SECURITY;

-- Since we are inserting server-to-server strictly via Service Role Key, 
-- we do not need to create public INSERTS policies. The Service Key automatically bypasses RLS.

-- To view the transcripts in the dashboard, we create a basic select policy for authenticated doctors (if extended)
-- CREATE POLICY "Allow doctors to view transcripts" ON public.transcripts FOR SELECT TO authenticated USING (true);
