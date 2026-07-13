# Orion

**Your AI-powered digital identity.**

Orion turns the scattered evidence of what you've built and learned — resumes, certificates, project reports, internship letters, GitHub repos — into a single, living profile. Drop your documents in, and Orion reads them, figures out what they are, and stitches them into a searchable, visual picture of your skills and growth over time.


## How Orion maps to the evaluation criteria

**Quality of AI organization, categorization, and information retrieval (40%)**
Every uploaded document — PDF, DOCX, or URL (including GitHub repo READMEs, fetched directly via the GitHub API) — is passed to Gemini with a strict extraction prompt that returns structured JSON: category, title, issuing organization, date, a 2–3 sentence summary, and the specific technical skills mentioned. Documents are stored with this structured metadata in Postgres, so retrieval later is fast, filterable, and grounded in what the document actually says (see `documents.functions.ts`).

**Use of AI/ML techniques — embeddings, NLP, semantic search, knowledge mapping (25%)**
- **Embeddings:** every document is embedded with `gemini-embedding-2` (1536-dim) and stored in a `pgvector` column.
- **Semantic search / RAG:** search queries are first run through an NLP intent-extraction step (to detect an implied category filter and clean the query), then embedded and matched against stored document vectors via a Postgres `match_documents` similarity function, and finally the top matches are fed back into Gemini as context to produce a grounded, cited answer — a full retrieve-then-generate (RAG) pipeline (see `search.functions.ts`).
- **Knowledge mapping:** a separate job computes pairwise cosine similarity between document embeddings plus shared-skill overlap, then asks Gemini to label the relationship type and rationale between related documents, producing the data behind the relationship graph (see `graph.functions.ts`).

**Innovation, usefulness, and user experience (20%)**
Beyond search, Orion generates an AI-written, year-by-year narrative of the user's growth (Timeline view), a visual force-directed graph of how skills/projects/certifications connect (Graph view), and an aggregated Identity view summarizing top skills and history — turning a pile of static files into something closer to a personal knowledge base than a document locker.

**Clarity of explanation, architecture, and thought process (15%)**
See the [Architecture](#architecture) and [Thought Process](#thought-process) sections below, and the standalone diagram/thought-process document listed under Deliverables.

## What it does

- **Understands your documents.** Upload a PDF, DOCX, or a link (including a GitHub repo URL — Orion will pull the README), and it's automatically classified into categories like Project, Certification, Internship, Achievement, Academic, Resume, or Repository, with a short summary and the specific technical skills it mentions.
- **Answers questions about your own history.** Ask "What Python projects have I done?" or "List my AI/ML certifications" and Orion runs a semantic search over your documents and gives you a direct, cited answer.
- **Maps how your work connects.** A force-directed graph links documents that share skills or themes, so you can see the relationships between a certification, the project it fed into, and the internship that followed.
- **Builds your timeline.** Documents are grouped by year with a one-line, AI-generated summary of what that year represented in your growth.
- **Summarizes your identity.** A dashboard view aggregates your most common skills, project history, and credentials into one profile page.

## Stack

- **Frontend:** React 19, TanStack Start / TanStack Router (file-based routing), Tailwind CSS v4, shadcn/ui + Radix primitives
- **Data & auth:** Supabase (Postgres, pgvector for embeddings, storage, auth)
- **AI:** Google Gemini — `gemini-2.5-flash` for extraction, classification, and Q&A; `gemini-embedding-2` for semantic search embeddings
- **Visualization:** `react-force-graph-2d` (relationship graph), Recharts
- **File parsing:** `mammoth` (DOCX), `pdf-parse` (PDF)
- **Uploads:** `react-dropzone`

## How it's put together

- **Server functions**, not a REST API — each domain has its own `createServerFn` handlers under `src/lib/`:
  - `documents.functions.ts` — upload processing, extraction, categorization
  - `search.functions.ts` — intent parsing + vector search + grounded answers
  - `graph.functions.ts` — computes relationships between documents (embedding similarity + shared skills)
  - `timeline.functions.ts` — generates per-year growth insights
- **`ai-gateway.server.ts`** is the single point of contact with Gemini — every embedding and chat completion call goes through it.
- **Supabase** stores documents, extracted metadata, skills, computed relationships, and timeline insights (see `supabase/migrations/`).
- **`src/server.ts`** wraps the TanStack Start server entry to catch SSR errors that would otherwise be silently swallowed and renders a proper error page instead.

## Architecture

```
                     ┌────────────────────────┐
  Upload (file/URL)  │   UploadZone /          │
 ──────────────────► │   NewDocumentPanel      │
                     └───────────┬─────────────┘
                                 ▼
                     ┌────────────────────────┐
                     │ Supabase Storage        │  (raw file)
                     └───────────┬─────────────┘
                                 ▼
                     ┌────────────────────────┐
                     │ documents.functions.ts  │  parse (pdf-parse / mammoth)
                     │  processDocument()      │  or fetch (URL / GitHub README)
                     └───────────┬─────────────┘
                                 ▼
                     ┌────────────────────────┐
                     │ ai-gateway.server.ts    │──► Gemini 2.5 Flash: classify,
                     │  chatJSON() / embed()   │    summarize, extract skills
                     └───────────┬─────────────┘──► gemini-embedding-2: vector
                                 ▼
                     ┌────────────────────────┐
                     │ Supabase Postgres        │  documents, skills,
                     │  (+ pgvector)            │  document_skills tables
                     └───────────┬─────────────┘
                     ┌───────────┼─────────────┐
                     ▼           ▼             ▼
         ┌──────────────┐ ┌─────────────┐ ┌──────────────────┐
         │ search        │ │ graph        │ │ timeline          │
         │ .functions.ts │ │ .functions.ts│ │ .functions.ts     │
         │ intent →      │ │ cosine sim + │ │ group by year →   │
         │ embed → RAG   │ │ shared skills│ │ Gemini insight    │
         │ answer        │ │ → Gemini     │ │ per year          │
         └──────┬────────┘ │ relation     │ └─────────┬─────────┘
                │          │ labels       │           │
                ▼          └──────┬───────┘           ▼
        SearchPanel.tsx           ▼              Timeline.tsx
                          GraphView.tsx
```

**Flow in words:** a document enters through upload or a URL → gets parsed to raw text → Gemini extracts structured metadata and Postgres stores it → Gemini embeddings turn it into a vector → that vector powers three consumer features (semantic search/RAG, the relationship graph, and the year-by-year timeline), each rendered by its own React view backed by a dedicated TanStack server function.

## Thought process

- **Why structured extraction instead of raw storage:** classifying and summarizing at ingestion time (rather than at query time) means search, graphing, and the timeline can all reuse the same clean metadata instead of re-parsing documents on every request.
- **Why RAG instead of keyword search:** portfolio documents use inconsistent language (a certificate might say "deep learning," a project might say "neural networks"), so embedding-based similarity finds relevant documents that keyword matching would miss, and grounding the final answer in the retrieved documents keeps responses accurate instead of hallucinated.
- **Why a graph, not just a list:** skills and experience are relational — a certification often *leads to* a project, which *leads to* an internship. Surfacing that as a graph (similarity + shared skills + an LLM-labeled relationship type) tells a richer story than a flat document list.
- **Why Gemini for both generation and embeddings:** keeping both on one provider (via `ai-gateway.server.ts`) simplifies the API surface and keeps the whole AI pipeline swappable behind a single module if the model needs to change later.
- **Trade-offs:** classification and relationship-building depend on LLM output quality, so extraction prompts are deliberately strict (fixed JSON shape, explicit "don't invent facts" instruction) and failures fall back to safe defaults rather than breaking the UI.

## Getting started


### Prerequisites
- Node.js 18+
- A [Supabase](https://supabase.com) project
- A [Gemini API key](https://aistudio.google.com/) from Google AI Studio

### Setup

```bash
git clone https://github.com/<your-org>/Orion.git
cd Orion
npm install
```

Copy the environment template and fill it in:

```bash
cp .env.example .env
```

```env
SUPABASE_PROJECT_ID="your_supabase_project_id"
SUPABASE_URL="your_supabase_url"
SUPABASE_PUBLISHABLE_KEY="your_supabase_publishable_key"
SUPABASE_SERVICE_ROLE_KEY="your_supabase_service_role_key"

VITE_SUPABASE_PROJECT_ID="your_supabase_project_id"
VITE_SUPABASE_URL="your_supabase_url"
VITE_SUPABASE_PUBLISHABLE_KEY="your_supabase_publishable_key"

GEMINI_API_KEY="your_gemini_api_key_starting_with_AIzaSy"
```

Run the database migrations in `supabase/migrations/` against your Supabase project (via the Supabase CLI or SQL editor), then start the dev server:

```bash
npm run dev
```

### Useful scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run build:dev` | Build in development mode |
| `npm run preview` | Preview a production build locally |
| `npm run lint` | Lint the codebase |
| `npm run format` | Format with Prettier |
| `node clear-db.mjs` | Wipe all documents, skills, relationships, and timeline data from Supabase |

## Project structure

```
src/
├── components/          # UI: upload zone, document grid, graph, timeline, search, identity view
│   └── ui/               # shadcn/ui primitives
├── lib/                 # Server functions + AI gateway
├── integrations/supabase/  # Supabase client (browser + server) and generated types
├── routes/               # File-based routes (TanStack Router)
└── server.ts             # SSR entry with error handling
supabase/
└── migrations/           # Database schema (documents, skills, relationships, timeline_insights)
```

## Routing

This project uses TanStack Start's file-based routing — every `.tsx` file under `src/routes/` defines a route (see `src/routes/README.md` for the full conventions). `routeTree.gen.ts` is auto-generated; don't edit it directly.
