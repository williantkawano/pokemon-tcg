-- Imagens das cartas que o catálogo TCGdex não tem. Rode uma vez no SQL Editor, depois do 3-app.sql.
-- imagem: endereço em um catálogo público, com a mesma arte. foto: a sua foto, que vale mais que a imagem.
-- Rodar de novo não apaga nada. Só quem estiver em privado.donos consegue ver ou mudar.
BEGIN;
CREATE TABLE IF NOT EXISTS public.fotos_cartas (
  carta_id text PRIMARY KEY REFERENCES public.cartas (id) ON DELETE CASCADE,
  foto text CHECK (foto ~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/=]+$' AND length(foto) <= 200000),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fotos_cartas ALTER COLUMN foto DROP NOT NULL;
ALTER TABLE public.fotos_cartas ADD COLUMN IF NOT EXISTS imagem text CHECK (imagem ~ '^https://(assets\.tcgdex\.net|images\.scrydex\.com)/[A-Za-z0-9._/-]+$');
ALTER TABLE public.fotos_cartas ADD COLUMN IF NOT EXISTS tem_foto boolean GENERATED ALWAYS AS (foto IS NOT NULL) STORED;
ALTER TABLE public.fotos_cartas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dono ON public.fotos_cartas;
CREATE POLICY dono ON public.fotos_cartas TO authenticated USING ((SELECT privado.e_dono())) WITH CHECK ((SELECT privado.e_dono()));
REVOKE ALL ON public.fotos_cartas FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.fotos_cartas TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';

-- Confira: deve aparecer "Pronto".
SELECT 'Pronto' AS "Imagens", count(imagem) AS "De catálogo", count(foto) AS "Fotos suas" FROM public.fotos_cartas;
