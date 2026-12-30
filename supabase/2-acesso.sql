-- Regras de acesso no Supabase. Roda na mesma transação de estrutura.sql, antes de qualquer dado.
-- anon: ninguém sem login lê nada. authenticated: só quem estiver em privado.donos.
CREATE SCHEMA IF NOT EXISTS privado;
REVOKE ALL ON SCHEMA privado FROM PUBLIC, anon, authenticated;
CREATE TABLE IF NOT EXISTS privado.donos (usuario_id uuid PRIMARY KEY, incluido_em timestamptz NOT NULL DEFAULT now());
ALTER TABLE privado.donos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON privado.donos FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION privado.e_dono() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS
$$ SELECT EXISTS (SELECT 1 FROM privado.donos WHERE usuario_id = auth.uid()) $$;
REVOKE ALL ON FUNCTION privado.e_dono() FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA privado TO authenticated;
GRANT EXECUTE ON FUNCTION privado.e_dono() TO authenticated;

ALTER FUNCTION public.aplicar_movimentacao() SET search_path = public;
ALTER FUNCTION public.proteger_quantidade() SET search_path = public;
ALTER FUNCTION public.proteger_historico() SET search_path = public;
ALTER VIEW public.estoque_atual SET (security_invoker = true);  -- a visão respeita as regras das tabelas

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.aplicar_movimentacao(), public.proteger_quantidade(), public.proteger_historico() FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;

GRANT SELECT ON public.cartas, public.itens_estoque, public.movimentacoes, public.estoque_atual TO authenticated;
GRANT INSERT, UPDATE ON public.cartas, public.itens_estoque TO authenticated;
GRANT INSERT ON public.movimentacoes TO authenticated;

ALTER TABLE public.cartas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itens_estoque ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.importacoes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS dono ON public.cartas;
DROP POLICY IF EXISTS dono ON public.itens_estoque;
DROP POLICY IF EXISTS dono ON public.movimentacoes;
CREATE POLICY dono ON public.cartas TO authenticated USING ((SELECT privado.e_dono())) WITH CHECK ((SELECT privado.e_dono()));
CREATE POLICY dono ON public.itens_estoque TO authenticated USING ((SELECT privado.e_dono())) WITH CHECK ((SELECT privado.e_dono()));
CREATE POLICY dono ON public.movimentacoes TO authenticated USING ((SELECT privado.e_dono())) WITH CHECK ((SELECT privado.e_dono()));

-- O aplicativo cria estas em 3-app.sql, 5-fotos.sql, 6-ficharios.sql, 8-imagens-selados.sql, 9-precos-selados.sql e 10-loja.sql. O REVOKE acima tira a permissão delas, então devolve aqui.
DO $$
BEGIN
  IF to_regclass('public.precos_referencia') IS NOT NULL THEN
    GRANT SELECT, INSERT, UPDATE ON public.precos_referencia TO authenticated;
    GRANT SELECT ON public.precos_atuais TO authenticated;
  END IF;
  IF to_regclass('public.fotos_cartas') IS NOT NULL THEN
    GRANT SELECT, INSERT, UPDATE ON public.fotos_cartas TO authenticated;
  END IF;
  IF to_regclass('public.fotos_selados') IS NOT NULL THEN
    GRANT SELECT, INSERT, UPDATE ON public.fotos_selados TO authenticated;
  END IF;
  IF to_regclass('public.selados_de_fora') IS NOT NULL THEN
    GRANT SELECT ON public.selados_de_fora, public.selados_escolhidos TO authenticated;
  END IF;
  IF to_regclass('public.noticias') IS NOT NULL THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.noticias TO authenticated;
  END IF;
  IF to_regclass('public.ficharios') IS NOT NULL THEN
    GRANT SELECT, DELETE ON public.ficharios TO authenticated;
    GRANT INSERT (nome, colunas, linhas, cor), UPDATE (nome, colunas, linhas, cor, paginas) ON public.ficharios TO authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON public.fichario_cartas TO authenticated;
    GRANT SELECT ON public.ficharios_resumo TO authenticated;
  END IF;
END $$;
