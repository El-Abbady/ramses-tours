"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/routing";
import { Lock, Mail, Compass, Loader2, ShieldCheck } from "lucide-react";

const ALLOWED_ADMINS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export default function AdminLoginPage() {
  const supabase = createClient();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setLoading(false);
      setError("Invalid email or password. Please check your credentials.");
      return;
    }

    const signedInEmail = (data.user?.email || email).trim().toLowerCase();
    if (ALLOWED_ADMINS.length > 0 && !ALLOWED_ADMINS.includes(signedInEmail)) {
      await supabase.auth.signOut();
      setLoading(false);
      setError("This account is not authorized to access the admin panel.");
      return;
    }

    const { data: assuranceData } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

    if (
      assuranceData?.currentLevel === "aal1" &&
      assuranceData?.nextLevel === "aal2"
    ) {
      const { data: factorsData } = await supabase.auth.mfa.listFactors();
      const totpFactor = factorsData?.totp?.[0];

      if (totpFactor) {
        const { data: challengeData, error: challengeError } =
          await supabase.auth.mfa.challenge({ factorId: totpFactor.id });

        setLoading(false);
        if (challengeError || !challengeData) {
          setError(
            "Could not start two-factor verification. Please try again.",
          );
          return;
        }

        setFactorId(totpFactor.id);
        setChallengeId(challengeData.id);
        return;
      }
    }

    setLoading(false);
    router.push("/admin");
    router.refresh();
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factorId || !challengeId) return;

    setLoading(true);
    setError("");

    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId,
      challengeId,
      code: mfaCode.trim(),
    });

    setLoading(false);

    if (verifyError) {
      setError("Invalid 6-digit authenticator code. Please try again.");
      return;
    }

    router.push("/admin");
    router.refresh();
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 bg-slate-100">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-950 p-8 text-center text-white">
          <div className="w-12 h-12 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center mx-auto mb-3">
            <Compass className="w-7 h-7 stroke-[2.5]" />
          </div>
          <h1 className="text-xl font-extrabold tracking-wide">
            RAMSES <span className="text-amber-400">ADMIN</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {challengeId
              ? "Enter the 6-digit code from your authenticator app"
              : "Sign in to manage tours & customer bookings"}
          </p>
        </div>

        {challengeId ? (
          <form onSubmit={handleMfaVerify} className="p-8 space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Authenticator Code
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456"
                  className="w-full pl-10 pr-4 py-2.5 text-sm tracking-widest border border-slate-300 rounded-xl focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-950 hover:bg-amber-500 text-white hover:text-slate-950 font-bold text-sm py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? "Verifying..." : "Verify & Continue"}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="p-8 space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@ramesstours.com"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-950 hover:bg-amber-500 text-white hover:text-slate-950 font-bold text-sm py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? "Signing in..." : "Access Dashboard"}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
