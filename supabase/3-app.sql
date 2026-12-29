-- Prepara o Supabase para o aplicativo de estoque.
-- Onde rodar: painel do Supabase > SQL Editor. Cole tudo e clique em Run.
-- Pode rodar de novo sem perder dados. Antes, crie o seu usuário em Authentication > Users.

BEGIN;

-- O login atual pode usar o estoque?
CREATE OR REPLACE FUNCTION public.app_sou_dono() RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$ SELECT privado.e_dono() $$;

-- Letra do acabamento usada no código (sku) do item.
CREATE OR REPLACE FUNCTION public.app_sufixo(idioma text, acabamento text, estado text) RETURNS text
LANGUAGE sql IMMUTABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT '_' || coalesce(idioma, 'XX') || '_' ||
         CASE acabamento WHEN 'Normal' THEN 'N' WHEN 'Reverse' THEN 'R' WHEN 'Holo' THEN 'H' ELSE 'O' END ||
         '_' || coalesce(estado, 'NM') $$;

-- Registra uma carta, um selado ou um lote. Se o item já existe, soma a quantidade nele.
CREATE OR REPLACE FUNCTION public.app_registrar(dados jsonb) RETURNS bigint
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  d record; v_id bigint; v_carta text; v_sku text;
BEGIN
  SELECT * INTO d FROM jsonb_to_record(dados) AS x(
    sku text, tipo text, carta_id text, nome text, id_impresso text, numero text, colecao text, artista text, raridade text,
    acabamento text, estado text, idioma text, local text, quantidade integer, custo numeric, preco numeric,
    formato text, unidades_por_caixa integer, embalagem text, referencia_eur numeric);
  IF nullif(btrim(d.nome), '') IS NULL THEN RAISE EXCEPTION 'Informe o nome.'; END IF;
  IF coalesce(d.quantidade, 0) < 1 THEN RAISE EXCEPTION 'A quantidade precisa ser 1 ou mais.'; END IF;

  v_sku := d.sku;
  IF d.tipo = 'carta' THEN
    v_carta := coalesce(d.carta_id, 'man-' || gen_random_uuid());
    v_sku := coalesce(v_sku, v_carta || public.app_sufixo(d.idioma, d.acabamento, d.estado));
    INSERT INTO public.cartas AS c (id, nome, id_impresso, numero, colecao, artista, raridade)
    VALUES (v_carta, d.nome, d.id_impresso, d.numero, d.colecao, d.artista, d.raridade)
    ON CONFLICT (id) DO UPDATE SET id_impresso = coalesce(c.id_impresso, excluded.id_impresso), numero = coalesce(c.numero, excluded.numero),
      colecao = coalesce(c.colecao, excluded.colecao), artista = coalesce(c.artista, excluded.artista), raridade = coalesce(c.raridade, excluded.raridade);
  END IF;
  IF v_sku IS NULL THEN RAISE EXCEPTION 'Falta o código do item.'; END IF;

  INSERT INTO public.itens_estoque AS i (sku, tipo, carta_id, nome, colecao, acabamento, estado, idioma, local, custo, preco,
                                         formato, unidades_por_caixa, embalagem, referencia_eur)
  VALUES (v_sku, d.tipo, v_carta, d.nome, d.colecao, d.acabamento, d.estado, d.idioma, d.local, d.custo, d.preco,
          d.formato, d.unidades_por_caixa, d.embalagem, d.referencia_eur)
  ON CONFLICT (sku) DO UPDATE SET local = coalesce(excluded.local, i.local), custo = coalesce(excluded.custo, i.custo),
    preco = coalesce(excluded.preco, i.preco), referencia_eur = coalesce(excluded.referencia_eur, i.referencia_eur), atualizado_em = now()
  RETURNING id INTO v_id;

  INSERT INTO public.movimentacoes (item_id, tipo, quantidade, valor_unitario, observacao)
  VALUES (v_id, 'entrada', d.quantidade, d.custo, 'Registrado no aplicativo');
  RETURN v_id;
END $$;

-- Muda a quantidade. Em 'contagem', "quantidade" é o total contado; nos outros, é quanto entrou ou saiu.
CREATE OR REPLACE FUNCTION public.app_movimentar(item bigint, tipo text, quantidade integer, valor numeric DEFAULT NULL, observacao text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_atual integer; v_delta integer;
BEGIN
  SELECT i.quantidade INTO v_atual FROM public.itens_estoque i WHERE i.id = app_movimentar.item FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item não encontrado.'; END IF;
  IF app_movimentar.quantidade IS NULL OR app_movimentar.quantidade < 0 THEN RAISE EXCEPTION 'Quantidade inválida.'; END IF;
  v_delta := CASE app_movimentar.tipo
    WHEN 'entrada' THEN app_movimentar.quantidade WHEN 'devolucao' THEN app_movimentar.quantidade
    WHEN 'venda' THEN -app_movimentar.quantidade WHEN 'perda' THEN -app_movimentar.quantidade WHEN 'abertura' THEN -app_movimentar.quantidade
    WHEN 'contagem' THEN app_movimentar.quantidade - v_atual WHEN 'exclusao' THEN -v_atual END;
  IF v_delta IS NULL THEN RAISE EXCEPTION 'Tipo de movimentação desconhecido.'; END IF;
  IF v_delta = 0 THEN RETURN v_atual; END IF;
  IF v_atual + v_delta < 0 THEN RAISE EXCEPTION 'Você só tem % no estoque.', v_atual; END IF;
  INSERT INTO public.movimentacoes (item_id, tipo, quantidade, valor_unitario, observacao)
  VALUES (app_movimentar.item, CASE app_movimentar.tipo WHEN 'contagem' THEN 'ajuste' ELSE app_movimentar.tipo END, v_delta, valor,
          coalesce(nullif(btrim(app_movimentar.observacao), ''), CASE app_movimentar.tipo WHEN 'contagem' THEN 'Contagem no aplicativo' ELSE 'Pelo aplicativo' END));
  RETURN v_atual + v_delta;
END $$;

-- Salva a ficha. Nome, ID, coleção e artista são da carta, então mudam em todos os itens dela.
CREATE OR REPLACE FUNCTION public.app_salvar_ficha(item bigint, dados jsonb) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_carta text; d record;
BEGIN
  SELECT * INTO d FROM jsonb_to_record(dados) AS x(nome text, id_impresso text, colecao text, artista text, local text, custo numeric, preco numeric, situacao text);
  IF nullif(btrim(d.nome), '') IS NULL THEN RAISE EXCEPTION 'Informe o nome.'; END IF;
  UPDATE public.itens_estoque i SET nome = btrim(d.nome), colecao = d.colecao, local = d.local, custo = d.custo, preco = d.preco,
    situacao = coalesce(d.situacao, i.situacao), atualizado_em = now()
  WHERE i.id = app_salvar_ficha.item RETURNING i.carta_id INTO v_carta;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item não encontrado.'; END IF;
  IF v_carta IS NOT NULL THEN
    UPDATE public.cartas c SET nome = btrim(d.nome), id_impresso = d.id_impresso, colecao = d.colecao, artista = d.artista, atualizado_em = now() WHERE c.id = v_carta;
    UPDATE public.itens_estoque i SET nome = btrim(d.nome), colecao = d.colecao WHERE i.carta_id = v_carta AND i.id <> app_salvar_ficha.item;
  END IF;
END $$;

-- Corrige idioma, acabamento ou estado: passa as unidades para o item certo e deixa os dois lados no histórico.
CREATE OR REPLACE FUNCTION public.app_corrigir(item bigint, idioma text, acabamento text, estado text, quantidade integer) RETURNS bigint
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE o public.itens_estoque; v_suf text; v_sku text; v_novo bigint;
BEGIN
  SELECT * INTO o FROM public.itens_estoque i WHERE i.id = app_corrigir.item FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item não encontrado.'; END IF;
  IF o.tipo <> 'carta' THEN RAISE EXCEPTION 'Só cartas têm idioma, acabamento e estado para corrigir.'; END IF;
  IF app_corrigir.quantidade IS NULL OR app_corrigir.quantidade NOT BETWEEN 1 AND o.quantidade THEN RAISE EXCEPTION 'Escolha de 1 a % unidades.', o.quantidade; END IF;
  v_suf := public.app_sufixo(o.idioma, o.acabamento, o.estado);
  v_sku := CASE WHEN right(o.sku, length(v_suf)) = v_suf THEN left(o.sku, length(o.sku) - length(v_suf)) ELSE o.sku END
           || public.app_sufixo(app_corrigir.idioma, app_corrigir.acabamento, app_corrigir.estado);
  IF v_sku = o.sku THEN RAISE EXCEPTION 'Nada mudou.'; END IF;
  INSERT INTO public.itens_estoque AS i (sku, tipo, carta_id, nome, colecao, acabamento, estado, idioma, local, custo, situacao)
  VALUES (v_sku, 'carta', o.carta_id, o.nome, o.colecao, app_corrigir.acabamento, app_corrigir.estado, app_corrigir.idioma, o.local, o.custo, o.situacao)
  ON CONFLICT (sku) DO UPDATE SET local = coalesce(i.local, excluded.local), custo = coalesce(i.custo, excluded.custo), atualizado_em = now()
  RETURNING id INTO v_novo;
  INSERT INTO public.movimentacoes (item_id, tipo, quantidade, observacao) VALUES
    (o.id, 'ajuste', -app_corrigir.quantidade, 'Corrigido para ' || concat_ws(', ', app_corrigir.idioma, app_corrigir.acabamento, app_corrigir.estado)),
    (v_novo, 'ajuste', app_corrigir.quantidade, 'Corrigido de ' || concat_ws(', ', o.idioma, o.acabamento, o.estado));
  RETURN v_novo;
END $$;

-- Só quem fez login chama as funções, e as regras das tabelas ainda exigem que seja o dono.
REVOKE ALL ON FUNCTION public.app_sou_dono(), public.app_sufixo(text, text, text), public.app_registrar(jsonb),
  public.app_movimentar(bigint, text, integer, numeric, text), public.app_salvar_ficha(bigint, jsonb),
  public.app_corrigir(bigint, text, text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_sou_dono(), public.app_sufixo(text, text, text), public.app_registrar(jsonb),
  public.app_movimentar(bigint, text, integer, numeric, text), public.app_salvar_ficha(bigint, jsonb),
  public.app_corrigir(bigint, text, text, text, integer) TO authenticated;

-- Libera o seu login. Com um único usuário criado, deixe as aspas vazias.
-- Com mais de um, escreva o seu e-mail entre as aspas.
DO $$
DECLARE v_email text := '';  v_id uuid; v_total integer;
BEGIN
  IF v_email <> '' THEN
    SELECT id INTO v_id FROM auth.users WHERE lower(email) = lower(btrim(v_email));
    IF v_id IS NULL THEN RAISE EXCEPTION 'Não há usuário com esse e-mail em Authentication > Users.'; END IF;
  ELSIF NOT EXISTS (SELECT 1 FROM privado.donos) THEN
    SELECT count(*) INTO v_total FROM auth.users;
    IF v_total = 0 THEN RAISE EXCEPTION 'Primeiro crie o seu usuário em Authentication > Users > Add user, e rode de novo.'; END IF;
    IF v_total > 1 THEN RAISE EXCEPTION 'Há % usuários. Escreva o seu e-mail na linha v_email e rode de novo.', v_total; END IF;
    SELECT id INTO v_id FROM auth.users;
  END IF;
  IF v_id IS NOT NULL THEN INSERT INTO privado.donos (usuario_id) VALUES (v_id) ON CONFLICT DO NOTHING; END IF;
END $$;

NOTIFY pgrst, 'reload schema';
COMMIT;

-- O resultado mostra quem pode usar o estoque. Confira se é só você.
SELECT u.email AS "Pode usar o estoque" FROM privado.donos d JOIN auth.users u ON u.id = d.usuario_id;
