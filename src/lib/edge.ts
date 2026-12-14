import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

/**
 * Chama uma Edge Function do Supabase com a sessão do usuário logado.
 * Em caso de erro, devolve a mensagem amigável que a função mandou ({ error: "..." }).
 */
export async function callEdge<T>(name: string, body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body: body as Record<string, unknown> });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const msg = await error.context
        .json()
        .then((j: { error?: string }) => j?.error)
        .catch(() => undefined);
      throw new Error(msg || "O servidor não respondeu como esperado. Tente de novo.");
    }
    throw new Error("Não foi possível falar com o servidor. Verifique sua conexão.");
  }
  return data as T;
}
