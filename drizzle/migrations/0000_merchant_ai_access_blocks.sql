CREATE TABLE public.merchant_ai_access_blocks (model text PRIMARY KEY, status integer NOT NULL, message text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.merchant_ai_access_blocks TO service_role;
ALTER TABLE public.merchant_ai_access_blocks ENABLE ROW LEVEL SECURITY;