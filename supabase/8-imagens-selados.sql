-- Imagem escolhida ou foto sua de cada produto selado. Rode uma vez no SQL Editor, depois do 3-app.sql.
-- produto: coleção, formato e idioma, como 30th_ETB_EN. Vale para a loja e a coleção pessoal, com ou sem avaria.
-- Rodar de novo não apaga nada. Só quem estiver em privado.donos consegue ver ou mudar.
BEGIN;
CREATE TABLE IF NOT EXISTS public.fotos_selados (
  produto text PRIMARY KEY CHECK (produto ~ '^[A-Za-z0-9.+~-]+_[A-Z0-9]+_[A-Z]+$'),
  imagem text CHECK (imagem ~ '^https://images\.scrydex\.com/pokemon/[A-Za-z0-9._-]+$'),
  foto text CHECK (foto ~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/=]+$' AND length(foto) <= 200000),
  tem_foto boolean GENERATED ALWAYS AS (foto IS NOT NULL) STORED,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fotos_selados ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dono ON public.fotos_selados;
CREATE POLICY dono ON public.fotos_selados TO authenticated USING ((SELECT privado.e_dono())) WITH CHECK ((SELECT privado.e_dono()));
REVOKE ALL ON public.fotos_selados FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.fotos_selados TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';

-- Confira: deve aparecer "Pronto".
SELECT 'Pronto' AS "Imagens dos selados", count(imagem) AS "Escolhidas", count(foto) AS "Fotos suas" FROM public.fotos_selados;
