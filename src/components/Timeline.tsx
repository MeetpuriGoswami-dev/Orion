import { useServerFn } from "@tanstack/react-start";
import { generateTimeline } from "@/lib/timeline.functions";
import { Sparkles, Loader2, FileText, Award, Briefcase, GraduationCap, Zap, Layers, Calendar, Github } from "lucide-react";
import { useState } from "react";
import type { DocRow } from "./DocumentGrid";

const catIcons: Record<string, React.FC<{ className?: string }>> = {
  Project: Layers,
  Certification: Award,
  Internship: Briefcase,
  Achievement: Award,
  Skill: Zap,
  Academic: GraduationCap,
  Resume: FileText,
  Repository: Github,
  Other: FileText,
};

const catColors: Record<string, { bg: string; text: string }> = {
  Project: { bg: "bg-blue-100", text: "text-blue-700" },
  Certification: { bg: "bg-teal-100", text: "text-teal-700" },
  Internship: { bg: "bg-orange-100", text: "text-orange-700" },
  Achievement: { bg: "bg-rose-100", text: "text-rose-700" },
  Skill: { bg: "bg-purple-100", text: "text-purple-700" },
  Academic: { bg: "bg-green-100", text: "text-green-700" },
  Resume: { bg: "bg-slate-100", text: "text-slate-700" },
  Repository: { bg: "bg-stone-100", text: "text-stone-700" },
  Other: { bg: "bg-slate-100", text: "text-slate-700" },
};

export function Timeline({
  docs,
  insights,
  onRefresh,
}: {
  docs: DocRow[];
  insights: { year: number; insight: string }[];
  onRefresh: () => void;
}) {
  const gen = useServerFn(generateTimeline);
  const [busy, setBusy] = useState(false);

  const byYear = new Map<number, DocRow[]>();
  for (const d of docs) {
    if (d.doc_date) {
      const y = Number(d.doc_date.slice(0, 4));
      const arr = byYear.get(y) ?? [];
      arr.push(d);
      byYear.set(y, arr);
    }
  }
  const years = Array.from(byYear.keys()).sort((a, b) => b - a);
  const insightMap = new Map(insights.map((i) => [i.year, i.insight]));

  return (
    <div className="flex h-full flex-col bg-[#f8fafc]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 px-6 pt-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0f172a]">Growth Timeline</h2>
          <p className="text-sm text-[#64748b]">
            Your academic and professional journey, automatically curated by AI.
          </p>
        </div>
        <button
          onClick={async () => {
            setBusy(true);
            try {
              await gen({});
              onRefresh();
            } finally {
              setBusy(false);
            }
          }}
          disabled={busy || docs.length === 0}
          className="flex items-center gap-2 rounded-xl bg-[#4f46e5] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#c7d2fe] hover:bg-[#4338ca] transition disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          Generate Insights
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-12">
        {years.length === 0 ? (
          <div className="flex h-[400px] flex-col items-center justify-center rounded-3xl border border-dashed border-[#cbd5e1] bg-white p-8 text-center text-sm text-[#64748b]">
            <Calendar className="mb-4 size-12 text-[#cbd5e1]" />
            <p className="font-semibold text-slate-700">No Timeline Data Yet</p>
            <p className="mt-1 max-w-xs">
              Upload documents with dates (or years) to build your chronological journey.
            </p>
          </div>
        ) : (
          <div className="relative mx-auto max-w-3xl">
            {/* Main vertical line */}
            <div className="absolute left-8 top-4 bottom-4 w-px bg-gradient-to-b from-[#e2e8f0] via-[#cbd5e1] to-transparent sm:left-[104px]" />

            <div className="space-y-12">
              {years.map((y, index) => {
                const isFirst = index === 0;
                return (
                  <div key={y} className="relative">
                    {/* Year Marker */}
                    <div className="sticky top-6 z-10 mb-6 flex items-center">
                      <div className="hidden w-[80px] shrink-0 text-right sm:block pr-6">
                        <span className="font-display text-3xl font-black text-[#0f172a]">{y}</span>
                      </div>
                      <div className="absolute left-8 flex size-3 -translate-x-1.5 items-center justify-center rounded-full bg-white shadow-[0_0_0_4px_white] sm:static sm:translate-x-0 sm:shadow-none">
                        <div className={`size-3 rounded-full ${isFirst ? 'bg-[#4f46e5] ring-4 ring-[#e0e7ff]' : 'bg-[#94a3b8]'}`} />
                      </div>
                      <div className="ml-14 sm:hidden">
                        <span className="font-display text-2xl font-black text-[#0f172a]">{y}</span>
                      </div>
                    </div>

                    <div className="ml-14 sm:ml-[116px] space-y-6">
                      {/* AI Insight Box */}
                      {insightMap.get(y) && (
                        <div className="relative rounded-2xl border border-[#e0e7ff] bg-[#eef2ff] p-5 shadow-sm">
                          <div className="absolute -left-3 top-5 size-6 rounded-full border-[3px] border-[#eef2ff] bg-[#4f46e5] flex items-center justify-center">
                            <Sparkles className="size-3 text-white" />
                          </div>
                          <p className="text-sm font-medium leading-relaxed text-[#3730a3]">
                            {insightMap.get(y)}
                          </p>
                        </div>
                      )}

                      {/* Document Cards */}
                      <div className="grid gap-4">
                        {byYear.get(y)!.map((d) => {
                          const Icon = catIcons[d.category || "Other"] || FileText;
                          const colorTheme = catColors[d.category || "Other"] || catColors.Other;
                          return (
                            <div
                              key={d.id}
                              className="group relative flex flex-col gap-4 rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-sm transition hover:border-[#cbd5e1] hover:shadow-md sm:flex-row sm:items-center"
                            >
                              <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${colorTheme.bg}`}>
                                <Icon className={`size-6 ${colorTheme.text}`} />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${colorTheme.bg} ${colorTheme.text}`}>
                                    {d.category || "Other"}
                                  </span>
                                  <span className="text-xs font-semibold text-[#94a3b8]">
                                    {d.doc_date ? new Date(d.doc_date).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : y}
                                  </span>
                                </div>
                                <h4 className="text-base font-bold text-[#1e293b] group-hover:text-[#4f46e5] transition-colors">
                                  {d.title || d.filename}
                                </h4>
                                {d.summary && (
                                  <p className="mt-1.5 text-sm leading-relaxed text-[#64748b] line-clamp-2">
                                    {d.summary}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}