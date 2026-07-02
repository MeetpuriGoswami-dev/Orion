import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Eye, EyeOff, Mail, Lock, AlertTriangle, Sun } from "lucide-react";

// ─── DEMO CREDENTIALS ─────────────────────────────────────────────
const DEMO_EMAIL = "demo@orion.ai";
const DEMO_PASSWORD = "orion2024";
// ──────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem("orion_auth") === "true") {
      navigate({ to: "/" });
    }
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    await new Promise((res) => setTimeout(res, 700));
    if (email === DEMO_EMAIL && password === DEMO_PASSWORD) {
      localStorage.setItem("orion_auth", "true");
      navigate({ to: "/" });
    } else {
      setErrorMsg("Invalid email or password. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#eef0f8] font-sans">
      {/* Main card */}
      <div className="m-auto flex w-full max-w-5xl overflow-hidden rounded-3xl shadow-2xl">

        {/* ── LEFT PANEL ── */}
        <div
          className="relative hidden w-[46%] flex-col justify-between overflow-hidden p-10 text-white lg:flex"
          style={{
            background: "linear-gradient(145deg, #0d0f2b 0%, #12154a 40%, #1a0a3d 70%, #0d0f2b 100%)",
          }}
        >
          {/* Glow blobs */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute bottom-[-80px] left-[-40px] size-[380px] rounded-full bg-[#5b21b6]/30 blur-[100px]" />
            <div className="absolute right-[-60px] top-1/2 size-[260px] rounded-full bg-[#6d28d9]/20 blur-[80px]" />
          </div>

          {/* Planet / horizon glow */}
          <div
            className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-[55%]"
            style={{
              width: 600,
              height: 600,
              borderRadius: "50%",
              background: "radial-gradient(ellipse at center, #6d28d9 0%, #4c1d95 35%, transparent 70%)",
              opacity: 0.45,
            }}
          />

          {/* Constellation SVG */}
          <svg className="pointer-events-none absolute bottom-[120px] right-[30px] opacity-70" width="220" height="200" viewBox="0 0 220 200">
            <g stroke="#a78bfa" strokeWidth="1" fill="none" opacity="0.6">
              <line x1="160" y1="30" x2="100" y2="80" />
              <line x1="100" y1="80" x2="60" y2="140" />
              <line x1="60" y1="140" x2="130" y2="160" />
              <line x1="130" y1="160" x2="190" y2="120" />
              <line x1="190" y1="120" x2="160" y2="30" />
              <line x1="100" y1="80" x2="190" y2="120" />
            </g>
            {[
              [160, 30], [100, 80], [60, 140], [130, 160], [190, 120], [85, 55],
            ].map(([cx, cy], i) => (
              <g key={i}>
                <circle cx={cx} cy={cy} r="5" fill="#c4b5fd" opacity="0.9" />
                <circle cx={cx} cy={cy} r="2.5" fill="white" />
              </g>
            ))}
          </svg>

          {/* Top bar */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/logo.png" alt="Orion" className="size-10 rounded-xl object-cover" />
              <span className="text-lg font-bold tracking-tight">Orion</span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/80 backdrop-blur-sm">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
              AI-Powered Identity
            </div>
          </div>


          {/* Hero copy */}
          <div className="relative z-10 mt-10">
            <h1 className="text-[2.1rem] font-extrabold leading-tight">
            Your AI-powered
            <br />
            <span className="bg-gradient-to-r from-[#a78bfa] to-[#7c3aed] bg-clip-text text-transparent">
              digital identity.
            </span>
          </h1>
          <p className="mt-3 max-w-[280px] text-sm leading-relaxed text-white/60">
            Centralize your achievements, projects, and skills into a smart, searchable knowledge graph.
          </p>

          <div className="mt-8 space-y-4">
            {[
              {
                icon: (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
                ),
                title: "Secure & Private",
                desc: "Your data is encrypted and you're in control.",
              },
              {
                icon: (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" /></svg>
                ),
                title: "Intelligent Connections",
                desc: "AI understands and connects your data.",
              },
              {
                icon: (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>
                ),
                title: "Growth Insights",
                desc: "Track progress and unlock opportunities.",
              },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#a78bfa]">
                  {icon}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-xs text-white/50">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom badge */}
        <div className="relative z-10 mt-10 flex items-center gap-2 text-xs text-white/50">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
          <span>Trusted by professionals building their future.</span>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="flex w-full flex-col bg-white px-10 py-10 lg:w-[54%] lg:px-14">
        {/* Top right icon */}
        <div className="flex justify-end">
          <button className="flex size-9 items-center justify-center rounded-xl border border-[#e2e8f0] text-[#94a3b8] hover:bg-[#f8fafc]">
            <Sun className="size-4" />
          </button>
        </div>

        <div className="mx-auto mt-8 w-full max-w-sm">
          <h2 className="text-3xl font-extrabold text-[#0f172a]">
            Welcome back <span className="not-italic">👋</span>
          </h2>
          <p className="mt-2 text-sm text-[#64748b]">
            Enter your credentials to access your account.
          </p>

          {/* Demo hint */}
          <div className="mt-5 rounded-xl border border-[#e0e7ff] bg-[#eef2ff] px-4 py-3">
            <p className="text-xs font-semibold text-[#4338ca]">Demo credentials</p>
            <p className="mt-0.5 font-mono text-xs text-[#6366f1]">
              {DEMO_EMAIL} / {DEMO_PASSWORD}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Email */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-[#334155]">
                Email address
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#94a3b8]">
                  <Mail className="size-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="block w-full rounded-xl border border-[#e2e8f0] bg-white py-3 pl-10 pr-4 text-sm text-[#0f172a] outline-none transition focus:border-[#7c3aed] focus:ring-2 focus:ring-[#7c3aed]/20 placeholder:text-[#cbd5e1]"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-sm font-semibold text-[#334155]">Password</label>
                <button type="button" className="text-xs font-semibold text-[#7c3aed] hover:underline">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#94a3b8]">
                  <Lock className="size-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  className="block w-full rounded-xl border border-[#e2e8f0] bg-white py-3 pl-10 pr-11 text-sm text-[#0f172a] outline-none transition focus:border-[#7c3aed] focus:ring-2 focus:ring-[#7c3aed]/20 placeholder:text-[#cbd5e1]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#94a3b8] hover:text-[#64748b]"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            {/* Remember me */}
            <label className="flex cursor-pointer items-center gap-2.5 select-none">
              <div
                onClick={() => setRemember(!remember)}
                className={`flex size-5 items-center justify-center rounded border-2 transition ${remember ? "border-[#7c3aed] bg-[#7c3aed]" : "border-[#cbd5e1] bg-white"}`}
              >
                {remember && (
                  <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                    <path d="M2 6l3 3 5-5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <span className="text-sm text-[#475569]">Remember me</span>
            </label>

            {/* Error */}
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3">
                <AlertTriangle className="size-4 shrink-0 text-red-500 mt-0.5" />
                <p className="text-xs text-red-700">{errorMsg}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#7c3aed] py-3 text-sm font-bold text-white shadow-lg shadow-[#7c3aed]/30 transition hover:bg-[#6d28d9] disabled:opacity-70"
            >
              {loading ? (
                <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              ) : (
                <>
                  Sign in
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
                </>
              )}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#e2e8f0]" />
              <span className="text-xs text-[#94a3b8]">or continue with</span>
              <div className="h-px flex-1 bg-[#e2e8f0]" />
            </div>

            {/* Social buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-xl border border-[#e2e8f0] bg-white py-2.5 text-sm font-semibold text-[#334155] hover:bg-[#f8fafc] transition"
              >
                <svg width="18" height="18" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                Google
              </button>
              <button
                type="button"
                className="flex items-center justify-center gap-2 rounded-xl border border-[#e2e8f0] bg-white py-2.5 text-sm font-semibold text-[#334155] hover:bg-[#f8fafc] transition"
              >
                <svg width="18" height="18" viewBox="0 0 21 21">
                  <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                  <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                  <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                  <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
                </svg>
                Microsoft
              </button>
            </div>

            {/* Sign up link */}
            <p className="text-center text-sm text-[#64748b]">
              Don't have an account?{" "}
              <button type="button" className="font-bold text-[#7c3aed] hover:underline">
                Sign up
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>

      {/* Footer */ }
  <div className="mt-6 pb-6 flex items-center justify-center gap-8 text-xs text-[#94a3b8]">
    <span>© {new Date().getFullYear()} Orion. All rights reserved.</span>
    <button className="hover:text-[#64748b]">Privacy Policy</button>
    <button className="hover:text-[#64748b]">Terms of Service</button>
  </div>
    </div >
  );
}
