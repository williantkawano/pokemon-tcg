-- Painel de demanda da gestão: soma o que está marcado como "Procuro" nos fichários de todas as pessoas.
-- Onde rodar: painel do Supabase > SQL Editor. Cole tudo e clique em Run. Rode antes o 3-app.sql e o 6-ficharios.sql.
-- Pode rodar de novo sem perder dados. Não muda nenhum fichário nem o estoque.
--
-- Privacidade: só quem cuida da loja consegue chamar. A resposta não tem nome, e-mail, código da conta nem nome de fichário:
-- cada pessoa vira só um número (1, 2, 3...), para contar quantas pessoas diferentes procuram a mesma carta.

BEGIN;

DO $$ BEGIN
  IF to_regclass('public.fichario_cartas') IS NULL THEN RAISE EXCEPTION 'Rode primeiro o arquivo supabase/6-ficharios.sql.'; END IF;
END $$;

-- Uma linha por carta e pessoa. "meu" diz se a pessoa cuida da loja, para separar o interesse dos clientes do seu.
CREATE OR REPLACE FUNCTION public.app_demanda() RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT privado.e_dono() THEN RAISE EXCEPTION 'Esta parte é só para quem cuida da loja.' USING ERRCODE = '42501'; END IF;
  RETURN (
    WITH procuras AS (
      SELECT f.usuario_id, c.carta_id, max(c.nome) AS nome, max(c.id_impresso) AS id_impresso, max(c.colecao) AS colecao, max(c.idioma) AS idioma, count(*) AS quantidade
      FROM public.fichario_cartas c JOIN public.ficharios f ON f.id = c.fichario_id
      WHERE c.situacao = 'procuro' GROUP BY f.usuario_id, c.carta_id)
    SELECT coalesce(jsonb_agg(jsonb_build_object('carta_id', p.carta_id, 'nome', p.nome, 'id_impresso', p.id_impresso, 'colecao', p.colecao, 'idioma', p.idioma,
      'pessoa', p.pessoa, 'meu', p.meu, 'quantidade', p.quantidade)), '[]')
    FROM (SELECT q.*, dense_rank() OVER (ORDER BY md5(q.usuario_id::text)) AS pessoa,
            EXISTS (SELECT 1 FROM privado.donos d WHERE d.usuario_id = q.usuario_id) AS meu FROM procuras q) p);
END $$;
REVOKE ALL ON FUNCTION public.app_demanda() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_demanda() TO authenticated;

-- Confere a segurança: um visitante com conta (um código inventado) precisa ser recusado. Se não for, tudo é desfeito.
DO $$
DECLARE passou boolean := false;
BEGIN
  IF has_function_privilege('anon', 'public.app_demanda()', 'EXECUTE') THEN RAISE EXCEPTION 'PARE: alguém sem conta conseguiria ver a demanda. Nada foi mudado.'; END IF;
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000000","role":"authenticated"}', true);
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000000', true);
  BEGIN
    PERFORM public.app_demanda(); passou := true;
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claims', '', true); PERFORM set_config('request.jwt.claim.sub', '', true);
  IF passou THEN RAISE EXCEPTION 'PARE: um visitante conseguiria ver a demanda. Nada foi mudado.'; END IF;
END $$;

NOTIFY pgrst, 'reload schema';
COMMIT;

-- Confira: "Pronto" quer dizer que o teste de segurança passou.
SELECT 'Pronto' AS "Painel de demanda", (SELECT count(*) FROM public.fichario_cartas WHERE situacao = 'procuro') AS "Cartas marcadas como Procuro";
