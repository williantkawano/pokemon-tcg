-- Atualiza sozinho, todo dia, a referência estrangeira das cartas em estoque.
-- Onde rodar: painel do Supabase > SQL Editor. Cole tudo e clique em Run. Rode antes o 3-app.sql.
-- Pode rodar de novo sem perder dados. Não usa senha nem chave, e nunca muda o seu preço.
--
-- Como funciona: das 6h às 6h55 de Brasília, a cada 5 minutos, o Supabase consulta as cartas que ainda não viu no dia.
-- Cada rodada dura até 75 segundos. Quando todas foram consultadas, as rodadas seguintes não fazem nada.
-- Para desligar: SELECT cron.unschedule('precos-diarios');

BEGIN;

DO $$ BEGIN
  IF to_regclass('public.precos_referencia') IS NULL THEN RAISE EXCEPTION 'Rode primeiro o arquivo supabase/3-app.sql.'; END IF;
END $$;

CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions;  -- consulta sites
CREATE EXTENSION IF NOT EXISTS pg_cron;                      -- agenda

-- Cartas já consultadas no dia, com ou sem preço. Evita perguntar de novo.
CREATE TABLE IF NOT EXISTS privado.precos_consultados (carta_id text PRIMARY KEY, dia date NOT NULL);
ALTER TABLE privado.precos_consultados ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON privado.precos_consultados FROM PUBLIC, anon, authenticated;

-- Lê um endereço. Não achou (404) vira nulo; qualquer outro problema vira erro.
CREATE OR REPLACE FUNCTION privado.le_json(url text) RETURNS jsonb
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE r record;
BEGIN
  SELECT h.status, h.content INTO r FROM extensions.http_get(url) h;
  IF r.status = 404 THEN RETURN NULL; END IF;
  IF r.status <> 200 THEN RAISE EXCEPTION 'Resposta % de %', r.status, url; END IF;
  RETURN r.content::jsonb;
END $$;

-- Euro e dólar em reais: Banco Central; se não responder, Frankfurter.
CREATE OR REPLACE FUNCTION privado.cotacoes() RETURNS TABLE (moeda text, valor numeric, em date)
LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE e jsonb; d jsonb; f jsonb;
BEGIN
  BEGIN
    e := privado.le_json('https://api.bcb.gov.br/dados/serie/bcdata.sgs.21619/dados/ultimos/1?formato=json') -> -1;
    d := privado.le_json('https://api.bcb.gov.br/dados/serie/bcdata.sgs.1/dados/ultimos/1?formato=json') -> -1;
    IF (e->>'valor')::numeric > 0 AND (d->>'valor')::numeric > 0 THEN
      RETURN QUERY VALUES ('EUR', (e->>'valor')::numeric, to_date(e->>'data', 'DD/MM/YYYY')), ('USD', (d->>'valor')::numeric, to_date(d->>'data', 'DD/MM/YYYY'));
      RETURN;
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  f := privado.le_json('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=BRL,USD');
  IF coalesce((f->'rates'->>'BRL')::numeric, 0) <= 0 OR coalesce((f->'rates'->>'USD')::numeric, 0) <= 0 THEN RAISE EXCEPTION 'A cotação veio inválida.'; END IF;
  RETURN QUERY VALUES ('EUR', (f->'rates'->>'BRL')::numeric, (f->>'date')::date), ('USD', (f->'rates'->>'BRL')::numeric / (f->'rates'->>'USD')::numeric, (f->>'date')::date);
END $$;

-- Mesma regra do aplicativo (precoDeFora, no comum.js). Se mudar lá, mude aqui.
CREATE OR REPLACE FUNCTION privado.preco_de_fora(carta jsonb, acabamento text) RETURNS TABLE (moeda text, valor numeric)
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE
  cm jsonb := carta->'pricing'->'cardmarket'; tp jsonb := carta->'pricing'->'tcgplayer'; t jsonb; v numeric;
  normal boolean := coalesce((carta->'variants'->>'normal')::boolean, false); holo boolean := coalesce((carta->'variants'->>'holo')::boolean, false);
  brilho boolean := coalesce(normal AND acabamento IN ('Reverse','Holo') OR acabamento = 'Reverse' AND holo, false);
BEGIN
  v := CASE WHEN brilho THEN coalesce(nullif((cm->>'avg30-holo')::numeric, 0), (cm->>'trend-holo')::numeric)
            ELSE coalesce(nullif((cm->>'avg30')::numeric, 0), (cm->>'trend')::numeric) END;
  IF v > 0 THEN RETURN QUERY SELECT 'EUR', v; RETURN; END IF;
  t := CASE WHEN acabamento = 'Reverse' THEN tp->'reverse-holofoil' WHEN acabamento = 'Holo' THEN tp->'holofoil'
            ELSE coalesce(nullif(tp->'normal', 'null'), CASE WHEN NOT normal THEN tp->'holofoil' END) END;
  v := coalesce(nullif((t->>'marketPrice')::numeric, 0), (t->>'midPrice')::numeric);
  IF v > 0 THEN RETURN QUERY SELECT 'USD', v; END IF;
END $$;

-- Uma rodada. Grava a cada carta, então parar no meio não perde nada.
CREATE OR REPLACE PROCEDURE privado.atualizar_precos(segundos integer DEFAULT 75) LANGUAGE plpgsql AS $$
DECLARE
  inicio timestamptz := clock_timestamp(); hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  c record; j jsonb; k text; l text; endereco text; falhas integer := 0; eur record; usd record;
BEGIN
  FOR c IN SELECT i.carta_id FROM public.itens_estoque i LEFT JOIN privado.precos_consultados p ON p.carta_id = i.carta_id AND p.dia = hoje
           WHERE i.tipo = 'carta' AND i.quantidade > 0 AND i.carta_id NOT LIKE 'man-%' AND p.carta_id IS NULL GROUP BY i.carta_id ORDER BY i.carta_id LOOP
    EXIT WHEN clock_timestamp() - inicio > make_interval(secs => segundos) OR falhas >= 5;
    IF eur IS NULL THEN
      SELECT * INTO eur FROM privado.cotacoes() x WHERE x.moeda = 'EUR';
      SELECT * INTO usd FROM privado.cotacoes() x WHERE x.moeda = 'USD';
    END IF;
    BEGIN
      k := extensions.urlencode(c.carta_id);
      /* As cartas japonesas só existem no catálogo em ja. */
      FOREACH l IN ARRAY ARRAY['pt', 'en', 'ja'] LOOP
        endereco := 'https://api.tcgdex.net/v2/' || l || '/cards/' || k;
        j := privado.le_json(endereco);
        EXIT WHEN j IS NOT NULL;
      END LOOP;
      INSERT INTO public.precos_referencia AS r (item_id, fonte, valor_brl, moeda, valor_original, cotacao, cotacao_em, link)
      SELECT i.id, 'tcgdex', round(p.valor * q.valor, 2), p.moeda, p.valor, q.valor, q.em, endereco
      FROM public.itens_estoque i CROSS JOIN LATERAL privado.preco_de_fora(j, i.acabamento) p
      JOIN (VALUES ('EUR', eur.valor, eur.em), ('USD', usd.valor, usd.em)) q(moeda, valor, em) ON q.moeda = p.moeda
      WHERE i.carta_id = c.carta_id AND i.tipo = 'carta' AND i.quantidade > 0
      ON CONFLICT (item_id, fonte, dia) DO UPDATE SET valor_brl = excluded.valor_brl, moeda = excluded.moeda, valor_original = excluded.valor_original,
        cotacao = excluded.cotacao, cotacao_em = excluded.cotacao_em, link = excluded.link, consultado_em = clock_timestamp();
      INSERT INTO privado.precos_consultados VALUES (c.carta_id, hoje) ON CONFLICT (carta_id) DO UPDATE SET dia = excluded.dia;
      falhas := 0;
    EXCEPTION WHEN OTHERS THEN falhas := falhas + 1; RAISE WARNING 'Carta %: %', c.carta_id, SQLERRM;
    END;
    COMMIT;
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION privado.le_json(text), privado.cotacoes(), privado.preco_de_fora(jsonb, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON PROCEDURE privado.atualizar_precos(integer) FROM PUBLIC, anon, authenticated;

-- O relógio do agendador é UTC: 9h lá são 6h em Brasília.
SELECT cron.schedule('precos-diarios', '*/5 9 * * *', 'CALL privado.atualizar_precos()');

COMMIT;

-- O resultado mostra a rotina ligada.
SELECT jobname AS "Rotina", schedule AS "Horário (UTC)", active AS "Ligada" FROM cron.job WHERE jobname = 'precos-diarios';
