"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Newsreader } from "next/font/google";
import { createClient } from "@/lib/supabase/client";
import { refreshMe } from "@/lib/useMe";
import { siteUrl } from "@/lib/site";

const serif = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif" });

type Tab = "login" | "register";
type Role = "user" | "agent";

const label = "mb-2 block text-[11px] font-medium uppercase tracking-[0.14em] text-[#5f6f64]";
const field =
  "h-14 w-full rounded-[3px] border border-[#e1dbca] bg-[#faf7ef] px-5 text-[15px] text-[#14372e] outline-none placeholder:text-[#8a958c] focus:border-[#14372e]";
const ghostBtn =
  "flex h-14 w-full items-center justify-center gap-3 rounded-[3px] border border-[#e1dbca] bg-[#faf7ef] text-[15px] text-[#14372e] hover:bg-white";

function House() {
  return (
    <svg viewBox="0 0 440 520" className="h-auto w-full max-w-[440px]" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dde5da" />
          <stop offset="1" stopColor="#b5c8b9" />
        </linearGradient>
      </defs>
      <path d="M0 520V220a220 220 0 0 1 440 0v300z" fill="url(#sky)" />
      <circle cx="342" cy="110" r="38" fill="#e6ece3" />
      <rect y="410" width="440" height="110" fill="#6c8670" />
      <rect y="410" width="440" height="14" fill="#7c957f" />
      <rect x="64" y="290" width="270" height="130" fill="#f4eee0" />
      <rect x="80" y="302" width="112" height="90" fill="#eee3c6" />
      <rect x="206" y="302" width="108" height="90" fill="#f0e8d0" />
      <rect x="130" y="204" width="240" height="100" fill="#14372e" />
      <rect x="144" y="218" width="98" height="62" fill="#ddd3b5" />
      <rect x="258" y="218" width="98" height="62" fill="#8d947c" />
      <rect x="52" y="282" width="280" height="12" fill="#14372e" />
      <circle cx="354" cy="308" r="34" fill="#3e6b52" />
      <rect x="351" y="330" width="6" height="94" fill="#2a4a3a" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("login");
  const [role, setRole] = useState<Role>("user");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    createClient()
      .from("listings")
      .select("listing_photos(image_url,position)")
      .eq("status", "available")
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data }: any) => {
        const urls = (data ?? []).map((x: any) => [...(x.listing_photos ?? [])].sort((a: any, b: any) => a.position - b.position)[0]?.image_url).filter(Boolean).slice(0, 5);
        
        setPhotos(urls);
      });
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "register") setTab("register");
  }, []);

  useEffect(() => {
    if (photos.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % photos.length), 5000);
    return () => clearInterval(t);
  }, [photos]);

  function fail(msg: string) {
    setIsError(true);
    setMessage(msg);
    setLoading(false);
  }

  async function signInGoogle() {
    try { localStorage.setItem("abode-google-role", role); } catch {}
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (error) fail(error.message);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    const supabase = createClient();

    if (tab === "login") {
      if (!email.includes("@")) return fail("Enter the email address you registered with.");
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) return fail(error.message);
      const { data: u } = await supabase.auth.getUser();
      const { data: prof } = await supabase.from("profiles").select("role").eq("id", u.user!.id).single();
      await refreshMe();
      router.push(prof?.role === "agent" ? "/dashboard" : "/browse");
      return;
    }

    const pwOk = password.length >= 8 && /\d/.test(password) && /[A-Z]/.test(password);
    if (!pwOk) return fail("Your password is too weak. Use at least 8 characters, with one number and one uppercase letter.");

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${siteUrl()}/login`,
        data: { full_name: fullName.trim(), phone, role, terms_accepted_at: new Date().toISOString() },
      },
    });
    const taken = "This email is already registered. Try logging in, or reset your password.";
    if (error) {
      const m = error.message.toLowerCase();
      return fail(
        error.code === "user_already_exists" || m.includes("already registered") ? taken
        : error.code === "weak_password" || m.includes("password") ? "Your password is too weak. Use at least 8 characters, with one number and one uppercase letter."
        : m.includes("rate limit") ? "Too many attempts right now. Please wait a few minutes and try again."
        : error.message
      );
    }
    if (data.user && data.user.identities && data.user.identities.length === 0) return fail(taken);
    router.push(`/check-email?email=${encodeURIComponent(email.trim())}`);
  }

  const isLogin = tab === "login";

  return (
    <div className={`${serif.variable} fixed inset-0 z-50 grid overflow-auto bg-[#f3ede0] text-[#14372e] lg:grid-cols-2`}>
      {/* left panel */}
      <aside className="hidden flex-col justify-between bg-[#14382f] px-20 py-16 lg:flex">
        <div className="font-[family-name:var(--font-serif)] text-[26px] tracking-[0.38em] text-[#f3ede0]">
          ABODE <sup className="ml-1 align-super text-[10px] tracking-[0.2em] text-[#8fb09a]">NG</sup>
        </div>
        <div className="flex justify-center">
          {photos.length ? (
            <div className="relative aspect-[4/5] w-full max-w-[440px] overflow-hidden rounded-t-[999px]">
              {photos.map((u, i) => (
                <img key={u} src={u} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === idx ? "opacity-100" : "opacity-0"}`} />
              ))}
            </div>
          ) : (
            <House />
          )}
        </div>
        <div>
          <p className="font-[family-name:var(--font-serif)] text-[44px] leading-[1.1] text-[#f3ede0]">
            Live better, in a home you can <em className="text-[#9cb8a3]">trust.</em>
          </p>
          <p className="mt-4 text-[14px] uppercase tracking-[0.1em] text-[#9cb8a3]">
            Verified agents · Honest pricing · Across Nigeria
          </p>
        </div>
      </aside>

      {/* right panel */}
      <main className="relative px-6 py-10 sm:px-12 lg:px-[150px] lg:py-[52px]">
        <Link href="/" className="absolute right-6 top-8 hidden text-[14px] lg:block text-[#5f6f64] hover:text-[#14372e] sm:right-12 lg:right-[150px]">
          ← Back to home
        </Link>

        <div className="mx-auto max-w-[540px] lg:mt-0 lg:max-w-none">
          <Link href="/" className="mb-10 flex items-center justify-between lg:hidden">
            <span className="font-[family-name:var(--font-serif)] text-[22px] tracking-[0.38em]">ABODE<sup className="ml-1 align-super text-[9px] tracking-[0.2em] text-[#3e6b52]">NG</sup></span>
            <span className="text-[13px] text-[#5f6f64]">← Home</span>
          </Link>
          <div className="flex gap-10 border-b border-[#ddd6c4]">
            {(["login", "register"] as const).map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setMessage(""); }}
                className={`-mb-px pb-3 text-[14px] uppercase tracking-[0.18em] ${
                  tab === t ? "border-b-2 border-[#14372e] text-[#14372e]" : "text-[#5f6f64]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <h1 className="mt-8 font-[family-name:var(--font-serif)] text-[40px] leading-none sm:mt-12 sm:text-[52px]">
            {isLogin ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mb-8 mt-5 text-[16px] text-[#5f6f64]">
            {isLogin ? "Log in to your Abode NG account." : "Find a home, or list one. It takes a minute."}
          </p>

          <form onSubmit={submit} className="space-y-5">
            {!isLogin && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  {(["user", "agent"] as const).map((r) => (
                    <button
                      type="button"
                      key={r}
                      onClick={() => setRole(r)}
                      className={`rounded-[3px] border px-5 py-4 text-left ${
                        role === r ? "border-2 border-[#14372e] bg-[#faf7ef]" : "border-[#e1dbca] bg-[#faf7ef]"
                      }`}
                    >
                      <span className="block font-[family-name:var(--font-serif)] text-[19px]">
                        {r === "user" ? "I'm looking for a home" : "I'm an agent"}
                      </span>
                      <span className="mt-1 block text-[12px] text-[#5f6f64]">
                        {r === "user" ? "Save homes, message agents" : "List properties, get verified"}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={label} htmlFor="name">Full name</label>
                    <input id="name" className={field} placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </div>
                  <div>
                    <label className={label} htmlFor="phone">Phone number</label>
                    <input id="phone" className={field} type="tel" placeholder="+234" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className={label} htmlFor="email">{isLogin ? "Email or phone" : "Email address"}</label>
              <input
                id="email"
                className={field}
                type={isLogin ? "text" : "email"}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className={label} htmlFor="password">Password</label>
              <div className="relative">
                <input
                  id="password"
                  className={`${field} pr-20`}
                  type={show ? "text" : "password"}
                  placeholder={isLogin ? "Your password" : "At least 8 characters"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-[12px] uppercase tracking-[0.14em] text-[#5f6f64]"
                >
                  {show ? "Hide" : "Show"}
                </button>
              </div>
              {!isLogin && (
                <p className="mt-2 text-[12px] text-[#5f6f64]">Include one number and one uppercase letter.</p>
              )}
            </div>

            {isLogin && (
              <div className="flex items-center justify-between text-[14px]">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-[#14372e]" />
                  Remember me
                </label>
                <Link href="/forgot-password" className="border-b border-[#14372e]">Forgot password?</Link>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-16 w-full rounded-[3px] bg-[#14372e] text-[14px] uppercase tracking-[0.2em] text-[#f3ede0] disabled:opacity-60"
            >
              {loading ? "Please wait…" : isLogin ? "Log in →" : "Create account →"}
            </button>

            {message && (
              <p role="alert" className={`text-[14px] ${isError ? "text-[#b3261e]" : "text-[#3e6b52]"}`}>{message}</p>
            )}

            <div className="flex items-center gap-5 text-[12px] uppercase tracking-[0.18em] text-[#5f6f64]">
              <span className="h-px flex-1 bg-[#ddd6c4]" />or<span className="h-px flex-1 bg-[#ddd6c4]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button type="button" onClick={signInGoogle} className={ghostBtn}>
                <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
                Continue with Google
              </button>
              <button
                type="button"
                onClick={() => { setIsError(false); setMessage("Apple sign-in is coming soon."); }}
                className={ghostBtn}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.5 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.200-.8-1.600 0-3.100 1-4 2.400-1.700 3-.4 7.300 1.200 9.700.8 1.200 1.800 2.500 3 2.400 1.200 0 1.700-.8 3.100-.8 1.500 0 1.900.8 3.200.8 1.300 0 2.100-1.200 2.900-2.400.9-1.400 1.300-2.700 1.300-2.800-.1 0-2.400-1-2.400-3.900zM14 5.500c.7-.8 1.100-1.900 1-3-1 0-2.100.7-2.800 1.500-.6.700-1.200 1.800-1 2.900 1.100.1 2.100-.6 2.800-1.400z"/></svg>
                Continue with Apple
              </button>
            </div>
          </form>

          <p className="mt-8 text-center text-[15px] text-[#5f6f64]">
            {isLogin ? "New to Abode NG? " : "Already have an account? "}
            <button
              onClick={() => { setTab(isLogin ? "register" : "login"); setMessage(""); }}
              className="border-b border-[#14372e] font-medium text-[#14372e]"
            >
              {isLogin ? "Create an account" : "Log in"}
            </button>
          </p>

          {!isLogin && (
            <p className="mt-4 text-center text-[12px] text-[#5f6f64]">
              By creating an account you agree to our{" "}
              <Link href="/terms" target="_blank" className="border-b border-[#14372e] text-[#14372e]">Terms</Link> and{" "}
              <Link href="/privacy" target="_blank" className="border-b border-[#14372e] text-[#14372e]">Privacy Policy</Link>.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
