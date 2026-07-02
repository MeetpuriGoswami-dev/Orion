import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { processDocument } from "@/lib/documents.functions";
import { deleteDocument, getSignedFileUrl, updateCategory } from "@/lib/documents.functions";
import { Loader2, Upload, Link as LinkIcon, FileText, Trash2, ExternalLink, CheckCircle2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import type { DocRow } from "@/components/DocumentGrid";

const CATS = ["Project", "Skill", "Certification", "Internship", "Achievement", "Academic", "Resume", "Repository", "Other"];

const catColor: Record<string, string> = {
  Project: "bg-blue-100 text-blue-700",
  Certification: "bg-teal-100 text-teal-700",
  Internship: "bg-amber-100 text-amber-700",
  Achievement: "bg-rose-100 text-rose-700",
  Skill: "bg-violet-100 text-violet-700",
  Academic: "bg-emerald-100 text-emerald-700",
  Resume: "bg-slate-100 text-slate-700",
  Repository: "bg-stone-100 text-stone-700",
  Other: "bg-gray-100 text-gray-600",
};

export function NewDocumentPanel({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(0);
  const [url, setUrl] = useState("");
  const process = useServerFn(processDocument);

  const handleFiles = useCallback(
    async (files: File[]) => {
      for (const file of files) {
        setBusy((n) => n + 1);
        const path = `${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
        try {
          const { error: upErr } = await supabase.storage
            .from("documents")
            .upload(path, file, { contentType: file.type });
          if (upErr) throw upErr;
          const { data: inserted, error: insErr } = await supabase
            .from("documents")
            .insert({ filename: file.name, mime_type: file.type || "application/octet-stream", storage_path: path, status: "pending" })
            .select("id")
            .single();
          if (insErr || !inserted) throw insErr;
          onDone();
          await process({ data: { documentId: inserted.id } });
          toast.success(`✓ Processed ${file.name}`);
        } catch (e) {
          toast.error(`${file.name}: ${e instanceof Error ? e.message : "failed"}`);
        } finally {
          setBusy((n) => n - 1);
          onDone();
        }
      }
    },
    [process, onDone],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleFiles,
    accept: {
      "application/pdf": [".pdf"],
      "image/*": [".png", ".jpg", ".jpeg", ".webp"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "text/plain": [".txt", ".md"],
    },
  });

  const submitUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    setBusy((n) => n + 1);
    try {
      const { data: inserted, error } = await supabase
        .from("documents")
        .insert({ filename: url, mime_type: "text/html", source_url: url, status: "pending" })
        .select("id")
        .single();
      if (error || !inserted) throw error;
      setUrl("");
      onDone();
      await process({ data: { documentId: inserted.id } });
      toast.success("URL processed");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "failed");
    } finally {
      setBusy((n) => n - 1);
      onDone();
    }
  };

  return (
    <div className="space-y-4">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition ${
          isDragActive ? "border-[#2563eb] bg-[#eff6ff]" : "border-[#e2e8f0] hover:border-[#93c5fd] hover:bg-[#f8fafc]"
        }`}
      >
        <input {...getInputProps()} />
        {/* Dot grid */}
        <div className="pointer-events-none absolute inset-0 rounded-2xl" style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, #e2e8f0 1px, transparent 0)",
          backgroundSize: "20px 20px"
        }} />
        <div className="relative">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#eff6ff] border border-[#bfdbfe]">
            <Upload className="size-6 text-[#2563eb]" />
          </div>
          <p className="mt-4 text-base font-semibold text-[#0f172a]">Drop certificates, projects, or resumes</p>
          <p className="mt-1 text-sm text-[#64748b]">PDF, DOCX, TXT, or images. The AI reads each file and turns it into part of your identity.</p>
        </div>
      </div>

      {/* URL input */}
      <form onSubmit={submitUrl} className="flex gap-2">
        <div className="relative flex-1">
          <LinkIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#94a3b8]" />
          <input
            type="url"
            placeholder="Add a GitHub repo or portfolio URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-xl border border-[#e2e8f0] bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#2563eb] placeholder:text-[#94a3b8]"
          />
        </div>
        <button
          type="submit"
          disabled={!url}
          className="rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-50 transition"
        >
          Ingest
        </button>
      </form>

      {busy > 0 && (
        <div className="flex items-center gap-2 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] px-4 py-3 text-sm text-[#1d4ed8]">
          <Loader2 className="size-4 animate-spin" />
          AI is reading {busy} document{busy > 1 ? "s" : ""}…
        </div>
      )}
    </div>
  );
}

export function DocumentList({ docs, onChange }: { docs: DocRow[]; onChange: () => void }) {
  const del = useServerFn(deleteDocument);
  const sign = useServerFn(getSignedFileUrl);
  const setCat = useServerFn(updateCategory);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const open = async (id: string) => {
    setOpeningId(id);
    try {
      const { url } = await sign({ data: { documentId: id } });
      window.open(url, "_blank");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setOpeningId(null);
    }
  };

  if (docs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#e2e8f0] bg-white p-8 text-center">
        <FileText className="mx-auto mb-3 size-10 text-[#cbd5e1]" />
        <p className="text-sm text-[#64748b]">Nothing here yet — upload something above.</p>
      </div>
    );
  }

  const byCategory = docs.reduce((acc, d) => {
    const cat = d.category || "Other";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(d);
    return acc;
  }, {} as Record<string, DocRow[]>);

  return (
    <div className="mt-6 space-y-8">
      {Object.entries(byCategory).map(([cat, catDocs]) => (
        <div key={cat}>
          <div className="mb-4 flex items-center gap-2 border-b border-[#e2e8f0] pb-2">
            <h3 className="font-display text-lg font-bold text-[#0f172a]">{cat}s</h3>
            <span className="rounded-full bg-[#f1f5f9] px-2 py-0.5 text-xs font-semibold text-[#64748b]">{catDocs.length}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {catDocs.map((d) => (
              <div key={d.id} className="group rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm transition hover:shadow-md hover:border-[#bfdbfe]">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="size-4 shrink-0 text-[#94a3b8]" />
                    <p className="truncate text-sm font-semibold text-[#0f172a]">{d.title || d.filename}</p>
                  </div>
                  <div>
                    {d.status === "processing" || d.status === "pending" ? (
                      <span className="flex items-center gap-1 text-xs text-[#64748b]"><Loader2 className="size-3 animate-spin" /> Reading…</span>
                    ) : d.status === "error" ? (
                      <span className="flex items-center gap-1 text-xs text-red-500" title={d.error ?? ""}><AlertTriangle className="size-3" /> Error</span>
                    ) : (
                      <CheckCircle2 className="size-4 text-[#2563eb]" />
                    )}
                  </div>
                </div>

                {d.status === "ready" && (
                  <>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <select
                        value={d.category ?? "Other"}
                        onChange={async (e) => { await setCat({ data: { documentId: d.id, category: e.target.value } }); onChange(); }}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${catColor[d.category ?? "Other"] ?? catColor.Other}`}
                      >
                        {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      {d.doc_date && <span className="text-xs text-[#94a3b8]">· {d.doc_date.slice(0, 4)}</span>}
                      {d.issuing_org && <span className="text-xs text-[#94a3b8]">· {d.issuing_org}</span>}
                    </div>
                    {d.summary && <p className="mt-2 line-clamp-3 text-xs text-[#64748b]">{d.summary}</p>}
                    {d.skills && d.skills.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {d.skills.slice(0, 5).map((s) => (
                          <span key={s} className="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[11px] text-[#475569]">{s}</span>
                        ))}
                      </div>
                    )}
                  </>
                )}

                <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#f1f5f9] pt-2 opacity-0 transition group-hover:opacity-100">
                  <button
                    onClick={() => open(d.id)}
                    disabled={openingId === d.id}
                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#2563eb] hover:bg-[#eff6ff] transition"
                  >
                    <ExternalLink className="size-3" /> Open original
                  </button>
                  <button
                    onClick={async () => { if (confirm("Delete this document?")) { await del({ data: { documentId: d.id } }); onChange(); } }}
                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-500 hover:bg-red-50 transition"
                  >
                    <Trash2 className="size-3" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
