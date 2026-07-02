import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Toaster, toast } from "sonner";
import { Timeline } from "@/components/Timeline";
import { GraphView } from "@/components/GraphView";
import { SearchPanel } from "@/components/SearchPanel";
import { IdentityView } from "@/components/IdentityView";
import { generateTimeline } from "@/lib/timeline.functions";
import { buildRelationships } from "@/lib/graph.functions";
import { deleteDocument, getSignedFileUrl } from "@/lib/documents.functions";
import { useServerFn } from "@tanstack/react-start";
import type { DocRow } from "@/components/DocumentGrid";
import { CollectionsView } from "@/components/CollectionsView";
import { NewDocumentPanel } from "@/components/NewDocumentPanel";
import {
  Home,
  LayoutGrid,
  Clock,
  Share2,
  Search,
  FolderOpen,
  Plug,
  Settings,
  Bell,
  Upload,
  Network,
  FileText,
  Zap,
  Trophy,
  Briefcase,
  BookOpen,
  Star,
  ExternalLink,
  MoreHorizontal,
  ChevronRight,
  Cloud,
  Loader2,
  AlertTriangle,
  Trash2,
  Github,
  Award,
  LogOut
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Index,
});

type Tab = "home" | "identity" | "timeline" | "graph" | "search" | "collections";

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

const catIcon: Record<string, React.ComponentType<{ className?: string }>> = {
  Project: Briefcase,
  Certification: Trophy,
  Internship: Briefcase,
  Achievement: Star,
  Skill: Zap,
  Academic: BookOpen,
  Resume: FileText,
  Repository: Github,
  Other: FileText,
};

function Index() {
  const [tab, setTab] = useState<Tab>("home");
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [insights, setInsights] = useState<{ year: number; insight: string }[]>([]);
  const [edges, setEdges] = useState<
    { source_doc_id: string; target_doc_id: string; relation_type: string; rationale: string | null; confidence: number | null }[]
  >([]);
  const [skills, setSkills] = useState<{ id: string; name: string }[]>([]);
  const [docSkills, setDocSkills] = useState<{ document_id: string; skill_id: string }[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const navigate = useNavigate();

  const genTimeline = useServerFn(generateTimeline);
  const buildRels = useServerFn(buildRelationships);
  const sign = useServerFn(getSignedFileUrl);
  const prevReadyCountRef = useRef(0);
  const isInitialLoad = useRef(true);
  
  const [activeCategory, setActiveCategory] = useState("All Documents");

  // Auth guard — localStorage based
  useEffect(() => {
    if (localStorage.getItem("orion_auth") !== "true") {
      navigate({ to: "/auth" });
    }
  }, [navigate]);

  const handleSignOut = () => {
    localStorage.removeItem("orion_auth");
    navigate({ to: "/auth" });
  };

  const refresh = useCallback(async () => {
    const [d, i, e, s, ds] = await Promise.all([
      supabase.from("documents").select("*").order("created_at", { ascending: false }),
      supabase.from("timeline_insights").select("*").order("year"),
      supabase.from("relationships").select("*").order("confidence", { ascending: false }),
      supabase.from("skills").select("*"),
      supabase.from("document_skills").select("*"),
    ]);
    const newDocs = (d.data as DocRow[] | null) ?? [];
    setDocs(newDocs);
    setInsights((i.data as { year: number; insight: string }[] | null) ?? []);
    setEdges(
      (e.data as { source_doc_id: string; target_doc_id: string; relation_type: string; rationale: string | null; confidence: number | null }[] | null) ?? []
    );
    setSkills((s.data as { id: string; name: string }[] | null) ?? []);
    setDocSkills((ds.data as { document_id: string; skill_id: string }[] | null) ?? []);

    const newReadyCount = newDocs.filter((doc) => doc.status === "ready" && doc.doc_date).length;
    if (isInitialLoad.current) {
      isInitialLoad.current = false;
      prevReadyCountRef.current = newReadyCount;
    } else if (newReadyCount > prevReadyCountRef.current) {
      prevReadyCountRef.current = newReadyCount;
      // Auto-trigger timeline generation and relationship building
      Promise.all([
        genTimeline({}),
        buildRels({})
      ]).catch(console.error);
    }
    return newDocs;
  }, [genTimeline, buildRels]);

  const openDoc = async (id: string) => {
    try {
      const { url } = await sign({ data: { documentId: id } });
      window.open(url, "_blank");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  useEffect(() => {
    let iv: ReturnType<typeof setInterval> | null = null;
    const poll = async () => {
      const currentDocs = await refresh();
      const hasProcessing = currentDocs.some((d) => d.status === "processing" || d.status === "pending");
      if (hasProcessing) {
        iv = setInterval(async () => {
          const updated = await refresh();
          const stillProcessing = updated.some((d) => d.status === "processing" || d.status === "pending");
          if (!stillProcessing && iv) { clearInterval(iv); iv = null; }
        }, 2000);
      }
    };
    poll();
    return () => { if (iv) clearInterval(iv); };
  }, [refresh]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setTab("search");
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const readyDocs = docs.filter((d) => d.status === "ready");
  const recentDocs = docs.slice(0, 6);

  const navItems = [
    { id: "home" as Tab, label: "Home", icon: Home },
    { id: "identity" as Tab, label: "Identity", icon: LayoutGrid },
    { id: "timeline" as Tab, label: "Timeline", icon: Clock },
    { id: "graph" as Tab, label: "Graph", icon: Share2 },
    { id: "search" as Tab, label: "Search", icon: Search },
  ];

  const collectionsNav = [
    { id: "All Documents", label: "All Documents", icon: FolderOpen },
    { id: "Certificates", label: "Certificates", icon: FileText },
    { id: "Projects", label: "Projects", icon: Briefcase },
    { id: "Internships", label: "Internships", icon: FileText },
    { id: "Skills", label: "Skills", icon: Zap },
    { id: "Achievements", label: "Achievements", icon: Award },
  ];

  const secondaryNav = [
    { id: "settings" as Tab, label: "Settings", icon: Settings },
    { id: "trash" as Tab, label: "Trash", icon: Trash2 },
  ];

  return (
    <div className="flex h-screen bg-[#f5f6fa] overflow-hidden">
      <Toaster position="top-right" richColors />

      {/* ── LEFT SIDEBAR ── */}
      <aside className="hidden md:flex w-52 shrink-0 flex-col border-r border-[#e8eaf0] bg-white">
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 border-b border-[#e8eaf0] px-5">
          <img src="/logo.png" alt="Orion Logo" className="size-10 rounded-lg object-cover" />
          <div>
            <p className="text-base font-bold leading-none text-[#0f172a]">Orion</p>
            <p className="text-[10px] text-[#64748b]">AI-powered identity</p>
          </div>
        </div>

        {/* Primary nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-[#94a3b8]">Menu</p>
          <div className="space-y-0.5">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                  tab === id
                    ? "bg-[#eff6ff] text-[#2563eb]"
                    : "text-[#475569] hover:bg-[#f8fafc] hover:text-[#0f172a]"
                }`}
              >
                <Icon className={`size-4 ${tab === id ? "text-[#2563eb]" : "text-[#94a3b8]"}`} />
                {label}
              </button>
            ))}
          </div>

          <p className="mb-2 mt-6 px-2 text-[10px] font-semibold uppercase tracking-widest text-[#94a3b8]">Collections</p>
          <div className="space-y-0.5">
            {collectionsNav.map(({ id, label, icon: Icon }) => (
              <button
                key={label}
                onClick={() => {
                   setTab("collections");
                   setActiveCategory(id);
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                  tab === "collections" && activeCategory === id
                    ? "bg-[#eff6ff] text-[#2563eb]"
                    : "text-[#475569] hover:bg-[#f8fafc] hover:text-[#0f172a]"
                }`}
              >
                <Icon className={`size-4 ${tab === "collections" && activeCategory === id ? "text-[#2563eb]" : "text-[#94a3b8]"}`} />
                {label}
              </button>
            ))}
          </div>


        </nav>

        {/* User info + Sign Out */}
        <div className="m-3 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#6366f1] text-xs font-bold text-white">
              D
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#0f172a]">demo@orion.ai</p>
              <p className="text-[10px] text-[#94a3b8]">Demo user</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 hover:border-red-200 transition"
          >
            <LogOut className="size-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── MAIN AREA ── */}
      <div className="flex min-w-0 flex-1 flex-col pb-16 md:pb-0 relative">
        {/* TOP HEADER */}
        <header className="flex h-14 shrink-0 items-center gap-4 border-b border-[#e8eaf0] bg-white px-6">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#94a3b8]" />
            <input
              readOnly
              onClick={() => setTab("search")}
              placeholder="Search documents, skills, or connections…"
              className="w-full cursor-pointer rounded-lg border border-[#e2e8f0] bg-[#f8fafc] py-2 pl-9 pr-10 text-sm outline-none transition hover:bg-white placeholder:text-[#94a3b8]"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-[#e2e8f0] bg-white px-1.5 py-0.5 text-[10px] text-[#94a3b8]">⌘K</span>
          </div>

          <div className="ml-auto flex items-center gap-4">
            {/* Stats */}
            <div className="hidden items-center gap-5 md:flex">
              <StatChip label="Documents" value={docs.length} />
              <StatChip label="Skills" value={skills.length} />
              <StatChip label="Connections" value={edges.length} />
            </div>
            {/* Bell */}
            <button className="relative rounded-lg p-2 hover:bg-[#f1f5f9] transition">
              <Bell className="size-5 text-[#64748b]" />
              {docs.some((d) => d.status === "processing" || d.status === "pending") && (
                <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#3b82f6]" />
              )}
            </button>
            {/* Avatar */}
            <div className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-[#2563eb] to-[#7c3aed] text-xs font-bold text-white">
              DM
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {tab === "home" && (
            <>
              {/* Center scroll area */}
              <div className="flex-1 overflow-y-auto px-6 py-6">
                {/* HERO */}
                <div className="relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-br from-white via-[#eff6ff] to-[#f0fdf4] border border-[#e2e8f0] p-8">
                  {/* Decorative blobs */}
                  <div className="absolute -right-8 -top-8 size-40 rounded-full bg-[#2563eb]/8 blur-3xl" />
                  <div className="absolute right-24 bottom-0 size-24 rounded-full bg-[#7c3aed]/8 blur-2xl" />

                  <div className="relative flex items-center justify-between">
                    <div className="max-w-md">
                      <h1 className="font-display text-3xl font-bold leading-tight text-[#0f172a]">
                        Your knowledge.<br />
                        Organized. Connected.{" "}
                        <span className="text-[#2563eb]">Intelligent.</span>
                      </h1>
                      <p className="mt-3 text-sm text-[#64748b]">
                        Upload your documents, certificates, and files.<br />
                        Our AI understands and connects everything to power your journey.
                      </p>
                      <div className="mt-5 flex gap-3">
                        <button
                          onClick={() => setShowUpload(true)}
                          className="flex items-center gap-2 rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-200 hover:bg-[#1d4ed8] transition"
                        >
                          <Upload className="size-4" />
                          Upload Documents
                        </button>
                        <button
                          onClick={() => setTab("graph")}
                          className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-5 py-2.5 text-sm font-semibold text-[#374151] hover:bg-[#f8fafc] transition"
                        >
                          <Network className="size-4" />
                          Explore Graph
                        </button>
                      </div>
                    </div>

                    {/* Floating icon cluster */}
                    <div className="hidden md:flex relative size-44 items-center justify-center">
                      <div className="absolute left-6 top-4 flex size-14 items-center justify-center rounded-2xl bg-white shadow-lg border border-[#e2e8f0]">
                        <FileText className="size-7 text-[#2563eb]" />
                      </div>
                      <div className="absolute right-2 top-10 flex size-12 items-center justify-center rounded-2xl bg-[#eff6ff] shadow border border-[#bfdbfe]">
                        <Trophy className="size-6 text-[#2563eb]" />
                      </div>
                      <div className="absolute bottom-6 left-12 flex size-12 items-center justify-center rounded-2xl bg-[#f0fdf4] shadow border border-[#bbf7d0]">
                        <Briefcase className="size-6 text-[#16a34a]" />
                      </div>
                      <div className="absolute bottom-8 right-6 flex size-10 items-center justify-center rounded-xl bg-[#faf5ff] shadow border border-[#e9d5ff]">
                        <Zap className="size-5 text-[#7c3aed]" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Upload panel (inline) */}
                {showUpload && (
                  <div className="mb-6 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-display text-base font-semibold text-[#0f172a]">Add Documents</h2>
                      <button onClick={() => setShowUpload(false)} className="rounded-lg p-1.5 text-[#94a3b8] hover:bg-[#f1f5f9] transition text-lg leading-none">✕</button>
                    </div>
                    <NewDocumentPanel onDone={refresh} />
                  </div>
                )}

                {/* RECENT DOCUMENTS */}
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#0f172a]">Recent Documents</h2>
                  <button onClick={() => setTab("identity")} className="flex items-center gap-1 text-xs text-[#2563eb] hover:underline">
                    View all <ChevronRight className="size-3" />
                  </button>
                </div>

                {recentDocs.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#e2e8f0] bg-white p-10 text-center">
                    <FileText className="mx-auto mb-3 size-10 text-[#cbd5e1]" />
                    <p className="text-sm text-[#64748b]">No documents yet — upload your first file above!</p>
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {recentDocs.map((doc) => (
                      <DocCard key={doc.id} doc={doc} onDelete={refresh} />
                    ))}
                  </div>
                )}


              </div>

              {/* RIGHT SIDEBAR */}
              <aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-[#e8eaf0] bg-white px-5 py-6 xl:block">
                {/* Quick Stats */}
                <h3 className="mb-4 text-sm font-bold text-[#0f172a]">Quick Stats</h3>
                <div className="space-y-3 mb-6">
                  <QuickStat icon={FileText} label="Documents Processed" value={docs.length} color="text-[#2563eb]" bg="bg-[#eff6ff]" />
                  <QuickStat icon={Zap} label="Skills Identified" value={skills.length} color="text-[#7c3aed]" bg="bg-[#faf5ff]" />
                  <QuickStat icon={Network} label="Connections Made" value={edges.length} color="text-[#0891b2]" bg="bg-[#ecfeff]" />
                  <div className="rounded-xl border border-[#e2e8f0] p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex size-7 items-center justify-center rounded-lg bg-[#f0fdf4]"><Cloud className="size-3.5 text-[#16a34a]" /></div>
                        <span className="text-xs text-[#475569]">Storage Used</span>
                      </div>
                      <span className="text-xs font-semibold text-[#0f172a]">{docs.length > 0 ? `${(docs.length * 0.8).toFixed(1)} MB` : "0 MB"}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#f1f5f9]">
                      <div className="h-full rounded-full bg-[#22c55e]" style={{ width: `${Math.min((docs.length / 100) * 100, 100)}%` }} />
                    </div>
                    <p className="mt-1 text-right text-[10px] text-[#94a3b8]">of 10 GB</p>
                  </div>
                </div>

                {/* Recent Activity */}
                <h3 className="mb-4 text-sm font-bold text-[#0f172a]">Recent Activity</h3>
                <div className="space-y-3">
                  {docs.slice(0, 4).map((doc) => (
                    <ActivityItem key={doc.id} doc={doc} />
                  ))}
                  {docs.length === 0 && (
                    <p className="text-xs text-[#94a3b8]">No activity yet. Upload a document to get started.</p>
                  )}
                </div>
                {docs.length > 4 && (
                  <button onClick={() => setTab("identity")} className="mt-4 text-xs text-[#2563eb] hover:underline">View all activity →</button>
                )}

                {/* Collections */}
                <h3 className="mb-4 mt-8 text-sm font-bold text-[#0f172a]">Collections</h3>
                <div className="space-y-5">
                  {Object.entries(
                    docs.reduce((acc, d) => {
                      const cat = d.category || "Other";
                      if (!acc[cat]) acc[cat] = [];
                      acc[cat].push(d);
                      return acc;
                    }, {} as Record<string, DocRow[]>)
                  ).map(([cat, catDocs]) => {
                    const Icon = catIcon[cat] || FileText;
                    const color = catColor[cat] || catColor.Other;
                    // Extract text color from class string (e.g., "bg-blue-100 text-blue-700" -> "text-blue-700")
                    const textColor = color.split(" ").find(c => c.startsWith("text-")) || "text-[#64748b]";
                    return (
                      <div key={cat}>
                        <div className="mb-2 flex items-center gap-2">
                          <Icon className={`size-4 ${textColor}`} />
                          <span className="text-sm font-bold text-[#0f172a]">{cat}s</span>
                          <span className="rounded-full bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold text-[#64748b]">{catDocs.length}</span>
                        </div>
                        <div className="space-y-1.5 pl-6">
                          {catDocs.map(doc => (
                            <div key={doc.id} onClick={() => openDoc(doc.id)} className="truncate text-xs text-[#475569] hover:text-[#2563eb] hover:underline cursor-pointer">
                              {doc.title || doc.filename}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {docs.length === 0 && (
                    <p className="text-xs text-[#94a3b8]">No collections yet.</p>
                  )}
                </div>
              </aside>
            </>
          )}

          {tab === "identity" && (
            <div className="flex-1 overflow-y-auto p-6 bg-[#f8fafc]">
              <IdentityView docs={docs} />
            </div>
          )}

          {tab === "collections" && (
            <div className="flex-1 overflow-y-auto p-8">
              <CollectionsView docs={docs} activeCategory={activeCategory} onRefresh={refresh} />
            </div>
          )}

          {tab === "timeline" && (
            <div className="flex-1 overflow-y-auto p-6">
              <Timeline docs={docs} insights={insights} onRefresh={refresh} />
            </div>
          )}

          {tab === "graph" && (
            <div className="flex-1 overflow-hidden">
              <GraphView docs={docs} edges={edges} skills={skills} docSkills={docSkills} onRefresh={refresh} />
            </div>
          )}

          {tab === "search" && (
            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              <SearchPanel />
            </div>
          )}
        </div>

        {/* ── MOBILE BOTTOM NAV ── */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 border-t border-[#e8eaf0] bg-white px-6 pb-safe pt-2 z-50 flex items-center justify-between">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-col items-center gap-1 p-2 ${
                tab === id ? "text-[#2563eb]" : "text-[#94a3b8] hover:text-[#475569]"
              }`}
            >
              <Icon className="size-5" />
              <span className="text-[10px] font-medium">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatChip({ label, value }: { label: string; value: number }) {
  return (
    <div className="text-center">
      <div className="text-base font-bold leading-none text-[#0f172a]">{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-[#94a3b8]">{label}</div>
    </div>
  );
}

function QuickStat({ icon: Icon, label, value, color, bg }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; color: string; bg: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#e2e8f0] p-3">
      <div className={`flex size-7 shrink-0 items-center justify-center rounded-lg ${bg}`}>
        <Icon className={`size-3.5 ${color}`} />
      </div>
      <span className="flex-1 text-xs text-[#475569]">{label}</span>
      <span className="text-sm font-bold text-[#0f172a]">{value}</span>
    </div>
  );
}

function DocCard({ doc, onDelete }: { doc: DocRow; onDelete: () => void }) {
  const del = useServerFn(deleteDocument);
  const sign = useServerFn(getSignedFileUrl);
  const Icon = catIcon[doc.category ?? "Other"] ?? FileText;
  const color = catColor[doc.category ?? "Other"] ?? catColor.Other;
  const isProcessing = doc.status === "processing" || doc.status === "pending";
  const isError = doc.status === "error";

  const open = async (id: string) => {
    try {
      const { url } = await sign({ data: { documentId: id } });
      window.open(url, "_blank");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  return (
    <div className="group rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm transition hover:shadow-md hover:border-[#bfdbfe]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#e2e8f0] bg-[#f8fafc]">
          <Icon className="size-5 text-[#64748b]" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="truncate text-sm font-semibold text-[#0f172a]">{doc.title || doc.filename}</p>
          {doc.issuing_org && (
            <p className="truncate text-xs text-[#94a3b8]">{doc.issuing_org}</p>
          )}
        </div>
      </div>

      <div className="mb-2 flex flex-wrap items-center gap-2">
        {doc.category && (
          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${color}`}>
            {doc.category}
          </span>
        )}
        {doc.doc_date && (
          <span className="text-[11px] text-[#94a3b8]">· {doc.doc_date.slice(0, 4)}</span>
        )}
        {isProcessing && (
          <span className="flex items-center gap-1 text-[11px] text-[#64748b]">
            <Loader2 className="size-3 animate-spin" /> Reading…
          </span>
        )}
        {isError && (
          <span className="flex items-center gap-1 text-[11px] text-red-500">
            <AlertTriangle className="size-3" /> Error
          </span>
        )}
      </div>

      {doc.summary && (
        <p className="line-clamp-2 text-xs text-[#64748b]">{doc.summary}</p>
      )}

      {doc.skills && doc.skills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {doc.skills.slice(0, 3).map((s) => (
            <span key={s} className="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[11px] text-[#475569]">{s}</span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#f1f5f9] pt-3">
        <button onClick={() => open(doc.id)} className="flex items-center gap-1 text-xs font-medium text-[#2563eb] hover:underline">
          <ExternalLink className="size-3" /> Open
        </button>
        <button
          onClick={async () => { if (confirm("Delete this document?")) { await del({ data: { documentId: doc.id } }); onDelete(); } }}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-red-500 hover:bg-red-50 transition opacity-0 group-hover:opacity-100"
        >
          <Trash2 className="size-3" /> Delete
        </button>
      </div>
    </div>
  );
}

function ActivityItem({ doc }: { doc: DocRow }) {
  const Icon = catIcon[doc.category ?? "Other"] ?? FileText;
  const isProcessing = doc.status === "processing" || doc.status === "pending";

  const timeAgo = () => {
    const created = new Date(doc.doc_date ?? Date.now()).getTime();
    const diff = Date.now() - created;
    const h = Math.floor(diff / 3600000);
    if (h < 1) return "just now";
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  };

  return (
    <div className="flex items-start gap-3">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#eff6ff]">
        {isProcessing ? <Loader2 className="size-3.5 text-[#2563eb] animate-spin" /> : <Icon className="size-3.5 text-[#2563eb]" />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-[#0f172a] truncate">
          {isProcessing ? "Processing document" : "Document processed"}
        </p>
        <p className="truncate text-[11px] text-[#94a3b8]">{doc.filename}</p>
      </div>
      <span className="shrink-0 text-[10px] text-[#94a3b8]">{timeAgo()}</span>
    </div>
  );
}
