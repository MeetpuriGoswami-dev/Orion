import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { chatJSON, embed } from "./ai-gateway.server";

type IntentOut = {
  category: string | null;
  cleaned_query: string;
};

export const semanticSearch = createServerFn({ method: "POST" })
  .validator((data: { query: string }) => z.object({ query: z.string().min(1).max(500) }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Intent: extract category filter if user hints at one
    let intent: IntentOut = { category: null, cleaned_query: data.query };
    try {
      intent = await chatJSON<IntentOut>({
        system: `Extract search intent. Return JSON: {"category": one of ["Project","Skill","Certification","Internship","Achievement","Academic","Resume"] or null, "cleaned_query": rewrite query keeping only the topical content}. Example: "show my AI projects" -> {"category":"Project","cleaned_query":"AI machine learning"}`,
        userText: data.query,
      });
    } catch {
      // ignore
    }

    const vec = await embed(intent.cleaned_query || data.query);
    const { data: matches, error } = await supabaseAdmin.rpc("match_documents", {
      query_embedding: vec as unknown as string,
      match_count: 8,
      filter_category: intent.category ?? undefined,
    });
    if (error) throw error;

    const items = matches ?? [];
    let answer = "";
    if (items.length) {
      try {
        const out = await chatJSON<{ answer: string }>({
          system: `Answer the user's question using ONLY the provided documents as context. 2-3 sentences. Reference documents by title. Return JSON: {"answer":"..."}.`,
          userText: `Query: ${data.query}\n\nDocuments:\n${items
            .map(
              (m: { title: string; category: string; summary: string; similarity: number }, i: number) =>
                `${i + 1}. [${m.category}] ${m.title} (sim=${m.similarity.toFixed(2)}): ${m.summary}`,
            )
            .join("\n")}`,
        });
        answer = out.answer;
      } catch {
        answer = `Found ${items.length} matching document${items.length > 1 ? "s" : ""}.`;
      }
    } else {
      answer = "No matching documents found. Try uploading more or rephrasing the query.";
    }

    return { answer, matches: items, intent };
  });