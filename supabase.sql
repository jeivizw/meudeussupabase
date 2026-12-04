-- Script SQL Completo • Aluno #17 (AsfaltoZero Buracos)
-- Tema: Zeladoria de Pavimentação e Tapa-Buracos

-- 1. Criação da tabela principal
CREATE TABLE IF NOT EXISTS public.buracos_vias (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  logradouro TEXT NOT NULL,
  profundidade_est TEXT NOT NULL,
  foto_url TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Permissões de acesso para os perfis do Supabase
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.buracos_vias TO anon, authenticated, service_role;

-- 3. Ativar Row Level Security (RLS) na tabela
ALTER TABLE public.buracos_vias ENABLE ROW LEVEL SECURITY;

-- 4. Políticas de CRUD da tabela buracos_vias
DROP POLICY IF EXISTS "Usuarios autenticados visualizam buracos_vias" ON public.buracos_vias;
CREATE POLICY "Usuarios autenticados visualizam buracos_vias"
  ON public.buracos_vias FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Usuario insere proprio registro em buracos_vias" ON public.buracos_vias;
CREATE POLICY "Usuario insere proprio registro em buracos_vias"
  ON public.buracos_vias FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuario atualiza proprio registro em buracos_vias" ON public.buracos_vias;
CREATE POLICY "Usuario atualiza proprio registro em buracos_vias"
  ON public.buracos_vias FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Usuario deleta proprio registro em buracos_vias" ON public.buracos_vias;
CREATE POLICY "Usuario deleta proprio registro em buracos_vias"
  ON public.buracos_vias FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 5. Criação do Bucket público de imagens no Storage
INSERT INTO storage.buckets (id, name, public)
VALUES ('pavimentacao-fotos', 'pavimentacao-fotos', true)
ON CONFLICT (id) DO NOTHING;

-- 6. Políticas de RLS para o Storage (pavimentacao-fotos)
DROP POLICY IF EXISTS "Leitura publica das fotos de pavimentacao" ON storage.objects;
CREATE POLICY "Leitura publica das fotos de pavimentacao"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'pavimentacao-fotos');

DROP POLICY IF EXISTS "Usuarios autenticados fazem upload em pavimentacao-fotos" ON storage.objects;
CREATE POLICY "Usuarios autenticados fazem upload em pavimentacao-fotos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'pavimentacao-fotos');

DROP POLICY IF EXISTS "Usuarios autenticados removem proprias fotos" ON storage.objects;
CREATE POLICY "Usuarios autenticados removem proprias fotos"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'pavimentacao-fotos' AND auth.uid() = owner);
