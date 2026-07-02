import { createServerFn } from "@tanstack/react-start";
import { chatJSON } from "./ai-gateway.server";

export const generateTimeline = createServerFn({ method: "POST" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: docs } = await supabaseAdmin
    .from("documents")
    .select("doc_year, category, title, summary, skills")
    .eq("status", "ready")
    .not("doc_year", "is", null)
    .order("doc_year");
  if (!docs || docs.length === 0) return { years: 0 };

  const byYear = new Map<number, typeof docs>();
  for (const d of docs) {
    if (!d.doc_year) continue;
    const arr = byYear.get(d.doc_year) ?? [];
    arr.push(d);
    byYear.set(d.doc_year, arr);
  }

  const results: Array<{ year: number; insight: string }> = [];
  for (const [year, items] of Array.from(byYear.entries()).sort((a, b) => a[0] - b[0])) {
    const bullet = items
      .map((i) => `- [${i.category}] ${i.title}: ${i.summary ?? ""}`)
      .join("\n");
    try {
      const out = await chatJSON<{ insight: string }>({
        system: `Write ONE crisp sentence (max 25 words) describing the student's growth this year based on the milestones. Return JSON: {"insight": "..."}. Start with the year. Example: "2024: Transitioned from foundational Python skills to leading a data science initiative."`,
        userText: `Year ${year} milestones:\n${bullet}`,
      });
      results.push({ year, insight: out.insight });
    } catch {
      results.push({ year, insight: `${year}: ${items.length} milestone${items.length > 1 ? "s" : ""}.` });
    }
  }

  await supabaseAdmin.from("timeline_insights").delete().gt("year", 0);
  if (results.length) {
    await supabaseAdmin
      .from("timeline_insights")
      .insert(results.map((r) => ({ year: r.year, insight: r.insight })));
  }
  return { years: results.length };
});