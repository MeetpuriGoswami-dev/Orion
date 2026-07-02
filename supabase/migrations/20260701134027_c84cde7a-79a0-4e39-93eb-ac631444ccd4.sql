
CREATE EXTENSION IF NOT EXISTS vector;

-- Documents: everything the student uploads
CREATE TABLE public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  mime_type TEXT,
  storage_path TEXT,
  source_url TEXT,
  raw_text TEXT,
  category TEXT,
  title TEXT,
  issuing_org TEXT,
  doc_date DATE,
  doc_year INT,
  summary TEXT,
  skills TEXT[] DEFAULT '{}',
  tags TEXT[] DEFAULT '{}',
  confidence NUMERIC,
  status TEXT NOT NULL DEFAULT 'pending',
  error TEXT,
  embedding vector(768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.documents TO anon, authenticated;
GRANT ALL ON public.documents TO service_role;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "demo open documents" ON public.documents FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX documents_embedding_idx ON public.documents USING hnsw (embedding vector_cosine_ops);
CREATE INDEX documents_category_idx ON public.documents (category);
CREATE INDEX documents_doc_date_idx ON public.documents (doc_date);

-- Skill entities extracted across docs (for graph nodes)
CREATE TABLE public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.skills TO anon, authenticated;
GRANT ALL ON public.skills TO service_role;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "demo open skills" ON public.skills FOR ALL USING (true) WITH CHECK (true);

-- Doc <-> Skill link
CREATE TABLE public.document_skills (
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  skill_id UUID NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  PRIMARY KEY (document_id, skill_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.document_skills TO anon, authenticated;
GRANT ALL ON public.document_skills TO service_role;
ALTER TABLE public.document_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "demo open doc_skills" ON public.document_skills FOR ALL USING (true) WITH CHECK (true);

-- Relationships between documents (edges in the knowledge graph)
CREATE TABLE public.relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_doc_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  target_doc_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  relation_type TEXT NOT NULL,
  rationale TEXT,
  confidence NUMERIC,
  similarity NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source_doc_id, target_doc_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.relationships TO anon, authenticated;
GRANT ALL ON public.relationships TO service_role;
ALTER TABLE public.relationships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "demo open relationships" ON public.relationships FOR ALL USING (true) WITH CHECK (true);

-- Timeline insights (one per year)
CREATE TABLE public.timeline_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  year INT NOT NULL UNIQUE,
  insight TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.timeline_insights TO anon, authenticated;
GRANT ALL ON public.timeline_insights TO service_role;
ALTER TABLE public.timeline_insights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "demo open insights" ON public.timeline_insights FOR ALL USING (true) WITH CHECK (true);

-- Vector search RPC
CREATE OR REPLACE FUNCTION public.match_documents(
  query_embedding vector(768),
  match_count int DEFAULT 8,
  filter_category text DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  title text,
  category text,
  summary text,
  filename text,
  storage_path text,
  doc_date date,
  similarity float
)
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT d.id, d.title, d.category, d.summary, d.filename, d.storage_path, d.doc_date,
         1 - (d.embedding <=> query_embedding) AS similarity
  FROM public.documents d
  WHERE d.embedding IS NOT NULL
    AND (filter_category IS NULL OR d.category = filter_category)
  ORDER BY d.embedding <=> query_embedding
  LIMIT match_count;
$$;
GRANT EXECUTE ON FUNCTION public.match_documents(vector, int, text) TO anon, authenticated, service_role;
