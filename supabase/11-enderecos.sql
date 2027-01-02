-- Endereço de entrega dos clientes. Um por conta, e cada pessoa só alcança o próprio.
-- Onde rodar: painel do Supabase > SQL Editor. Cole tudo e clique em Run. Rode antes o 3-app.sql.
-- Pode rodar de novo sem perder dados. Não muda nada no estoque.
--
-- A tabela fica no esquema "privado", que o site não lê. O cliente usa só as três funções daqui, e elas sempre olham quem está na conta.
-- CPF e telefone não são guardados: peça no fechamento do pedido, se a transportadora exigir.

BEGIN;

DO $$ BEGIN
  IF to_regprocedure('privado.e_dono()') IS NULL THEN RAISE EXCEPTION 'Rode primeiro o arquivo supabase/3-app.sql.'; END IF;
END $$;

-- usuario_id não aponta para auth.users pelo mesmo motivo dos fichários: essa ligação impediria de restaurar o backup.
CREATE TABLE IF NOT EXISTS privado.enderecos (
  usuario_id  uuid PRIMARY KEY,
  nome        text NOT NULL CHECK (length(nome) BETWEEN 3 AND 80),
  cep         text NOT NULL CHECK (cep ~ '^[0-9]{8}$'),
  rua         text NOT NULL CHECK (length(rua) BETWEEN 2 AND 120),
  numero      text NOT NULL CHECK (length(numero) BETWEEN 1 AND 15),
  complemento text CHECK (length(complemento) <= 60),
  bairro      text NOT NULL CHECK (length(bairro) BETWEEN 2 AND 80),
  cidade      text NOT NULL CHECK (length(cidade) BETWEEN 2 AND 80),
  uf          text NOT NULL CHECK (uf IN ('AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO')),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE privado.enderecos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON privado.enderecos FROM PUBLIC, anon, authenticated;

-- O endereço de quem está na conta. Sem endereço, devolve vazio.
CREATE OR REPLACE FUNCTION public.meu_endereco() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT to_jsonb(e) - 'usuario_id' - 'atualizado_em' FROM privado.enderecos e WHERE e.usuario_id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.salvar_meu_endereco(dados jsonb) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE d record;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  SELECT btrim(nome) AS nome, regexp_replace(coalesce(cep, ''), '[^0-9]', '', 'g') AS cep, btrim(rua) AS rua, btrim(numero) AS numero,
         nullif(btrim(complemento), '') AS complemento, btrim(bairro) AS bairro, btrim(cidade) AS cidade, upper(btrim(uf)) AS uf INTO d
  FROM jsonb_to_record(dados) AS x(nome text, cep text, rua text, numero text, complemento text, bairro text, cidade text, uf text);
  INSERT INTO privado.enderecos AS e (usuario_id, nome, cep, rua, numero, complemento, bairro, cidade, uf)
  VALUES (auth.uid(), d.nome, d.cep, d.rua, d.numero, d.complemento, d.bairro, d.cidade, d.uf)
  ON CONFLICT (usuario_id) DO UPDATE SET nome = excluded.nome, cep = excluded.cep, rua = excluded.rua, numero = excluded.numero,
    complemento = excluded.complemento, bairro = excluded.bairro, cidade = excluded.cidade, uf = excluded.uf, atualizado_em = now();
EXCEPTION WHEN check_violation OR not_null_violation THEN
  RAISE EXCEPTION 'Confira o endereço: algum campo está vazio ou incorreto.';
END $$;

CREATE OR REPLACE FUNCTION public.apagar_meu_endereco() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$ DELETE FROM privado.enderecos WHERE usuario_id = auth.uid() $$;

REVOKE ALL ON FUNCTION public.meu_endereco(), public.salvar_meu_endereco(jsonb), public.apagar_meu_endereco() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.meu_endereco(), public.salvar_meu_endereco(jsonb), public.apagar_meu_endereco() TO authenticated;

-- Conta apagada leva o endereço junto.
CREATE OR REPLACE FUNCTION privado.apaga_endereco() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM privado.enderecos WHERE usuario_id = OLD.id;
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION privado.apaga_endereco() FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE TRIGGER conta_apaga_endereco AFTER DELETE ON auth.users FOR EACH ROW EXECUTE FUNCTION privado.apaga_endereco();

-- Confere a segurança. Se um visitante ou outro cliente alcançar um endereço, tudo é desfeito.
DO $$
DECLARE ruins text[] := '{}'; r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
    IF has_table_privilege(r, 'privado.enderecos', 'SELECT,INSERT,UPDATE,DELETE') THEN ruins := ruins || ('tabela aberta para ' || r); END IF;
  END LOOP;
  IF has_function_privilege('anon', 'public.meu_endereco()', 'EXECUTE') OR has_function_privilege('anon', 'public.salvar_meu_endereco(jsonb)', 'EXECUTE')
    OR has_function_privilege('anon', 'public.apagar_meu_endereco()', 'EXECUTE') THEN ruins := ruins || 'funções abertas sem conta'::text; END IF;
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000000","role":"authenticated"}', true);
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000000', true);
  IF public.meu_endereco() IS NOT NULL THEN ruins := ruins || 'endereço de outra conta'::text; END IF;
  PERFORM set_config('request.jwt.claims', '', true); PERFORM set_config('request.jwt.claim.sub', '', true);
  IF cardinality(ruins) > 0 THEN RAISE EXCEPTION 'PARE: %. Nada foi mudado.', array_to_string(ruins, ', '); END IF;
END $$;

NOTIFY pgrst, 'reload schema';
COMMIT;

-- "Pronto" quer dizer que o teste de segurança passou.
SELECT 'Pronto' AS "Endereços", (SELECT count(*) FROM privado.enderecos) AS "Clientes com endereço";
