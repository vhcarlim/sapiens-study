-- Cache da leitura de editais pela IA (Edge Function extract-syllabus).
-- O mesmo edital + cargo não chama a IA de novo. Só a Edge Function (chave de serviço) lê e grava;
-- o RLS fica ligado e sem políticas, então ninguém pelo navegador acessa esta tabela.
CREATE TABLE IF NOT EXISTS public.syllabus_cache (
  hash text PRIMARY KEY,
  model text NOT NULL,
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.syllabus_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.syllabus_cache FROM anon, authenticated;
