import { useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { buildRelationships } from "@/lib/graph.functions";
import {
  Loader2,
  Layers,
  Filter,
  RotateCw,
  MousePointer,
  Hand,
  Maximize2,
  Minus,
  Plus,
  Lightbulb,
  FileText,
  Award,
  Briefcase,
  GraduationCap,
  Sparkles,
  Zap,
  ChevronRight,
} from "lucide-react";
import type { DocRow } from "./DocumentGrid";

type Edge = {
  source_doc_id: string;
  target_doc_id: string;
  relation_type: string;
  rationale: string | null;
  confidence: number | null;
};

type DocSkill = { document_id: string; skill_id: string };
type Skill = { id: string; name: string };

const catColors: Record<string, { bg: string; fill: string; border: string; text: string }> = {
  Project: { bg: "#eff6ff", fill: "#3b82f6", border: "#bfdbfe", text: "#1e40af" },
  Certification: { bg: "#f0fdfa", fill: "#14b8a6", border: "#b9f6ca", text: "#0f766e" },
  Internship: { bg: "#fff7ed", fill: "#f59e0b", border: "#fed7aa", text: "#9a3412" },
  Achievement: { bg: "#fff1f2", fill: "#f43f5e", border: "#fecdd3", text: "#9f1239" },
  Skill: { bg: "#faf5ff", fill: "#8b5cf6", border: "#e9d5ff", text: "#581c87" },
  Academic: { bg: "#f0fdf4", fill: "#10b981", border: "#bbf7d0", text: "#166534" },
  Resume: { bg: "#f8fafc", fill: "#64748b", border: "#e2e8f0", text: "#334155" },
  Repository: { bg: "#f5f5f4", fill: "#78716c", border: "#e7e5e4", text: "#44403c" },
  Other: { bg: "#f1f5f9", fill: "#94a3b8", border: "#cbd5e1", text: "#475569" },
};

const ICON_SVGS: Record<string, string> = {
  Project: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-1.2-1.8A2 2 0 0 0 7.55 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>`,
  Certification: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`,
  Internship: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
  Achievement: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`,
  Skill: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>`,
  Academic: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>`,
  Resume: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>`,
  Repository: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>`,
  Other: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>`
};

const iconImages: Record<string, HTMLImageElement> = {};
if (typeof window !== "undefined") {
  Object.entries(ICON_SVGS).forEach(([key, svg]) => {
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    iconImages[key] = img;
  });
}

// Hard-coded soft skill filter list — these clutter the graph
const SOFT_SKILLS = new Set([
  "communication", "teamwork", "leadership", "collaboration", "adaptability",
  "problem solving", "problem-solving", "critical thinking", "time management",
  "creativity", "work ethic", "interpersonal", "attention to detail",
  "organizational skills", "multitasking", "flexibility", "commitment",
  "motivation", "enthusiasm", "initiative", "reliability", "patience",
  "empathy", "negotiation", "conflict resolution", "decision making",
  "analytical thinking", "emotional intelligence", "performance", "dedication",
  "professionalism", "positive attitude", "self-motivation", "responsibility",
  "accountability", "diligence", "integrity",
]);

export function GraphView({
  docs,
  edges,
  skills,
  docSkills,
  onRefresh,
}: {
  docs: DocRow[];
  edges: Edge[];
  skills: Skill[];
  docSkills: DocSkill[];
  onRefresh: () => void;
}) {
  const build = useServerFn(buildRelationships);
  const [busy, setBusy] = useState(false);
  const [FG, setFG] = useState<null | React.ComponentType<Record<string, unknown>>>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const fgRef = useRef<any>(null);

  const [size, setSize] = useState({ w: 800, h: 580 });
  const [activeTool, setActiveTool] = useState<"select" | "pan">("select");
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    let mounted = true;
    import("react-force-graph-2d").then((m) => {
      if (mounted) setFG(() => m.default as unknown as React.ComponentType<Record<string, unknown>>);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: Math.max(580, el.clientHeight) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute node stats
  const totalConnections = edges.length + docSkills.length;
  const uniqueNodesCount = docs.length + skills.length;

  const nodeCounts = useMemo(() => {
    const counts = {
      Document: docs.length,
      Skill: skills.length,
      Project: docs.filter(d => d.category === "Project").length,
      Experience: docs.filter(d => d.category === "Internship").length,
      Other: docs.filter(d => d.category === "Other" || !d.category).length,
    };
    return counts;
  }, [docs, skills]);

  const topSkillsList = useMemo(() => {
    // Count frequency of skills mentioned in documents
    const skillCounts: Record<string, number> = {};
    for (const d of docs) {
      if (d.skills) {
        for (const s of d.skills) {
          skillCounts[s] = (skillCounts[s] || 0) + 1;
        }
      }
    }
    return Object.entries(skillCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [docs]);

  const graphData = useMemo(() => {
    const nodes: Array<Record<string, unknown>> = [];
    const links: Array<Record<string, unknown>> = [];
    const includedSkillIds = new Set<string>();

    // Documents
    for (const d of docs) {
      nodes.push({
        id: `d-${d.id}`,
        label: d.title || d.filename,
        category: d.category ?? "Other",
        kind: "doc",
        val: 10,
      });
    }

    // Skills — filter out soft skills
    for (const s of skills) {
      if (SOFT_SKILLS.has(s.name.toLowerCase().trim())) continue;
      includedSkillIds.add(s.id);
      nodes.push({
        id: `s-${s.id}`,
        label: s.name,
        category: "Skill",
        kind: "skill",
        val: 6,
      });
    }

    // Document to Skill connections (only for included skills)
    for (const ds of docSkills) {
      if (!includedSkillIds.has(ds.skill_id)) continue;
      links.push({
        source: `d-${ds.document_id}`,
        target: `s-${ds.skill_id}`,
        label: "has skill",
        color: "#c7d2fe",
      });
    }

    // Document to Document relations (AI-inferred)
    for (const e of edges) {
      links.push({
        source: `d-${e.source_doc_id}`,
        target: `d-${e.target_doc_id}`,
        label: e.relation_type,
        color: "#818cf8",
      });
    }

    return { nodes, links };
  }, [docs, edges, skills, docSkills]);

  const handleZoomIn = () => {
    if (fgRef.current) {
      const current = fgRef.current.zoom();
      fgRef.current.zoom(current * 1.2, 300);
      setZoom(Math.round(current * 1.2 * 100));
    }
  };

  const handleZoomOut = () => {
    if (fgRef.current) {
      const current = fgRef.current.zoom();
      fgRef.current.zoom(current / 1.2, 300);
      setZoom(Math.round(current / 1.2 * 100));
    }
  };

  const handleZoomFit = () => {
    if (fgRef.current) {
      fgRef.current.zoomToFit(400, 30);
      setTimeout(() => {
        if (fgRef.current) {
          setZoom(Math.round(fgRef.current.zoom() * 100));
        }
      }, 450);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (fgRef.current) {
        const charge = fgRef.current.d3Force("charge");
        if (charge) charge.strength(-1000).distanceMax(2000);
        
        const linkForce = fgRef.current.d3Force("link");
        if (linkForce) linkForce.distance(200);
        
        fgRef.current.d3ReheatSimulation();
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [FG, graphData]);

  return (
    <div className="flex h-full flex-col bg-[#f8fafc]">
      {/* ── TOP HEADER SECTION ── */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 px-6 pt-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0f172a]">Relationship Graph</h2>
          <p className="text-sm text-[#64748b]">
            Visualize how your documents, skills, and experiences are connected.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Layout Select */}
          <button className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#334155] shadow-sm hover:bg-[#f8fafc] transition">
            <Layers className="size-4 text-[#94a3b8]" />
            Layout
            <span className="text-[10px] text-[#94a3b8] font-normal">v</span>
          </button>

          {/* Filters Select */}
          <button className="flex items-center gap-2 rounded-xl border border-[#e2e8f0] bg-white px-4 py-2 text-sm font-semibold text-[#334155] shadow-sm hover:bg-[#f8fafc] transition">
            <Filter className="size-4 text-[#94a3b8]" />
            Filters
          </button>

          {/* Rebuild Button */}
          <button
            onClick={async () => {
              setBusy(true);
              try {
                await build({});
                onRefresh();
              } finally {
                setBusy(false);
              }
            }}
            disabled={busy || docs.length < 2}
            className="flex items-center gap-2 rounded-xl bg-[#4f46e5] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#c7d2fe] hover:bg-[#4338ca] transition disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RotateCw className="size-4" />
            )}
            Rebuild Graph
          </button>
        </div>
      </div>

      {/* ── MAIN CONTENT WORKSPACE ── */}
      <div className="grid flex-1 grid-cols-1 gap-6 px-6 pb-6 lg:grid-cols-[1fr_280px]">
        {/* GRAPH CANVAS WRAPPER */}
        <div className="relative flex flex-col rounded-3xl border border-[#e2e8f0] bg-white shadow-sm overflow-hidden">
          {/* Floating On-Canvas Controls (Top Left) */}
          <div className="absolute left-4 top-4 z-10 flex items-center gap-1 rounded-xl border border-[#e2e8f0] bg-white/95 p-1 shadow-sm backdrop-blur">
            <button
              onClick={() => setActiveTool("select")}
              className={`rounded-lg p-1.5 transition ${
                activeTool === "select"
                  ? "bg-[#eff6ff] text-[#2563eb]"
                  : "text-[#64748b] hover:bg-[#f1f5f9]"
              }`}
              title="Select tool"
            >
              <MousePointer className="size-4" />
            </button>
            <button
              onClick={() => setActiveTool("pan")}
              className={`rounded-lg p-1.5 transition ${
                activeTool === "pan"
                  ? "bg-[#eff6ff] text-[#2563eb]"
                  : "text-[#64748b] hover:bg-[#f1f5f9]"
              }`}
              title="Pan tool"
            >
              <Hand className="size-4" />
            </button>
            <div className="mx-1 h-4 w-px bg-[#e2e8f0]" />
            <button
              onClick={handleZoomFit}
              className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f1f5f9] transition"
              title="Zoom to Fit"
            >
              <Maximize2 className="size-4" />
            </button>
            <div className="mx-1 h-4 w-px bg-[#e2e8f0]" />
            <button
              onClick={handleZoomOut}
              className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f1f5f9] transition"
            >
              <Minus className="size-4" />
            </button>
            <span className="min-w-[40px] text-center text-xs font-semibold text-[#475569]">
              {zoom}%
            </span>
            <button
              onClick={handleZoomIn}
              className="rounded-lg p-1.5 text-[#64748b] hover:bg-[#f1f5f9] transition"
            >
              <Plus className="size-4" />
            </button>
          </div>

          {/* Mini-map thumbnail (Bottom Left) */}
          <div className="absolute bottom-4 left-4 z-10 hidden sm:block">
            <div className="rounded-2xl border border-[#e2e8f0] bg-white p-3 shadow-md w-28 h-20 flex items-center justify-center">
              {/* Minimap preview decoration */}
              <div className="relative w-full h-full flex items-center justify-center opacity-60">
                <div className="absolute size-4 rounded-full bg-[#14b8a6]" />
                <div className="absolute top-1 left-2 size-2 rounded-full bg-[#3b82f6]" />
                <div className="absolute top-2 right-4 size-2 rounded-full bg-[#8b5cf6]" />
                <div className="absolute bottom-3 left-4 size-2.5 rounded-full bg-[#f59e0b]" />
                <div className="absolute bottom-1 right-2 size-2.5 rounded-full bg-[#f43f5e]" />
                {/* Connector lines */}
                <svg className="absolute inset-0 w-full h-full stroke-slate-200 stroke-[1]">
                  <line x1="56" y1="40" x2="20" y2="15" />
                  <line x1="56" y1="40" x2="80" y2="20" />
                  <line x1="56" y1="40" x2="30" y2="60" />
                  <line x1="56" y1="40" x2="85" y2="65" />
                </svg>
              </div>
            </div>
          </div>

          {/* Canvas Rendering Area */}
          <div ref={containerRef} className="flex-1 w-full h-full bg-[#fafbfc]">
            {FG && graphData.nodes.length > 0 ? (
              <FG
                ref={fgRef}
                graphData={graphData}
                width={size.w}
                height={size.h}
                nodeLabel="label"
                linkLabel="label"
                nodeCanvasObject={(node: Record<string, unknown>, ctx: CanvasRenderingContext2D, globalScale: number) => {
                  const x = node.x as number;
                  const y = node.y as number;
                  const label = String(node.label ?? "");
                  const category = String(node.category ?? "Other");
                  const kind = String(node.kind ?? "doc");

                  const palette = catColors[category] || catColors.Other;
                  const radius = kind === "doc" ? 18 : 12;

                  // 1. Outer glow ring
                  ctx.beginPath();
                  ctx.arc(x, y, radius + 5, 0, 2 * Math.PI, false);
                  ctx.fillStyle = `${palette.fill}22`;
                  ctx.fill();

                  // 2. White border ring
                  ctx.beginPath();
                  ctx.arc(x, y, radius + 2, 0, 2 * Math.PI, false);
                  ctx.fillStyle = "#ffffff";
                  ctx.fill();

                  // 3. Colored fill circle
                  ctx.beginPath();
                  ctx.arc(x, y, radius, 0, 2 * Math.PI, false);
                  ctx.fillStyle = palette.fill;
                  ctx.fill();

                  // 4. Icon inside node
                  const img = iconImages[category] || iconImages.Other;
                  if (img && img.complete) {
                    const iconSize = radius * 1.1;
                    ctx.drawImage(img, x - iconSize / 2, y - iconSize / 2, iconSize, iconSize);
                  }

                  // 5. Label below node — clipped at 22 chars
                  if (globalScale > 0.5) {
                    const fontSize = Math.max(9, 11 / Math.max(globalScale, 1));
                    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
                    ctx.fillStyle = "#1e293b";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "top";
                    const clippedLabel = label.length > 22 ? label.slice(0, 20) + "…" : label;
                    ctx.fillText(clippedLabel, x, y + radius + 5);

                    // 6. Small category pill
                    const pillText = kind === "doc" ? category : "Skill";
                    const pillFontSize = Math.max(7, 8 / Math.max(globalScale, 1));
                    ctx.font = `700 ${pillFontSize}px Inter, system-ui, sans-serif`;
                    const textWidth = ctx.measureText(pillText).width;
                    const px = x;
                    const py = y + radius + fontSize + 8;
                    const pw = textWidth + 10;
                    const ph = pillFontSize + 5;

                    // pill bg
                    ctx.fillStyle = palette.bg;
                    ctx.beginPath();
                    ctx.roundRect(px - pw / 2, py, pw, ph, ph / 2);
                    ctx.fill();
                    ctx.strokeStyle = palette.border;
                    ctx.lineWidth = 0.5;
                    ctx.stroke();

                    // pill text
                    ctx.fillStyle = palette.text;
                    ctx.textBaseline = "middle";
                    ctx.fillText(pillText, px, py + ph / 2);
                  }
                }}
                linkCanvasObjectMode={() => "before"}
                linkCanvasObject={(link: Record<string, any>, ctx: CanvasRenderingContext2D, globalScale: number) => {
                  const start = link.source;
                  const end = link.target;
                  if (typeof start !== "object" || typeof end !== "object") return;

                  const isDocLink = link.color === "#818cf8";
                  ctx.strokeStyle = link.color || "#e2e8f0";
                  ctx.lineWidth = isDocLink ? 1.5 / globalScale : 0.8 / globalScale;
                  ctx.setLineDash(isDocLink ? [] : [4 / globalScale, 3 / globalScale]);

                  // Curved edge
                  const dx = end.x - start.x;
                  const dy = end.y - start.y;
                  const cx = (start.x + end.x) / 2 - dy * 0.12;
                  const cy = (start.y + end.y) / 2 + dx * 0.12;

                  ctx.beginPath();
                  ctx.moveTo(start.x, start.y);
                  ctx.quadraticCurveTo(cx, cy, end.x, end.y);
                  ctx.stroke();
                  ctx.setLineDash([]);

                  // Relationship label at midpoint (only when zoomed in enough)
                  if (link.label && globalScale > 1.4 && isDocLink) {
                    const midX = cx;
                    const midY = cy;
                    const fontSize = 6 / globalScale;
                    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
                    const txt = String(link.label);
                    const txtWidth = ctx.measureText(txt).width;

                    // label bg
                    ctx.fillStyle = "rgba(255,255,255,0.92)";
                    ctx.beginPath();
                    ctx.roundRect(midX - txtWidth / 2 - 3, midY - fontSize / 2 - 2, txtWidth + 6, fontSize + 4, 3);
                    ctx.fill();

                    ctx.fillStyle = "#4f46e5";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(txt, midX, midY);
                  }
                }}
                d3AlphaDecay={0.02}
                d3VelocityDecay={0.4}
                cooldownTicks={120}
                onEngineStop={() => fgRef.current?.zoomToFit(400, 60)}
                nodeRelSize={6}
              />
            ) : (
              <div className="flex h-full min-h-[580px] flex-col items-center justify-center text-center p-6 text-sm text-[#94a3b8]">
                <Layers className="mx-auto mb-3 size-12 text-[#cbd5e1]" />
                <p className="font-semibold text-slate-700">No Relationship Graph Available</p>
                <p className="max-w-xs mt-1">
                  Upload at least 2 documents to allow the AI to extract connections and render the graph.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* SIDEBAR STATISTICS/OVERVIEWS (Right Side) */}
        <div className="flex flex-col gap-5 overflow-y-auto pr-1">
          {/* Overview Card */}
          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748b] mb-3">Overview</h3>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-[#10b981]" />
                <span className="text-sm font-semibold text-[#334155]">{totalConnections} total connections</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-[#6366f1]" />
                <span className="text-sm font-semibold text-[#334155]">{uniqueNodesCount} unique nodes</span>
              </div>
            </div>
          </div>

          {/* Node Types Card */}
          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748b] mb-3">Node Types</h3>
            <div className="space-y-2.5">
              <TypeCountRow icon={FileText} label="Document" count={nodeCounts.Document} color="text-[#0f766e]" bg="bg-[#f0fdfa]" />
              <TypeCountRow icon={Zap} label="Skill" count={nodeCounts.Skill} color="text-[#581c87]" bg="bg-[#faf5ff]" />
              <TypeCountRow icon={Briefcase} label="Project" count={nodeCounts.Project} color="text-[#1e40af]" bg="bg-[#eff6ff]" />
              <TypeCountRow icon={Award} label="Experience" count={nodeCounts.Experience} color="text-[#9a3412]" bg="bg-[#fff7ed]" />
              <TypeCountRow icon={Layers} label="Other" count={nodeCounts.Other} color="text-[#475569]" bg="bg-[#f1f5f9]" />
            </div>
          </div>

          {/* Top Skills Card */}
          <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748b] mb-3">Top Skills</h3>
            {topSkillsList.length === 0 ? (
              <p className="text-xs text-[#94a3b8]">No skills parsed yet.</p>
            ) : (
              <div className="space-y-2">
                {topSkillsList.map((skill, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#334155]">{skill.name}</span>
                    <span className="rounded bg-[#f1f5f9] px-2 py-0.5 font-bold text-[#475569]">{skill.count}</span>
                  </div>
                ))}
                <button className="flex items-center gap-1 mt-3 text-xs font-bold text-[#4f46e5] hover:underline">
                  View all skills
                  <ChevronRight className="size-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Tip / Guidelines Card */}
          <div className="rounded-2xl border border-[#eff6ff] bg-[#eff6ff] p-4 text-[#1e40af]">
            <div className="flex gap-2">
              <Lightbulb className="size-4 shrink-0 mt-0.5 text-[#3b82f6]" />
              <div>
                <p className="text-xs font-bold">Tip</p>
                <p className="text-[11px] mt-0.5 leading-relaxed">
                  Drag nodes to explore relationships. Scroll to zoom.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TypeCountRow({
  icon: Icon,
  label,
  count,
  color,
  bg,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  count: number;
  color: string;
  bg: string;
}) {
  return (
    <div className="flex items-center justify-between text-xs">
      <div className="flex items-center gap-2">
        <div className={`flex size-6 items-center justify-center rounded-lg ${bg}`}>
          <Icon className={`size-3.5 ${color}`} />
        </div>
        <span className="text-[#334155]">{label}</span>
      </div>
      <span className="font-bold text-[#1e293b]">{count}</span>
    </div>
  );
}