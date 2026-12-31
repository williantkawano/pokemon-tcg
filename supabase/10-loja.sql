-- Loja do cliente: a lista do que está à venda e as notícias da home.
-- Onde rodar: painel do Supabase > SQL Editor. Cole tudo e clique em Run. Rode antes o 3-app.sql, o 5-fotos.sql e o 8-imagens-selados.sql.
-- Pode rodar de novo sem perder dados. Não muda nada no estoque.
--
-- O que aparece para o cliente: só itens da loja com a situação "À venda", com preço e com unidade em estoque.
-- O que nunca aparece: custo, caixa, histórico, coleção pessoal, bulk e a quantidade exata acima de 10.
-- As tabelas do estoque continuam fechadas. O cliente só alcança as duas funções daqui, e só depois de entrar na conta.

BEGIN;

DO $$ BEGIN
  IF to_regprocedure('privado.e_dono()') IS NULL THEN RAISE EXCEPTION 'Rode primeiro o arquivo supabase/3-app.sql.'; END IF;
  IF to_regclass('public.fotos_cartas') IS NULL THEN RAISE EXCEPTION 'Rode primeiro o arquivo supabase/5-fotos.sql.'; END IF;
  IF to_regclass('public.fotos_selados') IS NULL THEN RAISE EXCEPTION 'Rode primeiro o arquivo supabase/8-imagens-selados.sql.'; END IF;
END $$;

-- Notícias da home, escritas na página noticias/. "item_id" é o produto que ilustra a notícia.
CREATE TABLE IF NOT EXISTS public.noticias (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tipo      text NOT NULL CHECK (tipo IN ('lancamento','promocao','evento','aviso')),
  titulo    text NOT NULL CHECK (length(btrim(titulo)) BETWEEN 1 AND 70),
  texto     text CHECK (length(texto) <= 160),
  botao     text CHECK (length(botao) <= 30),
  destino   text CHECK (length(destino) <= 300 AND (destino IN ('cards','selados','fichario','sorteios') OR destino ~ '^https://[^\s<>"]+$')),
  item_id   bigint REFERENCES public.itens_estoque (id) ON DELETE SET NULL,
  comeca    date,
  termina   date,
  publicada boolean NOT NULL DEFAULT false,
  criado_em timestamptz NOT NULL DEFAULT now(),
  CHECK (termina >= comeca)
);
ALTER TABLE public.noticias ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dono ON public.noticias;
CREATE POLICY dono ON public.noticias TO authenticated USING ((SELECT privado.e_dono())) WITH CHECK ((SELECT privado.e_dono()));
REVOKE ALL ON public.noticias FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.noticias TO authenticated;

-- A regra do que está à venda fica só aqui.
CREATE OR REPLACE VIEW privado.a_venda AS
SELECT i.* FROM public.itens_estoque i
WHERE i.area = 'loja' AND i.tipo IN ('carta','selado') AND i.situacao = 'a_venda' AND i.preco > 0 AND i.quantidade > 0;
REVOKE ALL ON privado.a_venda FROM PUBLIC, anon, authenticated;

-- Tudo que a home precisa, em uma leitura só. Cada campo é escolhido um a um, para uma coluna nova do estoque não vazar sozinha.
CREATE OR REPLACE FUNCTION public.loja_vitrine() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT jsonb_build_object(
    'itens', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', i.id, 'tipo', i.tipo, 'nome', i.nome, 'colecao', i.colecao, 'carta_id', i.carta_id, 'id_impresso', c.id_impresso, 'artista', c.artista,
        'acabamento', i.acabamento, 'estado', i.estado, 'idioma', i.idioma, 'embalagem', i.embalagem, 'preco', i.preco, 'disponivel', least(i.quantidade, 10),
        'produto', s.produto, 'sku', CASE WHEN i.tipo = 'selado' THEN i.sku END,
        'imagem', coalesce(fc.imagem, fs.imagem), 'tem_foto', coalesce(fc.tem_foto, fs.tem_foto, false)) ORDER BY i.criado_em DESC, i.id DESC), '[]')
      FROM privado.a_venda i
      LEFT JOIN public.cartas c ON c.id = i.carta_id
      LEFT JOIN LATERAL (SELECT substring(i.sku FROM '^sel-(.+?_[A-Z0-9]+_[A-Z]+)_') AS produto WHERE i.tipo = 'selado') s ON true
      LEFT JOIN public.fotos_cartas fc ON fc.carta_id = i.carta_id
      LEFT JOIN public.fotos_selados fs ON fs.produto = s.produto),
    'noticias', (SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', n.id, 'tipo', n.tipo, 'titulo', n.titulo, 'texto', n.texto, 'botao', n.botao, 'destino', n.destino, 'item_id', n.item_id) ORDER BY n.criado_em DESC, n.id DESC), '[]')
      FROM public.noticias n, (SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date AS dia) hoje
      WHERE n.publicada AND coalesce(n.comeca, hoje.dia) <= hoje.dia AND coalesce(n.termina, hoje.dia) >= hoje.dia))
$$;

-- A foto do Will, uma por vez, e só de item à venda.
CREATE OR REPLACE FUNCTION public.loja_foto(item bigint) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(fc.foto, fs.foto) FROM privado.a_venda i
  LEFT JOIN public.fotos_cartas fc ON fc.carta_id = i.carta_id
  LEFT JOIN public.fotos_selados fs ON i.tipo = 'selado' AND fs.produto = substring(i.sku FROM '^sel-(.+?_[A-Z0-9]+_[A-Z]+)_')
  WHERE i.id = loja_foto.item
$$;
-- Só quem entrou na conta vê a loja, desde 31/12/2026. Antes, qualquer visitante via.
REVOKE ALL ON FUNCTION public.loja_vitrine(), public.loja_foto(bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.loja_vitrine(), public.loja_foto(bigint) TO authenticated;

-- Confere a segurança como alguém sem conta e como um visitante com conta (um código inventado). Se algo vazar, tudo é desfeito.
DO $$
DECLARE t text; n bigint; ruins text[] := '{}'; campos text[];
BEGIN
  SELECT coalesce(array_agg(c.relname::text), '{}') INTO ruins FROM pg_class c
  WHERE c.relnamespace IN ('public'::regnamespace, 'privado'::regnamespace) AND c.relkind IN ('r','p','v') AND has_table_privilege('anon', c.oid, 'SELECT');
  SELECT coalesce(array_agg(DISTINCT k), '{}') INTO campos FROM jsonb_array_elements(public.loja_vitrine() -> 'itens') x, jsonb_object_keys(x) k
  WHERE k IN ('custo','local','quantidade','referencia_eur','situacao','area');
  ruins := ruins || campos;
  IF has_function_privilege('anon', 'public.loja_vitrine()', 'EXECUTE') OR has_function_privilege('anon', 'public.loja_foto(bigint)', 'EXECUTE') THEN ruins := ruins || 'a loja, sem ter conta'::text; END IF;
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000000","role":"authenticated"}', true);
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000000', true);
  FOREACH t IN ARRAY ARRAY['cartas','itens_estoque','movimentacoes','estoque_atual','fotos_cartas','fotos_selados','noticias'] LOOP
    CONTINUE WHEN NOT has_table_privilege('authenticated', 'public.' || t, 'SELECT');
    SET LOCAL ROLE authenticated;
    EXECUTE format('SELECT count(*) FROM (SELECT 1 FROM public.%I LIMIT 1) x', t) INTO n;
    RESET ROLE;
    IF n > 0 THEN ruins := ruins || t; END IF;
  END LOOP;
  PERFORM set_config('request.jwt.claims', '', true); PERFORM set_config('request.jwt.claim.sub', '', true);
  IF cardinality(ruins) > 0 THEN RAISE EXCEPTION 'PARE: um visitante conseguiria ver: %. Nada foi mudado.', array_to_string(ruins, ', '); END IF;
END $$;

NOTIFY pgrst, 'reload schema';
COMMIT;

-- Confira: "Pronto" quer dizer que o teste de segurança passou. "À venda na loja" é quantos itens o cliente vai ver.
SELECT 'Pronto' AS "Loja", (SELECT count(*) FROM privado.a_venda) AS "À venda na loja",
  (SELECT count(*) FROM public.itens_estoque WHERE area = 'loja' AND quantidade > 0 AND tipo IN ('carta','selado') AND id NOT IN (SELECT id FROM privado.a_venda)) AS "Em estoque, mas fora da loja";
