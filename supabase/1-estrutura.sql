-- Estrutura do estoque. Pode ser executada de novo sem apagar dados.

-- 1. Catálogo: uma linha por carta existente, tenha ou não estoque.
CREATE TABLE IF NOT EXISTS cartas (
  id             text PRIMARY KEY,            -- ex.: swsh9-019
  nome           text NOT NULL,
  id_impresso    text,                        -- ex.: BRS 019/172
  numero         text,
  colecao        text,
  artista        text,
  raridade       text,
  atualizado_em  timestamptz NOT NULL DEFAULT now()
);

-- 2. Itens em estoque: carta + idioma + acabamento + estado. Também aceita selados e lotes.
CREATE TABLE IF NOT EXISTS itens_estoque (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  sku            text NOT NULL UNIQUE,        -- código do item na tela; impede duplicar
  tipo           text NOT NULL CHECK (tipo IN ('carta','selado','lote')),
  carta_id       text REFERENCES cartas(id),
  nome           text NOT NULL,
  colecao        text,
  acabamento     text,
  estado         text,
  idioma         text,
  local          text,
  quantidade     integer NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
  custo          numeric(12,2) CHECK (custo >= 0),
  preco          numeric(12,2) CHECK (preco >= 0),
  situacao       text NOT NULL DEFAULT 'rascunho',
  formato        text,
  unidades_por_caixa integer,
  embalagem      text,
  referencia_eur numeric(12,2),
  criado_em      timestamptz NOT NULL DEFAULT now(),
  atualizado_em  timestamptz NOT NULL DEFAULT now(),
  CHECK (tipo <> 'carta' OR carta_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS itens_carta_idx ON itens_estoque (carta_id);

-- 3. Movimentações: a quantidade só muda por aqui.
CREATE TABLE IF NOT EXISTS movimentacoes (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  item_id        bigint NOT NULL REFERENCES itens_estoque(id),
  tipo           text NOT NULL CHECK (tipo IN ('entrada','venda','ajuste','devolucao','abertura','perda','exclusao')),
  quantidade     integer NOT NULL CHECK (quantidade <> 0),  -- positiva entra, negativa sai
  valor_unitario numeric(12,2),
  observacao     text,
  ocorrido_em    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS movimentacoes_item_idx ON movimentacoes (item_id, ocorrido_em);

-- Controle das planilhas já importadas.
CREATE TABLE IF NOT EXISTS importacoes (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  arquivo        text NOT NULL,
  arquivo_em     timestamptz NOT NULL,
  importado_em   timestamptz NOT NULL DEFAULT now(),
  itens          integer NOT NULL,
  unidades       integer NOT NULL
);

CREATE OR REPLACE FUNCTION aplicar_movimentacao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE itens_estoque SET quantidade = quantidade + NEW.quantidade, atualizado_em = now() WHERE id = NEW.item_id;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER movimentacao_aplica AFTER INSERT ON movimentacoes
  FOR EACH ROW EXECUTE FUNCTION aplicar_movimentacao();

CREATE OR REPLACE FUNCTION proteger_quantidade() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF pg_trigger_depth() = 1 AND NEW.quantidade <> (CASE WHEN TG_OP = 'INSERT' THEN 0 ELSE OLD.quantidade END) THEN
    RAISE EXCEPTION 'Mude a quantidade registrando uma movimentação.';
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER item_protege_quantidade BEFORE INSERT OR UPDATE ON itens_estoque
  FOR EACH ROW EXECUTE FUNCTION proteger_quantidade();

CREATE OR REPLACE FUNCTION proteger_historico() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'O histórico não é alterado. Registre uma movimentação de ajuste.';
END $$;
CREATE OR REPLACE TRIGGER movimentacao_protege BEFORE UPDATE OR DELETE ON movimentacoes
  FOR EACH ROW EXECUTE FUNCTION proteger_historico();

CREATE OR REPLACE VIEW estoque_atual AS
SELECT i.nome AS pokemon, i.quantidade, c.id_impresso AS id_da_carta, i.colecao, c.artista,
       i.acabamento, i.estado, i.idioma, i.local, i.custo, i.preco, i.tipo, i.situacao, i.sku
FROM itens_estoque i LEFT JOIN cartas c ON c.id = i.carta_id;
