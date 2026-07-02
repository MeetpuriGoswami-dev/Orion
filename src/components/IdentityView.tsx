import { 
  Briefcase, Award, Code, CheckCircle, MapPin, Mail, Sparkles, FolderDot,
  GraduationCap
} from "lucide-react";
import type { DocRow } from "./DocumentGrid";

export function IdentityView({ docs }: { docs: DocRow[] }) {
  // Extract and compute data
  const allSkills = docs.flatMap(d => d.skills || []);
  const skillCounts = allSkills.reduce((acc, skill) => {
    acc[skill] = (acc[skill] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topSkills = Object.entries(skillCounts)
    .sort((a, b) => b[1] - a[1])
    .map(entry => entry[0])
    .slice(0, 15);

  const projects = docs
    .filter(d => d.category === "Project")
    .sort((a, b) => {
      const da = a.doc_date || "0000";
      const db = b.doc_date || "0000";
      return db.localeCompare(da);
    });

  const experience = docs
    .filter(d => ["Internship", "Academic", "Achievement"].includes(d.category || ""))
    .sort((a, b) => {
      const da = a.doc_date || "0000";
      const db = b.doc_date || "0000";
      return db.localeCompare(da);
    });

  const certifications = docs
    .filter(d => d.category === "Certification")
    .sort((a, b) => {
      const da = a.doc_date || "0000";
      const db = b.doc_date || "0000";
      return db.localeCompare(da);
    });

  const primaryRole = topSkills.length > 0 ? `${topSkills[0]} & ${topSkills[1] || 'AI'} Specialist` : "Digital Explorer";
  
  return (
    <div className="mx-auto max-w-5xl space-y-8 animate-in fade-in pb-20">
      
      {/* Header Profile Section */}
      <div className="relative overflow-hidden rounded-3xl bg-white shadow-sm border border-[#e2e8f0]">
        <div className="h-32 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
        <div className="px-8 pb-8">
          <div className="relative -mt-16 mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex size-24 sm:size-32 items-center justify-center rounded-2xl bg-white p-1 shadow-lg border border-[#e2e8f0]">
              <div className="flex h-full w-full items-center justify-center rounded-xl bg-indigo-50">
                <span className="text-3xl sm:text-4xl font-bold text-indigo-500">DM</span>
              </div>
            </div>
            <button className="flex items-center gap-2 rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-100 transition self-start sm:self-auto mt-2 sm:mt-0">
              <Sparkles className="size-4" /> Export AI Resume
            </button>
          </div>
          
          <div>
            <h1 className="font-display text-3xl font-bold text-[#0f172a]">Demo User</h1>
            <p className="text-lg font-medium text-[#4f46e5]">{primaryRole}</p>
            
            <div className="mt-4 flex flex-wrap gap-4 text-sm text-[#64748b]">
              <div className="flex items-center gap-1.5">
                <MapPin className="size-4" /> Global / Remote
              </div>
              <div className="flex items-center gap-1.5">
                <Mail className="size-4" /> demo@orion.ai
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle className="size-4 text-emerald-500" /> {docs.length} verified documents
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: "Top Skills", value: topSkills.length, icon: Code, color: "text-blue-500", bg: "bg-blue-50" },
          { label: "Projects", value: projects.length, icon: FolderDot, color: "text-purple-500", bg: "bg-purple-50" },
          { label: "Experience", value: experience.length, icon: Briefcase, color: "text-orange-500", bg: "bg-orange-50" },
          { label: "Certifications", value: certifications.length, icon: Award, color: "text-emerald-500", bg: "bg-emerald-50" }
        ].map(stat => (
          <div key={stat.label} className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-sm">
            <div className={`mb-3 w-fit rounded-xl p-2.5 ${stat.bg}`}>
              <stat.icon className={`size-5 ${stat.color}`} />
            </div>
            <p className="text-2xl font-bold text-[#0f172a]">{stat.value}</p>
            <p className="text-sm font-medium text-[#64748b]">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        {/* Left Column */}
        <div className="space-y-8 md:col-span-1">
          
          {/* Top Skills */}
          <div className="rounded-3xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
            <h3 className="font-display mb-4 flex items-center gap-2 text-xl font-bold text-[#0f172a]">
              <Code className="size-5 text-indigo-500" /> Core Skills
            </h3>
            {topSkills.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {topSkills.map((skill, i) => (
                  <span key={skill} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${i < 3 ? 'border-indigo-200 bg-indigo-50 text-indigo-700' : 'border-[#e2e8f0] bg-[#f8fafc] text-[#475569]'}`}>
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#94a3b8]">No skills detected yet.</p>
            )}
          </div>

          {/* Certifications */}
          <div className="rounded-3xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
            <h3 className="font-display mb-4 flex items-center gap-2 text-xl font-bold text-[#0f172a]">
              <Award className="size-5 text-emerald-500" /> Certifications
            </h3>
            <div className="space-y-4">
              {certifications.length > 0 ? certifications.map(cert => (
                <div key={cert.id} className="group relative pl-4">
                  <div className="absolute left-0 top-1.5 size-1.5 rounded-full bg-emerald-400" />
                  <h4 className="text-sm font-bold text-[#0f172a] line-clamp-2">{cert.title || cert.filename}</h4>
                  <p className="text-xs text-[#64748b] mt-0.5">{cert.issuing_org || 'Unknown Org'}</p>
                  <p className="text-[10px] font-semibold text-[#94a3b8] mt-1">{cert.doc_date || 'No date'}</p>
                </div>
              )) : (
                <p className="text-sm text-[#94a3b8]">No certifications found.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-8 md:col-span-2">
          
          {/* Experience */}
          <div className="rounded-3xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
            <h3 className="font-display mb-6 flex items-center gap-2 text-xl font-bold text-[#0f172a]">
              <Briefcase className="size-5 text-orange-500" /> Experience & Achievements
            </h3>
            <div className="relative border-l-2 border-orange-100 pl-6 space-y-8">
              {experience.length > 0 ? experience.map(exp => (
                <div key={exp.id} className="relative">
                  <div className="absolute -left-[31px] top-1 flex size-5 items-center justify-center rounded-full bg-white border-2 border-orange-400">
                    <div className="size-1.5 rounded-full bg-orange-400" />
                  </div>
                  <div className="mb-1 flex items-center justify-between">
                    <h4 className="text-base font-bold text-[#0f172a]">{exp.title || exp.filename}</h4>
                    <span className="rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-600">
                      {exp.doc_date || 'Current'}
                    </span>
                  </div>
                  <p className="mb-2 text-sm font-semibold text-orange-500">
                    {exp.issuing_org || exp.category || 'Experience'}
                  </p>
                  <p className="text-sm leading-relaxed text-[#475569]">
                    {exp.summary || 'No summary available.'}
                  </p>
                </div>
              )) : (
                <p className="text-sm text-[#94a3b8]">No experience records found.</p>
              )}
            </div>
          </div>

          {/* Projects */}
          <div className="rounded-3xl border border-[#e2e8f0] bg-white p-6 shadow-sm">
            <h3 className="font-display mb-6 flex items-center gap-2 text-xl font-bold text-[#0f172a]">
              <FolderDot className="size-5 text-purple-500" /> Featured Projects
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              {projects.length > 0 ? projects.map(proj => (
                <div key={proj.id} className="rounded-2xl border border-[#e2e8f0] p-4 transition hover:border-purple-200 hover:shadow-md">
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-purple-50">
                      <Code className="size-5 text-purple-500" />
                    </div>
                    {proj.doc_date && (
                      <span className="text-[10px] font-bold text-[#94a3b8]">{proj.doc_date}</span>
                    )}
                  </div>
                  <h4 className="mb-1.5 line-clamp-1 text-base font-bold text-[#0f172a]">{proj.title || proj.filename}</h4>
                  <p className="mb-3 line-clamp-2 text-xs leading-relaxed text-[#64748b]">{proj.summary}</p>
                  
                  {proj.skills && proj.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {proj.skills.slice(0, 3).map((skill: string) => (
                        <span key={skill} className="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                          {skill}
                        </span>
                      ))}
                      {proj.skills.length > 3 && (
                        <span className="rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                          +{proj.skills.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )) : (
                <p className="text-sm text-[#94a3b8] col-span-2">No projects found.</p>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
