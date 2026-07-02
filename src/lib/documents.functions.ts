import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { chatJSON, embed } from "./ai-gateway.server";

const EXTRACTION_SYSTEM = `You are an assistant that extracts structured information from a student's personal document (certificate, resume, project report, internship letter, portfolio page, or GitHub README).

Return ONLY a JSON object with this exact shape:
{
  "category": one of ["Project", "Skill", "Certification", "Internship", "Achievement", "Academic", "Resume", "Repository", "Other"],
  "title": short human title (e.g. "Deep Learning Specialization", "Summer Internship at Acme"),
  "issuing_org": organization or "" if unknown,
  "date": "YYYY-MM-DD" or "YYYY" or "" if unknown,
  "summary": 2-3 sentence description of what this document represents and what the student did/learned,
  "skills_mentioned": array of specific hardcore/technical/learned skills mentioned in the document (e.g. ["Python", "React", "Machine Learning", "Data Analysis", "AWS", "Figma"]). DO NOT include generic soft skills like "Leadership" or "Communication",
  "tags": array of short thematic tags,
  "confidence_score": number 0.0-1.0
}

Be concise. Never invent facts not present in the document.`;

type Extraction = {
  category: string;
  title: string;
  issuing_org: string;
  date: string;
  summary: string;
  skills_mentioned: string[];
  tags: string[];
  confidence_score: number;
};

function parseDate(input: string): { date: string | null; year: number | null } {
  if (!input) return { date: null, year: null };
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input);
  if (ymd) return { date: input, year: Number(ymd[1]) };
  const ym = /^(\d{4})-(\d{2})$/.exec(input);
  if (ym) return { date: `${input}-01`, year: Number(ym[1]) };
  const y = /^(\d{4})$/.exec(input);
  if (y) return { date: `${input}-01-01`, year: Number(input) };
  return { date: null, year: null };
}

export const processDocument = createServerFn({ method: "POST" })
  .validator((data: { documentId: string }) => z.object({ documentId: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: doc, error: docErr } = await supabaseAdmin
      .from("documents")
      .select("*")
      .eq("id", data.documentId)
      .single();
    if (docErr || !doc) throw new Error(docErr?.message ?? "Document not found");

    await supabaseAdmin.from("documents").update({ status: "processing" }).eq("id", doc.id);

    try {
      let extraction: Extraction;
      let rawText: string | null = null;

      if (doc.source_url) {
        let textToExtract = "";
        
        // Check if it's a github repo URL
        const ghMatch = doc.source_url.match(/^https?:\/\/github\.com\/([^\/]+)\/([^\/]+)\/?$/);
        if (ghMatch) {
           const owner = ghMatch[1];
           const repo = ghMatch[2];
           const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
             headers: { "User-Agent": "Orion/1.0", "Accept": "application/vnd.github.v3.raw" }
           });
           if (res.ok) {
             textToExtract = await res.text();
           } else {
             textToExtract = "Failed to fetch README for GitHub repository: " + doc.source_url;
           }
        } else {
          // Fetch normal URL text
          const res = await fetch(doc.source_url, { headers: { "User-Agent": "Orion/1.0" } });
          const html = await res.text();
          textToExtract = html
            .replace(/<script[\s\S]*?<\/script>/gi, " ")
            .replace(/<style[\s\S]*?<\/style>/gi, " ")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        }
        
        textToExtract = textToExtract.slice(0, 12000);
        rawText = textToExtract;
        extraction = await chatJSON<Extraction>({
          system: EXTRACTION_SYSTEM,
          userText: `URL: ${doc.source_url}\nFilename: ${doc.filename}\n\nContent:\n${textToExtract}`,
        });
      } else if (doc.storage_path) {
        // Download file, send to Gemini multimodal
        const { data: file, error: dlErr } = await supabaseAdmin.storage
          .from("documents")
          .download(doc.storage_path);
        if (dlErr || !file) throw new Error(dlErr?.message ?? "Download failed");
        const buf = new Uint8Array(await file.arrayBuffer());
        // base64 encode
        let binary = "";
        for (let i = 0; i < buf.byteLength; i++) binary += String.fromCharCode(buf[i]);
        const b64 = btoa(binary);
        const mime = doc.mime_type || "application/pdf";
        const isImage = mime.startsWith("image/");
        extraction = await chatJSON<Extraction>({
          system: EXTRACTION_SYSTEM,
          userText: `Filename: ${doc.filename}\n\nExtract structured info from the attached ${isImage ? "image" : "document"}.`,
          ...(isImage
            ? { imageBase64: b64, imageMime: mime }
            : { fileBase64: b64, fileMime: mime }),
        });
      } else {
        throw new Error("Document has no source_url or storage_path");
      }

      const { date, year } = parseDate(extraction.date ?? "");
      const summary = extraction.summary ?? "";
      const skills = Array.isArray(extraction.skills_mentioned) ? extraction.skills_mentioned : [];
      const embedInput = [extraction.title, summary, skills.join(", ")].filter(Boolean).join("\n");
      const embedding = await embed(embedInput || doc.filename);

      await supabaseAdmin
        .from("documents")
        .update({
          raw_text: rawText,
          category: extraction.category,
          title: extraction.title,
          issuing_org: extraction.issuing_org || null,
          doc_date: date,
          doc_year: year,
          summary,
          skills,
          tags: Array.isArray(extraction.tags) ? extraction.tags : [],
          confidence: extraction.confidence_score ?? null,
          embedding: embedding as unknown as string,
          status: "ready",
          error: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", doc.id);

      // Upsert skills + links
      for (const name of skills) {
        const trimmed = String(name).trim();
        if (!trimmed) continue;
        const { data: existing } = await supabaseAdmin
          .from("skills")
          .select("id")
          .eq("name", trimmed)
          .maybeSingle();
        let skillId = existing?.id as string | undefined;
        if (!skillId) {
          const { data: ins } = await supabaseAdmin
            .from("skills")
            .insert({ name: trimmed })
            .select("id")
            .single();
          skillId = ins?.id;
        }
        if (skillId) {
          await supabaseAdmin
            .from("document_skills")
            .upsert({ document_id: doc.id, skill_id: skillId });
        }
      }

      return { ok: true as const, documentId: doc.id };
    } catch (e) {
      const message = e instanceof Error ? e.message : "Unknown error";
      await supabaseAdmin
        .from("documents")
        .update({ status: "error", error: message })
        .eq("id", doc.id);
      throw e;
    }
  });

export const getSignedFileUrl = createServerFn({ method: "POST" })
  .validator((data: { documentId: string }) => z.object({ documentId: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: doc } = await supabaseAdmin
      .from("documents")
      .select("storage_path, source_url")
      .eq("id", data.documentId)
      .single();
    if (doc?.source_url) return { url: doc.source_url };
    if (!doc?.storage_path) throw new Error("No file");
    const { data: signed, error } = await supabaseAdmin.storage
      .from("documents")
      .createSignedUrl(doc.storage_path, 60 * 10);
    if (error || !signed) throw new Error(error?.message ?? "Sign failed");
    return { url: signed.signedUrl };
  });

export const deleteDocument = createServerFn({ method: "POST" })
  .validator((data: { documentId: string }) => z.object({ documentId: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: doc } = await supabaseAdmin
      .from("documents")
      .select("storage_path")
      .eq("id", data.documentId)
      .single();
    if (doc?.storage_path) {
      await supabaseAdmin.storage.from("documents").remove([doc.storage_path]);
    }
    await supabaseAdmin.from("documents").delete().eq("id", data.documentId);
    return { ok: true as const };
  });

export const updateCategory = createServerFn({ method: "POST" })
  .validator((data: { documentId: string; category: string }) =>
    z.object({ documentId: z.string().uuid(), category: z.string().min(1) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin
      .from("documents")
      .update({ category: data.category })
      .eq("id", data.documentId);
    return { ok: true as const };
  });