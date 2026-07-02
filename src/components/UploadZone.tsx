import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { processDocument } from "@/lib/documents.functions";
import { Loader2, Upload, Link as LinkIcon } from "lucide-react";
import { toast } from "sonner";

export function UploadZone({ onDone }: { onDone: () => void }) {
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
            .insert({
              filename: file.name,
              mime_type: file.type || "application/octet-stream",
              storage_path: path,
              status: "pending",
            })
            .select("id")
            .single();
          if (insErr || !inserted) throw insErr;
          onDone();
          await process({ data: { documentId: inserted.id } });
          toast.success(`Processed ${file.name}`);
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
        .insert({
          filename: url,
          mime_type: "text/html",
          source_url: url,
          status: "pending",
        })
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
      <div
        {...getRootProps()}
        className={`grid-bg rounded-2xl border-2 border-dashed p-10 text-center transition cursor-pointer ${
          isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/60"
        }`}
      >
        <input {...getInputProps()} />
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Upload className="size-5" />
        </div>
        <p className="mt-4 font-display text-lg font-semibold">
          Drop certificates, projects, or resumes
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          PDF, DOCX, TXT, or images. The AI reads each file and turns it into part of your identity.
        </p>
      </div>

      <form onSubmit={submitUrl} className="flex gap-2">
        <div className="relative flex-1">
          <LinkIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="url"
            placeholder="Add a GitHub repo or portfolio URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="w-full rounded-lg border bg-card py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <button
          type="submit"
          disabled={!url}
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          Ingest
        </button>
      </form>

      {busy > 0 && (
        <div className="flex items-center gap-2 rounded-lg bg-accent/20 px-3 py-2 text-sm text-accent-foreground">
          <Loader2 className="size-4 animate-spin" />
          AI is reading {busy} document{busy > 1 ? "s" : ""}…
        </div>
      )}
    </div>
  );
}