-- Fotos suas para as cartas sem imagem no catálogo. Rode uma vez no SQL Editor, depois do 3-app.sql.
-- Rodar de novo não apaga nada. Só quem estiver em privado.donos consegue ver ou mudar as fotos.
BEGIN;
CREATE TABLE IF NOT EXISTS public.fotos_cartas (
  carta_id text PRIMARY KEY REFERENCES public.cartas (id) ON DELETE CASCADE,
  foto text NOT NULL CHECK (foto ~ '^data:image/(webp|jpeg);base64,[A-Za-z0-9+/=]+$' AND length(foto) <= 200000),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fotos_cartas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dono ON public.fotos_cartas;
CREATE POLICY dono ON public.fotos_cartas TO authenticated USING ((SELECT privado.e_dono())) WITH CHECK ((SELECT privado.e_dono()));
REVOKE ALL ON public.fotos_cartas FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fotos_cartas TO authenticated;
COMMIT;
NOTIFY pgrst, 'reload schema';

-- Confira: deve aparecer "Pronto".
SELECT 'Pronto' AS "Fotos", count(*) AS "Fotos guardadas" FROM public.fotos_cartas;
