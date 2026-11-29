CREATE TABLE public.merchant_contract_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id text NOT NULL,
  file_path text NOT NULL UNIQUE,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes integer NOT NULL,
  sha256 text NOT NULL,
  contract_version text NOT NULL DEFAULT '1.0',
  status text NOT NULL DEFAULT 'under_review',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.merchant_contract_uploads TO service_role;
ALTER TABLE public.merchant_contract_uploads ENABLE ROW LEVEL SECURITY;
CREATE INDEX merchant_contract_uploads_merchant_idx ON public.merchant_contract_uploads (merchant_id, created_at DESC);