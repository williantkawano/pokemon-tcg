-- Preço de fora dos produtos selados, em reais, atualizado todo dia. Rode uma vez no SQL Editor, depois do 3-app.sql e do 4-precos-diarios.sql.
-- Pode rodar de novo sem perder dados. Não usa senha nem chave, e nunca muda o seu preço.
--
-- Fonte: tcgcsv.com, que repassa de graça os preços do TCGplayer (Estados Unidos), uma vez por dia.
-- As regras dela: consultar pelo servidor, no máximo uma vez por dia, dizendo quem consulta. Por isso a consulta é feita aqui, e não no aplicativo.
-- Só busca as coleções dos selados que você tem em estoque. Para desligar: SELECT cron.unschedule('precos-selados');

BEGIN;

DO $$ BEGIN
  IF to_regprocedure('privado.cotacoes()') IS NULL THEN RAISE EXCEPTION 'Rode primeiro o arquivo supabase/4-precos-diarios.sql.'; END IF;
END $$;

-- Qual grupo do TCGplayer é cada coleção. Coleção nova: acrescente uma linha. A lista está em https://tcgcsv.com/tcgplayer/3/groups
CREATE TABLE IF NOT EXISTS privado.grupos_selados (colecao text PRIMARY KEY, grupo integer NOT NULL, nomes_em date, precos_em date);
ALTER TABLE privado.grupos_selados ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON privado.grupos_selados FROM PUBLIC, anon, authenticated;
INSERT INTO privado.grupos_selados (colecao, grupo) VALUES
  ('swsh1', 2585), ('swsh2', 2626), ('swsh3', 2675), ('swsh3.5', 2685), ('swsh4', 2701), ('swsh4.5', 2754), ('swsh5', 2765), ('swsh6', 2807), ('swsh7', 2848), ('cel25', 2867),
  ('swsh8', 2906), ('swsh9', 2948), ('swsh10', 3040), ('swsh10.5', 3064), ('swsh11', 3118), ('swsh12', 3170), ('swsh12.5', 17688),
  ('sv01', 22873), ('sv02', 23120), ('sv03', 23228), ('sv03.5', 23237), ('sv04', 23286), ('sv04.5', 23353), ('sv05', 23381), ('sv06', 23473), ('sv06.5', 23529), ('sv07', 23537),
  ('sv08', 23651), ('sv08.5', 23821), ('sv09', 24073), ('sv10', 24269), ('sv10.5b', 24325), ('sv10.5w', 24326),
  ('me01', 24380), ('me02', 24448), ('me02.5', 24541), ('me03', 24587), ('me04', 24655), ('me05', 24688), ('30th', 24722), ('me06', 24831)
ON CONFLICT (colecao) DO UPDATE SET grupo = excluded.grupo;

-- Produtos selados de cada coleção no TCGplayer, com o último preço em dólar.
CREATE TABLE IF NOT EXISTS public.selados_de_fora (
  product_id integer PRIMARY KEY, colecao text NOT NULL, nome text NOT NULL, preco_usd numeric(12,2), preco_em date
);
-- O produto que você escolheu, quando o aplicativo não consegue decidir sozinho. A chave é a mesma das imagens: 30th_ETB_EN.
CREATE TABLE IF NOT EXISTS public.selados_escolhidos (
  produto text PRIMARY KEY, product_id integer NOT NULL REFERENCES public.selados_de_fora (product_id)
);
ALTER TABLE public.selados_de_fora ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.selados_escolhidos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dono ON public.selados_de_fora;
CREATE POLICY dono ON public.selados_de_fora FOR SELECT TO authenticated USING ((SELECT privado.e_dono()));
DROP POLICY IF EXISTS dono ON public.selados_escolhidos;
CREATE POLICY dono ON public.selados_escolhidos FOR SELECT TO authenticated USING ((SELECT privado.e_dono()));
REVOKE ALL ON public.selados_de_fora, public.selados_escolhidos FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.selados_de_fora, public.selados_escolhidos TO authenticated;

-- Selados em estoque, com o código aberto em partes. Japoneses e chineses ficam de fora: a caixa de lá é outro produto.
CREATE OR REPLACE VIEW privado.selados_em_estoque AS
SELECT i.id, p[1] AS colecao, p[2] AS formato, p[1] || '_' || p[2] || '_' || p[3] AS produto
FROM public.itens_estoque i CROSS JOIN LATERAL regexp_match(i.sku, '^sel-(.+?)_([A-Z0-9]+)_([A-Z]+)_') p
WHERE i.tipo = 'selado' AND i.quantidade > 0 AND p IS NOT NULL AND p[3] NOT IN ('JP', 'ZH');
REVOKE ALL ON privado.selados_em_estoque FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION privado.le_tcgcsv(caminho text) RETURNS jsonb
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE r record;
BEGIN
  PERFORM extensions.http_set_curlopt('CURLOPT_TIMEOUT', '20');
  SELECT h.status, h.content INTO r FROM extensions.http(('GET', 'https://tcgcsv.com/tcgplayer/3/' || caminho, ARRAY[extensions.http_header('User-Agent', 'EstoqueTCG/1.0')], NULL, NULL)::extensions.http_request) h;
  IF r.status <> 200 THEN RAISE EXCEPTION 'Resposta % de tcgcsv.com', r.status; END IF;
  RETURN r.content::jsonb -> 'results';
END $$;

-- O produto certo: o que você escolheu ou, se só um serve para o formato, ele. Com dois ETBs na coleção, por exemplo, não chuta.
CREATE OR REPLACE FUNCTION privado.produto_de_fora(chave text, col text, fmt text) RETURNS integer
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT coalesce(
    (SELECT e.product_id FROM public.selados_escolhidos e WHERE e.produto = chave),
    (SELECT CASE WHEN count(*) = 1 THEN min(f.product_id) END FROM public.selados_de_fora f
     WHERE f.colecao = col
       AND f.nome ~* CASE fmt WHEN 'ETB' THEN 'Elite Trainer Box' WHEN 'CX' THEN 'Booster Box$' WHEN 'BO' THEN 'Booster Pack$' WHEN 'BT' THEN '3.Pack Blister' WHEN 'B1' THEN '(Single Pack|Checklane) Blister' ELSE '^$' END
       AND f.nome !~* '(\mCase\M|Display|Bundle|Set of|Sleeved|Half|Enhanced|Pokemon Center|Exclusive)')) $$;

-- Grava a referência do dia, em reais, para os itens de uma coleção.
CREATE OR REPLACE FUNCTION privado.grava_selados(col text) RETURNS void
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE usd record;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM privado.selados_em_estoque s JOIN public.selados_de_fora f ON f.product_id = privado.produto_de_fora(s.produto, s.colecao, s.formato) WHERE s.colecao = col AND f.preco_usd > 0) THEN RETURN; END IF;
  SELECT * INTO usd FROM privado.cotacoes() x WHERE x.moeda = 'USD';
  INSERT INTO public.precos_referencia AS r (item_id, fonte, valor_brl, moeda, valor_original, cotacao, cotacao_em, link)
  SELECT s.id, 'tcgcsv', round(f.preco_usd * usd.valor, 2), 'USD', f.preco_usd, usd.valor, usd.em, 'https://www.tcgplayer.com/product/' || f.product_id
  FROM privado.selados_em_estoque s JOIN public.selados_de_fora f ON f.product_id = privado.produto_de_fora(s.produto, s.colecao, s.formato)
  WHERE s.colecao = col AND f.preco_usd > 0
  ON CONFLICT (item_id, fonte, dia) DO UPDATE SET valor_brl = excluded.valor_brl, moeda = excluded.moeda, valor_original = excluded.valor_original,
    cotacao = excluded.cotacao, cotacao_em = excluded.cotacao_em, link = excluded.link, consultado_em = clock_timestamp();
END $$;

-- Coleções dos selados em estoque que ainda não foram vistas hoje.
CREATE OR REPLACE FUNCTION privado.selados_faltando() RETURNS TABLE (colecao text)
LANGUAGE sql STABLE SET search_path = '' AS $$
  SELECT g.colecao FROM privado.grupos_selados g
  WHERE g.precos_em IS DISTINCT FROM (now() AT TIME ZONE 'America/Sao_Paulo')::date AND g.colecao IN (SELECT s.colecao FROM privado.selados_em_estoque s) $$;

-- Busca os preços de uma coleção. Os nomes dos produtos são relidos só uma vez por semana.
CREATE OR REPLACE FUNCTION privado.atualizar_colecao(col text) RETURNS void
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE g record; hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  SELECT x.* INTO g FROM privado.grupos_selados x WHERE x.colecao = col FOR UPDATE;
  IF g.precos_em = hoje THEN RETURN; END IF;
  IF g.nomes_em IS NULL OR g.nomes_em <= hoje - 7 THEN
    INSERT INTO public.selados_de_fora AS f (product_id, colecao, nome)
    SELECT (p->>'productId')::integer, col, p->>'name' FROM jsonb_array_elements(privado.le_tcgcsv(g.grupo || '/products')) p
    WHERE p->>'name' NOT ILIKE 'Code Card%' AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(p->'extendedData') e WHERE e->>'name' = 'Number')
    ON CONFLICT (product_id) DO UPDATE SET colecao = excluded.colecao, nome = excluded.nome;
    UPDATE privado.grupos_selados x SET nomes_em = hoje WHERE x.colecao = col;
    PERFORM pg_catalog.pg_sleep(0.1);
  END IF;
  UPDATE public.selados_de_fora f SET preco_usd = v.preco, preco_em = hoje
  FROM (SELECT DISTINCT ON (1) (p->>'productId')::integer AS id, coalesce(nullif((p->>'marketPrice')::numeric, 0), (p->>'midPrice')::numeric) AS preco
        FROM jsonb_array_elements(privado.le_tcgcsv(g.grupo || '/prices')) p ORDER BY 1, (p->>'subTypeName' = 'Normal') DESC) v
  WHERE f.product_id = v.id AND f.colecao = col;
  PERFORM privado.grava_selados(col);
  UPDATE privado.grupos_selados x SET precos_em = hoje WHERE x.colecao = col;
END $$;

-- O aplicativo chama ao abrir, para um selado novo não esperar até o dia seguinte. Devolve quantas coleções ainda faltam no dia. Se nenhuma falta, não consulta o tcgcsv.com.
CREATE OR REPLACE FUNCTION public.app_consultar_selados() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE c text;
BEGIN
  IF NOT coalesce(privado.e_dono(), false) THEN RAISE EXCEPTION 'Sem permissão' USING ERRCODE = '42501'; END IF;
  /* Uma coleção por chamada, sorteada, para uma com problema não travar as outras. */
  SELECT f.colecao INTO c FROM privado.selados_faltando() f ORDER BY random() LIMIT 1;
  IF c IS NOT NULL THEN PERFORM privado.atualizar_colecao(c); END IF;
  /* Item cadastrado depois da consulta do dia: usa o preço que já está guardado. */
  FOR c IN SELECT DISTINCT s.colecao FROM privado.selados_em_estoque s JOIN privado.grupos_selados g ON g.colecao = s.colecao AND g.precos_em = (now() AT TIME ZONE 'America/Sao_Paulo')::date
           JOIN public.selados_de_fora f ON f.product_id = privado.produto_de_fora(s.produto, s.colecao, s.formato) AND f.preco_usd > 0
           WHERE NOT EXISTS (SELECT 1 FROM public.precos_referencia r WHERE r.item_id = s.id AND r.fonte = 'tcgcsv' AND r.dia = g.precos_em) LOOP
    PERFORM privado.grava_selados(c);
  END LOOP;
  RETURN (SELECT count(*) FROM privado.selados_faltando());
END $$;

-- Guarda o produto que você escolheu na ficha e já grava a referência dele.
CREATE OR REPLACE FUNCTION public.app_escolher_selado(item bigint, product_id integer) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE s record;
BEGIN
  IF NOT coalesce(privado.e_dono(), false) THEN RAISE EXCEPTION 'Sem permissão' USING ERRCODE = '42501'; END IF;
  SELECT * INTO s FROM privado.selados_em_estoque x WHERE x.id = app_escolher_selado.item;
  IF s.id IS NULL OR NOT EXISTS (SELECT 1 FROM public.selados_de_fora f WHERE f.product_id = app_escolher_selado.product_id AND f.colecao = s.colecao) THEN RAISE EXCEPTION 'Este produto não é da coleção do item.'; END IF;
  /* Trocou de produto: os preços guardados eram do produto errado, então saem do histórico. */
  IF app_escolher_selado.product_id IS DISTINCT FROM privado.produto_de_fora(s.produto, s.colecao, s.formato) THEN
    DELETE FROM public.precos_referencia r USING privado.selados_em_estoque x WHERE x.produto = s.produto AND r.item_id = x.id AND r.fonte = 'tcgcsv';
  END IF;
  INSERT INTO public.selados_escolhidos VALUES (s.produto, app_escolher_selado.product_id) ON CONFLICT (produto) DO UPDATE SET product_id = excluded.product_id;
  PERFORM privado.grava_selados(s.colecao);
END $$;

-- Todo dia, das 6h às 6h45 de Brasília. Quando tudo foi visto, as rodadas seguintes não fazem nada.
CREATE OR REPLACE PROCEDURE privado.atualizar_selados() LANGUAGE plpgsql AS $$
DECLARE c record;
BEGIN
  FOR c IN SELECT f.colecao FROM privado.selados_faltando() f ORDER BY 1 LOOP
    BEGIN PERFORM privado.atualizar_colecao(c.colecao);
    EXCEPTION WHEN OTHERS THEN RAISE WARNING 'Coleção %: %', c.colecao, SQLERRM;
    END;
    COMMIT;
    PERFORM pg_sleep(0.2);
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION privado.le_tcgcsv(text), privado.produto_de_fora(text, text, text), privado.grava_selados(text), privado.selados_faltando(), privado.atualizar_colecao(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON PROCEDURE privado.atualizar_selados() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.app_consultar_selados(), public.app_escolher_selado(bigint, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_consultar_selados(), public.app_escolher_selado(bigint, integer) TO authenticated;

SELECT cron.schedule('precos-selados', '*/15 9 * * *', 'CALL privado.atualizar_selados()');

COMMIT;
NOTIFY pgrst, 'reload schema';

-- Confira: a rotina deve aparecer ligada.
SELECT jobname AS "Rotina", schedule AS "Horário (UTC)", active AS "Ligada" FROM cron.job WHERE jobname = 'precos-selados';
