// Utilitários comuns às Edge Functions do Sapiens Study.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2.117.2";

const ALLOWED = (Deno.env.get("ALLOWED_ORIGINS") ?? "https://sapiensstudy.com.br,https://www.sapiensstudy.com.br,http://localhost:8080,http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED.includes(origin) ? origin : ALLOWED[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Cliente com a sessão de quem chamou (respeita o RLS) e o id do usuário. */
export async function userClient(req: Request): Promise<{ supabase: SupabaseClient; userId: string }> {
  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) throw new HttpError(401, "Faça login de novo.");
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.auth.getUser(auth.slice(7));
  if (error || !data.user) throw new HttpError(401, "Faça login de novo.");
  return { supabase, userId: data.user.id };
}

/** Cliente de serviço: só para tabelas internas sem acesso público (ex.: cache). Nunca vai para o navegador. */
export function serviceClient(): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
}

export function serve(handler: (req: Request) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
    if (req.method !== "POST") return json(req, { error: "Método não permitido" }, 405);
    try {
      return await handler(req);
    } catch (e) {
      if (e instanceof HttpError) return json(req, { error: e.message }, e.status);
      console.error(e);
      return json(req, { error: "Erro inesperado. Tente de novo em instantes." }, 500);
    }
  });
}
