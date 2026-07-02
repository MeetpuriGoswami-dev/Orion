import { useServerFn } from "@tanstack/react-start";
import { semanticSearch } from "@/lib/search.functions";
import { getSignedFileUrl } from "@/lib/documents.functions";
import { 
  Loader2, Sparkles, ExternalLink, Paperclip, 
  ChevronDown, Send, ArrowRight, Clock,
  ShieldCheck, Briefcase, Award, Calendar, Trophy, Layers
} from "lucide-react";
import { useState, useEffect } from "react";

type Match = {
  id: string;
  title: string;
  category: string;
  summary: string;
  filename: string;
  storage_path: string | null;
  similarity: number;
};

const SUGGESTIONS = [
  "Show me my latest resume",
  "What Python projects have I done?",
  "List my AI/ML certifications",
  "What are my strongest skills?",
];

const TRY_ASKING = [
  {
    icon: ShieldCheck,
    title: "Skills & Expertise",
    desc: "What are my top technical skills and proficiencies?",
    color: "text-purple-500",
    bg: "bg-purple-100",
  },
  {
    icon: Briefcase,
    title: "Experience Overview",
    desc: "Summarize my work experience and projects.",
    color: "text-blue-500",
    bg: "bg-blue-100",
  },
  {
    icon: Award,
    title: "Certifications",
    desc: "Show me all my certifications and courses.",
    color: "text-emerald-500",
    bg: "bg-emerald-100",
  },
  {
    icon: Calendar,
    title: "Internships",
    desc: "What internships have I completed?",
    color: "text-orange-500",
    bg: "bg-orange-100",
  },
  {
    icon: Trophy,
    title: "Achievements",
    desc: "What are my key achievements?",
    color: "text-violet-500",
    bg: "bg-violet-100",
  },
  {
    icon: Layers,
    title: "Project Insights",
    desc: "Tell me about my Python projects.",
    color: "text-pink-500",
    bg: "bg-pink-100",
  },
];

export function SearchPanel() {
  const search = useServerFn(semanticSearch);
  const sign = useServerFn(getSignedFileUrl);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState("");
  const [matches, setMatches] = useState<Match[]>([]);
  const [intent, setIntent] = useState<{ category: string | null } | null>(null);
  
  const [recentQueries, setRecentQueries] = useState<{query: string, time: number}[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("orion_recent_queries");
    if (saved) {
      try {
        setRecentQueries(JSON.parse(saved));
      } catch (e) {
        // ignore
      }
    }
  }, []);

  const saveQuery = (query: string) => {
    const newQueries = [{query, time: Date.now()}, ...recentQueries.filter(item => item.query !== query)].slice(0, 5);
    setRecentQueries(newQueries);
    localStorage.setItem("orion_recent_queries", JSON.stringify(newQueries));
  };

  const run = async (query: string) => {
    if (!query.trim()) return;
    setLoading(true);
    setQ(query);
    saveQuery(query);
    try {
      const res = await search({ data: { query } });
      setAnswer(res.answer);
      setMatches(res.matches as Match[]);
      setIntent(res.intent);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeAgo = (timestamp: number) => {
    const diff = Math.floor((Date.now() - timestamp) / 60000);
    if (diff < 1) return "Just now";
    if (diff < 60) return `${diff} mins ago`;
    const hours = Math.floor(diff / 60);
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return "Yesterday";
    return `${days} days ago`;
  };

  const hasResults = answer || matches.length > 0;

  return (
    <div className="flex h-full gap-6">
      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto pr-2 pb-10">
        <div className="mx-auto max-w-3xl pt-10">
          
          {/* Header */}
          <div className="text-center mb-10">
            <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-white shadow-[0_0_40px_rgba(99,102,241,0.2)] border border-[#e2e8f0]">
              <Sparkles className="size-8 text-[#4f46e5]" />
            </div>
            <h1 className="font-display text-4xl font-bold text-[#0f172a] mb-3">
              Ask your identity <span className="text-[#4f46e5]">anything</span>
            </h1>
            <p className="text-[#64748b]">
              Get intelligent answers from your documents, experiences, and skills.
            </p>
          </div>

          {/* Search Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run(q);
            }}
            className="relative mb-12 flex items-center rounded-2xl border border-[#e2e8f0] bg-white p-2 shadow-sm transition-shadow focus-within:ring-2 focus-within:ring-[#c7d2fe] focus-within:border-[#4f46e5]"
          >
            <div className="flex items-center gap-2 px-3 border-r border-[#e2e8f0]">
              <Paperclip className="size-5 text-[#94a3b8]" />
              <button type="button" className="flex items-center gap-1 rounded-md bg-[#f1f5f9] px-2 py-1 text-xs font-semibold text-[#475569] hover:bg-[#e2e8f0] transition">
                <Sparkles className="size-3" />
                Smart search
                <ChevronDown className="size-3" />
              </button>
            </div>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ask me anything about your identity..."
              className="flex-1 bg-transparent px-4 py-3 text-sm outline-none placeholder:text-[#94a3b8] text-[#0f172a]"
            />
            <button
              type="submit"
              disabled={loading}
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#4f46e5] text-white hover:bg-[#4338ca] transition disabled:opacity-50 shadow-md shadow-indigo-200"
            >
              {loading ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-4 ml-0.5" />}
            </button>
          </form>

          {/* Results OR Empty State Cards */}
          {hasResults ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {answer && (
                <div className="rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#4f46e5]">
                    <Sparkles className="size-4" /> AI Answer
                    {intent?.category && (
                      <span className="ml-2 rounded-full bg-[#eff6ff] px-2.5 py-1 text-[10px] text-[#2563eb]">
                        FILTER: {intent.category}
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-[#334155] whitespace-pre-wrap">{answer}</p>
                </div>
              )}

              {matches.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#0f172a]">Retrieved Sources</h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    {matches.map((m) => (
                      <div key={m.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#e2e8f0] bg-white p-4 shadow-sm hover:border-[#bfdbfe] transition">
                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <span className="rounded bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-bold uppercase text-[#475569]">
                              {m.category}
                            </span>
                            <span className="text-[10px] font-semibold text-[#94a3b8]">
                              {Math.round(m.similarity * 100)}% match
                            </span>
                          </div>
                          <p className="line-clamp-1 text-sm font-bold text-[#0f172a]" title={m.title || m.filename}>
                            {m.title || m.filename}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-[#64748b]">
                            {m.summary}
                          </p>
                        </div>
                        <button
                          onClick={async () => {
                            const { url } = await sign({ data: { documentId: m.id } });
                            window.open(url, "_blank");
                          }}
                          className="flex w-fit items-center gap-1.5 rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-[#f1f5f9] transition"
                        >
                          <ExternalLink className="size-3.5" /> View original
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <h3 className="text-sm font-bold text-[#0f172a]">Try asking about</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {TRY_ASKING.map((item) => (
                  <button
                    key={item.title}
                    onClick={() => run(item.desc)}
                    className="flex flex-col items-start gap-3 rounded-2xl border border-[#e2e8f0] bg-white p-5 text-left shadow-sm transition hover:border-[#bfdbfe] hover:shadow-md group"
                  >
                    <div className={`flex size-10 items-center justify-center rounded-xl ${item.bg}`}>
                      <item.icon className={`size-5 ${item.color}`} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-[#0f172a] group-hover:text-[#2563eb] transition-colors">{item.title}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#64748b]">{item.desc}</p>
                    </div>
                  </button>
                ))}
              </div>


              
              <div className="text-center mt-6 flex items-center justify-center gap-1.5 text-xs font-medium text-[#94a3b8]">
                <ShieldCheck className="size-4" /> Your data is private and secure. Orion AI only accesses your content to generate answers.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="w-80 shrink-0 space-y-6 overflow-y-auto border-l border-[#e8eaf0] bg-[#fafbfc] p-6 hidden lg:block">
        
        {/* Suggestions */}
        <div>
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#0f172a]">
            <Sparkles className="size-4 text-[#4f46e5]" /> Suggestions for you
          </h3>
          <div className="space-y-2">
            {SUGGESTIONS.map((sug) => (
              <button
                key={sug}
                onClick={() => run(sug)}
                className="group flex w-full items-center justify-between rounded-xl border border-[#e2e8f0] bg-white p-3 text-left shadow-sm transition hover:border-[#bfdbfe]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-[#eff6ff]">
                    <Sparkles className="size-3.5 text-[#2563eb]" />
                  </div>
                  <span className="text-xs font-medium text-[#334155] group-hover:text-[#2563eb]">{sug}</span>
                </div>
                <ArrowRight className="size-3.5 text-[#94a3b8] group-hover:text-[#2563eb]" />
              </button>
            ))}
          </div>
          <button className="mt-3 w-full rounded-xl bg-[#f1f5f9] py-2 text-xs font-bold text-[#4f46e5] hover:bg-[#e2e8f0] transition">
            View all suggestions
          </button>
        </div>

        {/* Recent Queries */}
        <div>
          <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#0f172a]">
            <Clock className="size-4 text-[#64748b]" /> Recent queries
          </h3>
          {recentQueries.length === 0 ? (
            <p className="text-xs text-[#94a3b8]">No recent searches.</p>
          ) : (
            <div className="space-y-1">
              {recentQueries.map((item, i) => (
                <button
                  key={i}
                  onClick={() => run(item.query)}
                  className="group flex w-full items-start justify-between rounded-lg p-2 text-left hover:bg-white hover:shadow-sm transition border border-transparent hover:border-[#e2e8f0]"
                >
                  <div className="flex gap-2">
                    <Clock className="mt-0.5 size-3.5 shrink-0 text-[#94a3b8]" />
                    <div>
                      <p className="line-clamp-2 text-xs font-semibold text-[#334155] group-hover:text-[#0f172a]">
                        {item.query}
                      </p>
                      <p className="text-[10px] text-[#94a3b8]">{formatTimeAgo(item.time)}</p>
                    </div>
                  </div>
                  <ArrowRight className="size-3 shrink-0 text-[#94a3b8] opacity-0 transition group-hover:opacity-100" />
                </button>
              ))}
              <button className="mt-2 w-full rounded-xl bg-transparent py-2 text-xs font-bold text-[#4f46e5] hover:bg-[#f1f5f9] transition">
                View all history
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}