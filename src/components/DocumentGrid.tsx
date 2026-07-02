import { useServerFn } from "@tanstack/react-start";
import { deleteDocument, getSignedFileUrl, updateCategory } from "@/lib/documents.functions";
import { FileText, Trash2, ExternalLink, Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export type DocRow = {
  id: string;
  filename: string;
  title: string | null;
  category: string | null;
  summary: string | null;
  issuing_org: string | null;
  doc_date: string | null;
  skills: string[] | null;
  status: string;
  confidence: number | null;
  error: string | null;
  source_url: string | null;
};

const CATS = ["Project", "Skill", "Certification", "Internship", "Achievement", "Academic", "Resume", "Repository", "Other"];

const catColor: Record<string, string> = {
  Project: "bg-blue-100 text-blue-800",
  Certification: "bg-teal-100 text-teal-800",
  Internship: "bg-orange-100 text-orange-800",
  Achievement: "bg-rose-100 text-rose-800",
  Skill: "bg-purple-100 text-purple-800",
  Academic: "bg-green-100 text-green-800",
  Resume: "bg-slate-100 text-slate-800",
  Repository: "bg-stone-100 text-stone-800",
  Other: "bg-gray-100 text-gray-800",
};

export function DocumentGrid({ docs, onChange }: { docs: DocRow[]; onChange: () => void }) {
  const del = useServerFn(deleteDocument);
  const sign = useServerFn(getSignedFileUrl);
  const setCat = useServerFn(updateCategory);
  const [openingId, setOpeningId] = useState<string | null>(null);

  if (docs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        Nothing here yet — upload something above.
      </div>
    );
  }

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

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {docs.map((d) => (
        <div key={d.id} className="group rounded-xl border bg-card p-4 shadow-sm transition hover:shadow-md">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <p className="truncate text-sm font-medium">{d.title || d.filename}</p>
            </div>
            <div className="flex items-center gap-1">
              {d.status === "processing" || d.status === "pending" ? (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Loader2 className="size-3 animate-spin" /> Reading…
                </span>
              ) : d.status === "error" ? (
                <span className="flex items-center gap-1 text-xs text-destructive" title={d.error ?? ""}>
                  <AlertTriangle className="size-3" /> Error
                </span>
              ) : (
                <CheckCircle2 className="size-3 text-primary" />
              )}
            </div>
          </div>

          {d.status === "ready" && (
            <>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select
                  value={d.category ?? "Other"}
                  onChange={async (e) => {
                    await setCat({ data: { documentId: d.id, category: e.target.value } });
                    onChange();
                  }}
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${catColor[d.category ?? "Other"] ?? catColor.Other}`}
                >
                  {CATS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {d.doc_date && (
                  <span className="text-xs text-muted-foreground">{d.doc_date.slice(0, 4)}</span>
                )}
                {d.issuing_org && (
                  <span className="text-xs text-muted-foreground">· {d.issuing_org}</span>
                )}
              </div>
              {d.summary && (
                <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{d.summary}</p>
              )}
              {d.skills && d.skills.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {d.skills.slice(0, 6).map((s) => (
                    <span key={s} className="rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}

          <div className="mt-3 flex items-center justify-end gap-2 border-t pt-2 opacity-0 transition group-hover:opacity-100">
            <button
              onClick={() => open(d.id)}
              disabled={openingId === d.id}
              className="flex items-center gap-1 rounded px-2 py-1 text-xs hover:bg-secondary"
            >
              <ExternalLink className="size-3" /> Open original
            </button>
            <button
              onClick={async () => {
                if (confirm("Delete this document?")) {
                  await del({ data: { documentId: d.id } });
                  onChange();
                }
              }}
              className="flex items-center gap-1 rounded px-2 py-1 text-xs text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="size-3" /> Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}