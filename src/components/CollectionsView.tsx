import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { processDocument, deleteDocument, getSignedFileUrl, updateCategory } from "@/lib/documents.functions";
import { Loader2, Upload, FileText, Trash2, ExternalLink, CheckCircle2, AlertTriangle, MoreVertical, LayoutGrid as LayoutGridIcon, List, Zap, Tag, Code2, Database, Globe, Cpu } from "lucide-react";
import { toast } from "sonner";
import type { DocRow } from "@/components/DocumentGrid";

const CATS = ["Project", "Skill", "Certification", "Internship", "Achievement", "Academic", "Resume", "Repository", "Other"];

const catColor: Record<string, { bg: string, text: string }> = {
  Project: { bg: "bg-blue-50", text: "text-blue-600" },
  Certification: { bg: "bg-emerald-50", text: "text-emerald-600" },
  Internship: { bg: "bg-amber-50", text: "text-amber-600" },
  Achievement: { bg: "bg-rose-50", text: "text-rose-600" },
  Skill: { bg: "bg-violet-50", text: "text-violet-600" },
  Academic: { bg: "bg-teal-50", text: "text-teal-600" },
  Resume: { bg: "bg-slate-50", text: "text-slate-600" },
  Repository: { bg: "bg-stone-50", text: "text-stone-600" },
  Other: { bg: "bg-gray-50", text: "text-gray-500" },
};

export function CollectionsView({ docs, onRefresh, activeCategory }: { docs: DocRow[]; onRefresh: () => void; activeCategory: string }) {
  const [busy, setBusy] = useState(0);
  const process = useServerFn(processDocument);
  const del = useServerFn(deleteDocument);
  const sign = useServerFn(getSignedFileUrl);
  const setCat = useServerFn(updateCategory);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "name">("newest");

  // Filtering and Sorting
  let filteredDocs = activeCategory === "All Documents"
    ? [...docs]
    : docs.filter(d => (d.category || "Other") === (activeCategory === "Certificates" ? "Certification" : activeCategory.replace(/s$/, "")));

  if (filterStatus !== "all") {
    filteredDocs = filteredDocs.filter(d => d.status === filterStatus);
  }

  filteredDocs.sort((a, b) => {
    if (sortOrder === "name") {
      const nameA = a.title || a.filename || "";
      const nameB = b.title || b.filename || "";
      return nameA.localeCompare(nameB);
    }
    const tA = a.created_at ? new Date(a.created_at).getTime() : 0;
    const tB = b.created_at ? new Date(b.created_at).getTime() : 0;
    return sortOrder === "newest" ? tB - tA : tA - tB;
  });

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
          
          let initialCat = "Other";
          if (activeCategory !== "All Documents") {
             initialCat = activeCategory === "Certificates" ? "Certification" : activeCategory.replace(/s$/, "");
          }

          const { data: inserted, error: insErr } = await supabase
            .from("documents")
            .insert({ filename: file.name, mime_type: file.type || "application/octet-stream", storage_path: path, status: "pending", category: initialCat })
            .select("id")
            .single();
          if (insErr || !inserted) throw insErr;
          onRefresh();
          await process({ data: { documentId: inserted.id } });
          toast.success(`✓ Processed ${file.name}`);
        } catch (e) {
          toast.error(`${file.name}: ${e instanceof Error ? e.message : "failed"}`);
        } finally {
          setBusy((n) => n - 1);
          onRefresh();
        }
      }
    },
    [process, onRefresh, activeCategory],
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

  // Compute counts for summary
  const getCount = (catName: string) => {
    if (catName === "All Documents") return docs.length;
    const mapped = catName === "Certificates" ? "Certification" : catName.replace(/s$/, "");
    return docs.filter(d => (d.category || "Other") === mapped).length;
  };

  // ── Build skill map from all ready docs ──────────────────────────
  // skillMap: { skillName -> { count, sources: DocRow[] } }
  const skillMap = new Map<string, { count: number; sources: typeof docs }>();
  for (const doc of docs) {
    if (!doc.skills) continue;
    for (const sk of doc.skills) {
      const key = sk.trim();
      if (!key) continue;
      if (!skillMap.has(key)) skillMap.set(key, { count: 0, sources: [] });
      const entry = skillMap.get(key)!;
      entry.count++;
      entry.sources.push(doc);
    }
  }
  // Sort by frequency desc
  const allSkills = [...skillMap.entries()].sort((a, b) => b[1].count - a[1].count);

  // Group skills by source category
  const skillsByCategory: Record<string, string[]> = {};
  for (const doc of docs) {
    if (!doc.skills) continue;
    const cat = doc.category || "Other";
    if (!skillsByCategory[cat]) skillsByCategory[cat] = [];
    for (const sk of doc.skills) {
      const key = sk.trim();
      if (key && !skillsByCategory[cat].includes(key)) {
        skillsByCategory[cat].push(key);
      }
    }
  }

  const skillCatColor: Record<string, { bg: string; text: string; border: string }> = {
    Repository: { bg: "bg-stone-50", text: "text-stone-700", border: "border-stone-200" },
    Project:    { bg: "bg-blue-50",  text: "text-blue-700",  border: "border-blue-200"  },
    Certification: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
    Internship: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
    Academic:   { bg: "bg-teal-50",  text: "text-teal-700",  border: "border-teal-200"  },
    Achievement:{ bg: "bg-rose-50",  text: "text-rose-700",  border: "border-rose-200"  },
    Resume:     { bg: "bg-slate-50", text: "text-slate-700", border: "border-slate-200" },
    Other:      { bg: "bg-gray-50",  text: "text-gray-600",  border: "border-gray-200"  },
  };

  // ── Render Skills view ───────────────────────────────────────────
  if (activeCategory === "Skills") {
    return (
      <div className="flex h-full flex-col">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[#0f172a]">Skills</h1>
          <p className="mt-1 text-sm text-[#64748b]">
            Automatically extracted from your uploaded documents, certificates, and repositories.
          </p>
        </div>

        {allSkills.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#e2e8f0] bg-[#f8fafc] py-20">
            <div className="flex size-14 items-center justify-center rounded-full bg-[#eff6ff] mb-4">
              <Zap className="size-7 text-[#6366f1]" />
            </div>
            <p className="text-base font-semibold text-[#0f172a]">No skills detected yet</p>
            <p className="mt-1 text-sm text-[#64748b]">
              Upload GitHub repos, certificates, or project reports to auto-extract your skills.
            </p>
          </div>
        ) : (
          <>
            {/* Top stats */}
            <div className="mb-6 flex gap-4">
              <div className="flex items-center gap-3 rounded-xl border border-[#e2e8f0] bg-white p-4 min-w-[160px]">
                <div className="flex size-10 items-center justify-center rounded-lg bg-[#eff6ff]">
                  <Zap className="size-5 text-[#6366f1]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#64748b]">Total Skills</p>
                  <p className="text-xl font-bold text-[#0f172a]">{allSkills.length}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-[#e2e8f0] bg-white p-4 min-w-[160px]">
                <div className="flex size-10 items-center justify-center rounded-lg bg-blue-50">
                  <FileText className="size-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#64748b]">From Documents</p>
                  <p className="text-xl font-bold text-[#0f172a]">{docs.filter(d => d.skills && d.skills.length > 0).length}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl border border-[#e2e8f0] bg-white p-4 min-w-[160px]">
                <div className="flex size-10 items-center justify-center rounded-lg bg-stone-50">
                  <Code2 className="size-5 text-stone-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#64748b]">Categories</p>
                  <p className="text-xl font-bold text-[#0f172a]">{Object.keys(skillsByCategory).length}</p>
                </div>
              </div>
            </div>

            {/* All skills cloud */}
            <div className="mb-8 rounded-2xl border border-[#e2e8f0] bg-white p-6">
              <h2 className="mb-1 text-sm font-bold text-[#0f172a]">All Skills</h2>
              <p className="mb-4 text-xs text-[#94a3b8]">Sorted by frequency across your documents</p>
              <div className="flex flex-wrap gap-2">
                {allSkills.map(([name, { count }]) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e0e7ff] bg-[#eff6ff] px-3 py-1 text-xs font-semibold text-[#4338ca]"
                    title={`Mentioned in ${count} document${count > 1 ? 's' : ''}`}
                  >
                    {name}
                    {count > 1 && (
                      <span className="flex size-4 items-center justify-center rounded-full bg-[#6366f1] text-[9px] font-bold text-white">
                        {count}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Skills grouped by source category */}
            <div className="space-y-5">
              {Object.entries(skillsByCategory).map(([cat, skills]) => {
                const theme = skillCatColor[cat] || skillCatColor.Other;
                const srcDocs = docs.filter(d => d.category === cat && d.skills && d.skills.length > 0);
                return (
                  <div key={cat} className="rounded-2xl border border-[#e2e8f0] bg-white p-5">
                    <div className="mb-3 flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border ${theme.bg} ${theme.text} ${theme.border}`}>
                        {cat}
                      </span>
                      <span className="text-xs text-[#94a3b8]">
                        {srcDocs.length} source document{srcDocs.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {skills.map(sk => (
                        <span
                          key={sk}
                          className={`inline-flex rounded-lg border px-2.5 py-1 text-xs font-medium ${theme.bg} ${theme.text} ${theme.border}`}
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                    {/* Source doc titles */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {srcDocs.map(d => (
                        <span key={d.id} className="inline-flex items-center gap-1 rounded bg-[#f8fafc] px-2 py-0.5 text-[10px] text-[#64748b] border border-[#e2e8f0]">
                          <FileText className="size-2.5" />
                          {d.title || d.filename}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0f172a]">{activeCategory}</h1>
          <p className="mt-1 text-sm text-[#64748b]">Your centralized hub for all your documents and proof of achievements.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex items-center">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="appearance-none flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-white pl-8 pr-8 py-1.5 text-sm font-medium text-[#475569] hover:bg-[#f8fafc] outline-none cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="ready">Ready</option>
              <option value="processing">Processing</option>
              <option value="error">Error</option>
            </select>
            <svg className="absolute left-2.5 size-3.5 text-[#94a3b8] pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg>
          </div>
          
          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest" | "name")}
            className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 text-sm font-medium text-[#475569] hover:bg-[#f8fafc] outline-none cursor-pointer"
          >
            <option value="newest">Sort by: Recently added</option>
            <option value="oldest">Sort by: Oldest first</option>
            <option value="name">Sort by: Name (A-Z)</option>
          </select>
          <div className="flex items-center rounded-lg border border-[#e2e8f0] bg-white p-1">
            <button onClick={() => setViewMode("grid")} className={`rounded p-1 ${viewMode === "grid" ? "bg-[#f1f5f9] text-[#0f172a]" : "text-[#94a3b8] hover:text-[#475569]"}`}>
              <LayoutGridIcon className="size-4" />
            </button>
            <button onClick={() => setViewMode("list")} className={`rounded p-1 ${viewMode === "list" ? "bg-[#f1f5f9] text-[#0f172a]" : "text-[#94a3b8] hover:text-[#475569]"}`}>
              <List className="size-4" />
            </button>
          </div>
          <button {...getRootProps()} className="flex items-center gap-2 rounded-lg bg-[#6366f1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4f46e5] transition">
            <Upload className="size-4" /> Upload Document
            <input {...getInputProps()} />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="mb-8 flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
        {[
          { label: "All Documents", icon: <LayoutGridIcon className="size-4" />, color: "bg-[#eff6ff] text-[#6366f1]" },
          { label: "Certificates", icon: <FileText className="size-4" />, color: "bg-emerald-50 text-emerald-600" },
          { label: "Projects", icon: <FileText className="size-4" />, color: "bg-blue-50 text-blue-600" },
          { label: "Internships", icon: <FileText className="size-4" />, color: "bg-amber-50 text-amber-600" },
          { label: "Others", icon: <FileText className="size-4" />, color: "bg-gray-50 text-gray-500" },
        ].map((stat) => (
          <div key={stat.label} className="flex min-w-[160px] items-center gap-3 rounded-xl border border-[#e2e8f0] bg-white p-4">
             <div className={`flex size-10 items-center justify-center rounded-lg ${stat.color}`}>
                {stat.icon}
             </div>
             <div>
               <p className="text-xs font-semibold text-[#64748b]">{stat.label}</p>
               <p className="text-lg font-bold text-[#0f172a]">{getCount(stat.label)}</p>
             </div>
          </div>
        ))}
      </div>

      {/* Table Headers (simulated) */}
      <div className="mb-4 grid grid-cols-12 gap-4 px-4 text-xs font-semibold text-[#94a3b8]">
        <div className="col-span-5">Name</div>
        <div className="col-span-2">Category</div>
        <div className="col-span-2">Issued By</div>
        <div className="col-span-2">Date</div>
        <div className="col-span-1">Tags</div>
      </div>

      {/* Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredDocs.map((doc) => {
          const cat = doc.category || "Other";
          const theme = catColor[cat] || catColor.Other;
          return (
            <div key={doc.id} className="group relative flex h-[180px] flex-col justify-between rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-sm transition hover:shadow-md">
              {/* Top Row: Icon + Actions */}
              <div className="flex items-start justify-between">
                <div className={`flex size-10 items-center justify-center rounded-xl ${theme.bg}`}>
                   <FileText className={`size-5 ${theme.text}`} />
                </div>
                <div className="relative">
                  <button className="text-[#94a3b8] hover:text-[#0f172a]">
                    <MoreVertical className="size-5" />
                  </button>
                  <div className="absolute right-0 top-6 z-10 hidden w-32 rounded-lg border border-[#e2e8f0] bg-white shadow-lg group-hover:block">
                     <button onClick={() => open(doc.id)} className="w-full px-4 py-2 text-left text-sm text-[#0f172a] hover:bg-[#f8fafc]">Open</button>
                     <button onClick={async () => { if(confirm("Delete document?")) { await del({ data: { documentId: doc.id }}); onRefresh(); } }} className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-[#f8fafc]">Delete</button>
                  </div>
                </div>
              </div>

              {/* Middle: Title & Metadata */}
              <div className="mt-4 flex-1">
                <h3 className="line-clamp-2 text-sm font-bold leading-tight text-[#0f172a]" title={doc.title || doc.filename}>{doc.title || doc.filename}</h3>
                <p className="mt-1 truncate text-xs text-[#64748b]">{doc.issuing_org || "Unknown Issuer"}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-[#94a3b8]">
                   <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                   {doc.doc_date ? new Date(doc.doc_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "N/A"}
                </p>
              </div>

              {/* Bottom: Tag */}
              <div className="mt-4">
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${theme.bg} ${theme.text}`}>
                  {cat}
                </span>
              </div>
            </div>
          );
        })}

        {/* Upload Card */}
        <div 
          {...getRootProps()}
          className={`flex h-[180px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed ${isDragActive ? "border-[#6366f1] bg-[#eff6ff]" : "border-[#e2e8f0] bg-[#f8fafc] hover:border-[#cbd5e1]"}`}
        >
          <input {...getInputProps()} />
          <div className="flex size-10 items-center justify-center rounded-full bg-[#eff6ff] mb-3">
             <Upload className="size-5 text-[#6366f1]" />
          </div>
          <p className="text-sm font-semibold text-[#0f172a]">Upload new document</p>
          <p className="mt-1 text-[10px] text-[#94a3b8]">PDF, DOCX, TXT, or images</p>
          <button className="mt-3 rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569]">
            Upload Document
          </button>
        </div>
      </div>
      
      {/* Pagination Footer */}
      <div className="mt-8 flex items-center justify-between border-t border-[#e2e8f0] pt-4 pb-8">
         <p className="text-xs text-[#64748b]">Showing 1 to {filteredDocs.length} of {filteredDocs.length} documents</p>
         <div className="flex items-center gap-1">
            <button className="flex size-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#94a3b8] hover:bg-[#f8fafc]">
               <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
            </button>
            <button className="flex size-8 items-center justify-center rounded-lg border border-[#6366f1] bg-[#eff6ff] text-[#6366f1] font-semibold text-sm">
               1
            </button>
            <button className="flex size-8 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#94a3b8] hover:bg-[#f8fafc]">
               <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </button>
         </div>
      </div>
    </div>
  );
}
