-- Funções de gatilho não devem ser chamadas pela API (aviso do Supabase Advisor).
REVOKE EXECUTE ON FUNCTION public.seed_user_defaults() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.schedule_knowledge_review() FROM PUBLIC, anon, authenticated;
