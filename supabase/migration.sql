CREATE TABLE public.bp_logs (
  id          BIGSERIAL    PRIMARY KEY,
  systolic    INTEGER      NOT NULL CHECK (systolic  BETWEEN 40 AND 250),
  diastolic   INTEGER      NOT NULL CHECK (diastolic BETWEEN 40 AND 250),
  recorded_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.bp_logs ENABLE ROW LEVEL SECURITY;

-- Allow logged-in users to insert their own readings
CREATE POLICY "authenticated users can insert"
ON public.bp_logs FOR INSERT TO authenticated WITH CHECK (true);

-- Index for time-ordered queries
CREATE INDEX idx_bp_logs_recorded_at ON public.bp_logs (recorded_at DESC);
