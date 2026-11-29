"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Great_Vibes } from "next/font/google";
import { createClient } from "@/lib/supabase/client";
import { refreshMe } from "@/lib/useMe";
import {
  User, Mail, Phone, Lock, Eye, EyeOff, MapPin, Tag, ShieldCheck, ArrowRight,
} from "lucide-react";

const script = Great_Vibes({ subsets: ["latin"], weight: "400" });

type Tab = "login" | "register";
type Role = "user" | "agent";

const wrap = "flex h-14 items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4";
const input = "w-full bg-transparent text-white outline-none placeholder:text-white/50";
const mask = "linear-gradient(to right, transparent, black 25%, black 75%, transparent)";

export default function Home() {
  const [tab, setTab] = useState<Tab>("login");
  useEffect(() => { if (new URLSearchParams(window.location.search).get("tab") === "register") setTab("register"); }, []);
  const router = useRouter();
  const [role, setRole] = useState<Role>("user");
  const [firstName, setFirstName] = useState("");
  const [surname, setSurname] = useState("");
  const fullName = `${firstName.trim()} ${surname.trim()}`.trim();
  const [agreed, setAgreed] = useState(false);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function signInGoogle() {
    try { localStorage.setItem("abode-google-role", role); } catch {}
    const { error } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/` } });
    if (error) { setIsError(true); setMessage(error.message); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    const supabase = createClient();

    if (tab === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setIsError(!!error);
      if (error) {
        setMessage(error.message);
      } else {
        const { data: u } = await supabase.auth.getUser();
        const { data: prof } = await supabase.from("profiles").select("role").eq("id", u.user!.id).single();
        await refreshMe();
        router.push(prof?.role === "agent" ? "/dashboard" : "/browse");
        return;
      }
    } else {
      if (!agreed) {
        setIsError(true);
        setMessage("Please agree to the Terms of Service and Privacy Policy to continue.");
        setLoading(false);
        return;
      }
      const pwOk = password.length >= 8 && /\d/.test(password) && /[A-Z]/.test(password);
      if (!pwOk) {
        setIsError(true);
        setMessage("Your password is too weak. Use at least 8 characters, with one number and one uppercase letter.");
        setLoading(false);
        return;
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName, phone, role, terms_accepted_at: new Date().toISOString() } },
      });
      const taken = "This email is already registered. Try logging in, or reset your password.";
      if (error) {
        const m = error.message.toLowerCase();
        setIsError(true);
        setMessage(
          error.code === "user_already_exists" || m.includes("already registered") ? taken
          : error.code === "weak_password" || m.includes("password") ? "Your password is too weak. Use at least 8 characters, with one number and one uppercase letter."
          : m.includes("rate limit") ? "Too many attempts right now. Please wait a few minutes and try again."
          : error.message
        );
        setLoading(false);
        return;
      }
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setIsError(true);
        setMessage(taken);
        setLoading(false);
        return;
      }
      router.push(`/check-email?email=${encodeURIComponent(email.trim())}`);
      return;
    }
    setLoading(false);
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#04100f] text-white">
      {/* glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 50% at 15% 100%, rgba(25,245,192,0.25), transparent), radial-gradient(50% 40% at 85% 0%, rgba(25,245,192,0.18), transparent)",
        }}
      />

      {/* house image */}
      <div className="absolute inset-0 opacity-30 lg:left-[18%] lg:w-[62%] lg:opacity-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/house.png"
          alt=""
          className="h-full w-full object-cover"
          style={{ maskImage: mask, WebkitMaskImage: mask }}
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 pb-16">
        {/* nav */}
        <nav className="flex items-center justify-between py-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Abode NG" className="h-12 w-auto" />
          <div className="hidden gap-8 text-sm lg:flex">
            <a className="border-b-2 border-[#19f5c0] pb-1 text-[#19f5c0]" href="#">Home</a>
            <a className="text-white/80 hover:text-white" href="#">Browse Homes</a>
            <a className="text-white/80 hover:text-white" href="#">About</a>
            <a className="text-white/80 hover:text-white" href="#">Help</a>
            <a className="text-white/80 hover:text-white" href="#">Contact</a>
          </div>
          <div className="flex gap-3 text-sm">
            <button onClick={() => setTab("login")} className="rounded-lg border border-white/30 px-5 py-2 hover:bg-white/10">Login</button>
            <button onClick={() => setTab("register")} className="rounded-lg bg-[#19f5c0] px-5 py-2 font-semibold text-black">Register</button>
          </div>
        </nav>

        <div className="mt-8 grid items-center gap-10 lg:mt-16 lg:grid-cols-[1.1fr_0.9fr]">
          {/* hero text */}
          <section>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#19f5c0]/40 px-4 py-2 text-sm">
              <MapPin size={16} className="text-[#19f5c0]" /> Nigeria • Beyond
            </div>
            <h1 className="text-5xl font-extrabold leading-[1.05] sm:text-6xl lg:text-7xl">
              Find Your<br />Next Home<br />with <span className="text-[#19f5c0]">Abode NG</span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-white/70">
              Discover amazing homes in your preferred location, at the best prices.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {[
                { i: MapPin, t: "Search by Location" },
                { i: Tag, t: "Filter by Price & More" },
                { i: ShieldCheck, t: "Trusted Listings" },
              ].map(({ i: Icon, t }) => (
                <div key={t} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
                  <Icon size={22} className="text-[#19f5c0]" /> {t}
                </div>
              ))}
            </div>
            <p className={`mt-10 text-5xl text-white/90 ${script.className}`}>
              Live Better. Live <span className="text-[#19f5c0]">Abode.</span>
            </p>
          </section>

          {/* auth card */}
          <section className="rounded-3xl border border-white/15 bg-white/5 p-6 backdrop-blur-xl sm:p-8">
            <div className="mb-6 grid grid-cols-2 border-b border-white/10 text-center text-lg font-semibold">
              {(["login", "register"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => { setTab(t); setMessage(""); }}
                  className={`pb-3 capitalize ${tab === t ? "border-b-2 border-[#19f5c0] text-white" : "text-white/40"}`}
                >
                  {t}
                </button>
              ))}
            </div>

            <h2 className="text-3xl font-bold">{tab === "login" ? "Welcome Back" : "Join Abode NG"}</h2>
            <p className="mb-5 mt-1 text-white/60">
              {tab === "login" ? "Log in to your Abode NG account" : "Create your Abode NG account"}
            </p>

            <form onSubmit={submit} className="space-y-3">
              {tab === "register" && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {(["user", "agent"] as const).map((r) => (
                      <button
                        type="button"
                        key={r}
                        onClick={() => setRole(r)}
                        className={`rounded-xl border px-3 py-3 text-sm ${
                          role === r ? "border-[#19f5c0] bg-[#19f5c0]/15 text-[#19f5c0]" : "border-white/10 text-white/70"
                        }`}
                      >
                        {r === "user" ? "I'm looking for a home" : "I'm an agent"}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={wrap}><input className={input} placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required /></label>
                    <label className={wrap}><input className={input} placeholder="Surname" value={surname} onChange={(e) => setSurname(e.target.value)} required /></label>
                  </div>
                </>
              )}

              <label className={wrap}>
                <Mail size={20} className="text-white/70" />
                <input className={input} type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </label>

              {tab === "register" && (
                <label className={wrap}>
                  <Phone size={20} className="text-white/70" />
                  <input className={input} type="tel" placeholder="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                </label>
              )}

              <label className={wrap}>
                <Lock size={20} className="text-white/70" />
                <input className={input} type={show ? "text" : "password"} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={tab === "register" ? 8 : undefined} required />
                <button type="button" onClick={() => setShow(!show)} className="text-white/60">
                  {show ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </label>
              {tab === "register" && password.length > 0 && (
                <ul className="space-y-1 pl-1 text-sm">
                  {([
                    [password.length >= 8, "At least 8 characters"],
                    [/\d/.test(password), "One number"],
                    [/[A-Z]/.test(password), "One uppercase letter"],
                  ] as [boolean, string][]).map(([ok, t]) => (
                    <li key={t} className={ok ? "text-[#19f5c0]" : "text-white/50"}>{ok ? "✓" : "○"} {t}</li>
                  ))}
                </ul>
              )}

              {tab === "login" && (
                <div className="text-right text-sm"><Link href="/forgot-password" className="text-[#19f5c0]">Forgot password?</Link></div>
              )}
              {tab === "register" && (
                <label className="flex items-start gap-3 text-sm text-white/70">
                  <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 h-4 w-4 accent-[#19f5c0]" />
                  <span>I agree to the <Link href="/terms" target="_blank" className="text-[#19f5c0]">Terms of Service</Link> and <Link href="/privacy" target="_blank" className="text-[#19f5c0]">Privacy Policy</Link>.</span>
                </label>
              )}
              <button
                type="submit"
                disabled={loading}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#19f5c0] text-lg font-semibold text-black disabled:opacity-60"
              >
                {loading ? "Please wait..." : tab === "login" ? "Login" : "Create account"}
                {!loading && <ArrowRight size={20} />}
              </button>

              <div className="flex items-center gap-3 text-sm text-white/40"><span className="h-px flex-1 bg-white/10" />or<span className="h-px flex-1 bg-white/10" /></div>
              <button type="button" onClick={signInGoogle} className="flex h-14 w-full items-center justify-center gap-3 rounded-xl border border-white/20 font-semibold hover:bg-white/10">
                <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
                Continue with Google
              </button>

              {message && (
                <p className={`text-sm ${isError ? "text-red-400" : "text-[#19f5c0]"}`}>{message}</p>
              )}
            </form>

            <p className="mt-5 text-center text-sm text-white/70">
              {tab === "login" ? "Don't have an account? " : "Already have an account? "}
              <button onClick={() => { setTab(tab === "login" ? "register" : "login"); setMessage(""); }} className="text-[#19f5c0]">
                {tab === "login" ? "Create an account" : "Login"}
              </button>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
