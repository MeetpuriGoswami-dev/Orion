import { createServerFn } from "@tanstack/react-start";
import { chatJSON } from "./ai-gateway.server";

function cosine(a: number[], b: number[]): number {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-9);
}

function parseEmbedding(raw: unknown): number[] | null {
  if (Array.isArray(raw)) return raw as number[];
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

type RelResp = { relation_type: string; rationale: string; confidence: number };

export const buildRelationships = createServerFn({ method: "POST" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: docs, error } = await supabaseAdmin
    .from("documents")
    .select("id, title, category, summary, skills, embedding")
    .eq("status", "ready");
  if (error) throw error;
  if (!docs || docs.length < 2) return { edges: 0 };

  await supabaseAdmin.from("relationships").delete().gt("confidence", -1);

  const parsed = docs.map((d) => ({ ...d, emb: parseEmbedding(d.embedding) }));
  const pairs: Array<{ a: typeof parsed[number]; b: typeof parsed[number]; sim: number }> = [];
  for (let i = 0; i < parsed.length; i++) {
    for (let j = i + 1; j < parsed.length; j++) {
      const ea = parsed[i].emb;
      const eb = parsed[j].emb;
      
      const skillsA = (parsed[i].skills as string[] | null ?? []).map(s => String(s).toLowerCase());
      const skillsB = (parsed[j].skills as string[] | null ?? []).map(s => String(s).toLowerCase());
      const skillOverlap = skillsA.filter(s => skillsB.includes(s)).length;
      
      const sim = ea && eb ? cosine(ea, eb) : 0;
      if (sim >= 0.75 || skillOverlap >= 2) pairs.push({ a: parsed[i], b: parsed[j], sim });
    }
  }

  // Cap for demo latency
  pairs.sort((x, y) => y.sim - x.sim);
  const top = pairs.slice(0, 15);

  type Edge = {
    source_doc_id: string;
    target_doc_id: string;
    relation_type: string;
    rationale: string;
    confidence: number;
    similarity: number;
  };
  const edges: Edge[] = [];
  for (const p of top) {
    try {
      const rel = await chatJSON<RelResp>({
        system: `You classify the relationship between two items in a student's digital identity. Return ONLY JSON: {"relation_type": one of ["enables","evidences","builds_on","related_to","applied_in"], "rationale": short sentence, "confidence": 0-1}. "enables" = A gave the student a skill used in B. "evidences" = A proves the skill claimed in B. "builds_on" = B extends A chronologically. "applied_in" = skill from A was applied in project/internship B. Otherwise "related_to". If unrelated, use confidence < 0.3.`,
        userText: `A: category=${p.a.category} title=${p.a.title}\nsummary=${p.a.summary}\nskills=${(p.a.skills as string[] | null ?? []).join(", ")}\n\nB: category=${p.b.category} title=${p.b.title}\nsummary=${p.b.summary}\nskills=${(p.b.skills as string[] | null ?? []).join(", ")}\n\nembedding_similarity=${p.sim.toFixed(3)}`,
      });
      if ((rel.confidence ?? 0) >= 0.35) {
        edges.push({
          source_doc_id: p.a.id as string,
          target_doc_id: p.b.id as string,
          relation_type: rel.relation_type,
          rationale: rel.rationale,
          confidence: rel.confidence,
          similarity: p.sim,
        });
      }
    } catch {
      // skip failures
    }
  }

  if (edges.length) {
    await supabaseAdmin.from("relationships").insert(edges);
  }
  return { edges: edges.length };
});