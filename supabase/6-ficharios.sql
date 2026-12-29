-- Fichários personalizados da área pública. Cada pessoa cria a própria conta e só vê os próprios fichários.
-- Onde rodar: painel do Supabase > SQL Editor. Cole tudo e clique em Run. Rode antes o 3-app.sql.
-- Pode rodar de novo sem perder dados. Não muda nada no estoque.
--
-- O último passo confere a segurança: se alguma tabela da gestão puder ser lida por quem não é dono, tudo é desfeito e aparece um erro.

BEGIN;

DO $$ BEGIN
  IF to_regprocedure('privado.e_dono()') IS NULL THEN RAISE EXCEPTION 'Rode primeiro o arquivo supabase/3-app.sql.'; END IF;
END $$;

-- Um fichário: nome, formato da folha, cor e quantas folhas tem.
-- usuario_id não aponta para auth.users de propósito: o backup só leva public e privado, e essa ligação impediria de restaurar.
CREATE TABLE IF NOT EXISTS public.ficharios (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL,  -- preenchido sozinho com a conta de quem criou
  nome       text NOT NULL CHECK (length(btrim(nome)) BETWEEN 1 AND 60),
  colunas    smallint NOT NULL DEFAULT 3,
  linhas     smallint NOT NULL DEFAULT 3,
  cor        text NOT NULL DEFAULT 'coral' CHECK (cor IN ('coral','ciano','ouro','verde','roxo','grafite')),
  paginas    smallint NOT NULL DEFAULT 1 CHECK (paginas BETWEEN 1 AND 40),
  criado_em  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ficharios_formato CHECK ((colunas, linhas) IN ((3, 3), (4, 3), (4, 4)))
);
CREATE INDEX IF NOT EXISTS ficharios_usuario_idx ON public.ficharios (usuario_id);

-- Um bolso ocupado por linha. "bolso" conta desde o começo do fichário (0 é o primeiro da folha 1), então mudar o formato não perde carta.
CREATE TABLE IF NOT EXISTS public.fichario_cartas (
  fichario_id uuid NOT NULL REFERENCES public.ficharios (id) ON DELETE CASCADE,
  bolso       smallint NOT NULL CHECK (bolso BETWEEN 0 AND 639),
  carta_id    text NOT NULL CHECK (length(carta_id) BETWEEN 1 AND 60),
  nome        text NOT NULL CHECK (length(nome) BETWEEN 1 AND 120),
  id_impresso text CHECK (length(id_impresso) <= 40),
  colecao     text CHECK (length(colecao) <= 120),
  idioma      text NOT NULL DEFAULT 'PT' CHECK (idioma IN ('PT','EN')),
  situacao    text NOT NULL DEFAULT 'procuro' CHECK (situacao IN ('procuro','tenho')),
  PRIMARY KEY (fichario_id, bolso)
);

-- Marca quem criou e limita quantos por conta, para ninguém encher o banco.
CREATE OR REPLACE FUNCTION public.prepara_fichario() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  NEW.usuario_id := coalesce(auth.uid(), NEW.usuario_id);
  PERFORM pg_advisory_xact_lock(hashtextextended('ficharios:' || NEW.usuario_id, 0));
  IF (SELECT count(*) FROM public.ficharios f WHERE f.usuario_id = NEW.usuario_id) >= 20 THEN RAISE EXCEPTION 'Você chegou ao limite de 20 fichários.'; END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER fichario_prepara BEFORE INSERT ON public.ficharios FOR EACH ROW EXECUTE FUNCTION public.prepara_fichario();
REVOKE ALL ON FUNCTION public.prepara_fichario() FROM PUBLIC, anon, authenticated;

-- Para a tela inicial: cada fichário com os totais e as cartas da primeira folha.
CREATE OR REPLACE VIEW public.ficharios_resumo WITH (security_invoker = true) AS
SELECT f.id, f.nome, f.colunas, f.linhas, f.cor, f.paginas, f.criado_em,
  count(c.bolso) FILTER (WHERE c.situacao = 'tenho')::integer AS tenho, count(c.bolso) FILTER (WHERE c.situacao = 'procuro')::integer AS procuro,
  coalesce(jsonb_agg(to_jsonb(c) - 'fichario_id' ORDER BY c.bolso) FILTER (WHERE c.bolso < f.colunas * f.linhas), '[]') AS capa
FROM public.ficharios f LEFT JOIN public.fichario_cartas c ON c.fichario_id = f.id GROUP BY f.id;

-- Regra de acesso: cada um só alcança o que é seu.
ALTER TABLE public.ficharios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fichario_cartas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS proprio ON public.ficharios;
DROP POLICY IF EXISTS proprio ON public.fichario_cartas;
CREATE POLICY proprio ON public.ficharios TO authenticated USING (usuario_id = (SELECT auth.uid())) WITH CHECK (usuario_id = (SELECT auth.uid()));
CREATE POLICY proprio ON public.fichario_cartas TO authenticated
  USING (EXISTS (SELECT 1 FROM public.ficharios f WHERE f.id = fichario_id AND f.usuario_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.ficharios f WHERE f.id = fichario_id AND f.usuario_id = (SELECT auth.uid())));

REVOKE ALL ON public.ficharios, public.fichario_cartas, public.ficharios_resumo FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON public.ficharios TO authenticated;
GRANT INSERT (nome, colunas, linhas, cor), UPDATE (nome, colunas, linhas, cor, paginas) ON public.ficharios TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fichario_cartas TO authenticated;
GRANT SELECT ON public.ficharios_resumo TO authenticated;

-- Conta apagada leva os fichários junto, mesmo quando apagada pelo painel do Supabase.
CREATE OR REPLACE FUNCTION privado.apaga_ficharios() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  DELETE FROM public.ficharios WHERE usuario_id = OLD.id;
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION privado.apaga_ficharios() FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE TRIGGER conta_apaga_ficharios AFTER DELETE ON auth.users FOR EACH ROW EXECUTE FUNCTION privado.apaga_ficharios();

-- A pessoa apaga a própria conta, e os fichários vão junto. A conta de quem cuida da loja não sai por aqui.
CREATE OR REPLACE FUNCTION public.app_apagar_conta() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Entre na sua conta.'; END IF;
  IF privado.e_dono() THEN RAISE EXCEPTION 'Esta conta cuida da loja e não pode ser apagada por aqui.'; END IF;
  DELETE FROM auth.users WHERE id = auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.app_apagar_conta() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_apagar_conta() TO authenticated;

-- Confere a segurança como um visitante com conta (um código inventado) e como alguém sem conta.
DO $$
DECLARE t text; n bigint; ruins text[] := '{}';
BEGIN
  SELECT coalesce(array_agg(c.relname::text), '{}') INTO ruins FROM pg_class c
  WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r','p') AND NOT c.relrowsecurity
    AND (has_table_privilege('authenticated', c.oid, 'SELECT') OR has_table_privilege('anon', c.oid, 'SELECT'));
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000000","role":"authenticated"}', true);
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000000', true);
  FOREACH t IN ARRAY ARRAY['cartas','itens_estoque','movimentacoes','importacoes','estoque_atual','precos_referencia','precos_atuais','fotos_cartas'] LOOP
    CONTINUE WHEN to_regclass('public.' || t) IS NULL;
    IF has_table_privilege('anon', 'public.' || t, 'SELECT') THEN ruins := ruins || (t || ' (sem conta)'); END IF;
    CONTINUE WHEN NOT has_table_privilege('authenticated', 'public.' || t, 'SELECT');
    SET LOCAL ROLE authenticated;
    EXECUTE format('SELECT count(*) FROM (SELECT 1 FROM public.%I LIMIT 1) x', t) INTO n;
    RESET ROLE;
    IF n > 0 THEN ruins := ruins || t; END IF;
  END LOOP;
  PERFORM set_config('request.jwt.claims', '', true); PERFORM set_config('request.jwt.claim.sub', '', true);
  IF cardinality(ruins) > 0 THEN RAISE EXCEPTION 'PARE: um visitante conseguiria ver: %. Nada foi mudado. Não abra o cadastro.', array_to_string(ruins, ', '); END IF;
END $$;

NOTIFY pgrst, 'reload schema';
COMMIT;

-- Confira: "Pronto" quer dizer que o teste de segurança passou. Na lista de donos só pode estar quem cuida da loja.
SELECT 'Pronto' AS "Fichários", (SELECT string_agg(u.email, ', ') FROM privado.donos d JOIN auth.users u ON u.id = d.usuario_id) AS "Quem vê o estoque";
