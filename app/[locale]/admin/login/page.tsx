"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/i18n/routing";
import { Lock, Mail, Loader2, ShieldCheck } from "lucide-react";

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
      email: email.trim(),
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
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-10 bg-[#FAF9F6]">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-[#E8E2D5] overflow-hidden">
        <div className="bg-[#133B4A] p-8 text-center text-white border-b border-[#C59B3B]/30">
          <div className="w-16 h-16 rounded-2xl bg-[#FAF9F6] border border-[#C59B3B]/50 flex items-center justify-center mx-auto mb-3.5 shadow-sm p-2">
            <img
              src="/icon.png"
              alt="Ramess Tours Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-xl font-extrabold tracking-wide">
            RAMESS <span className="text-[#C59B3B]">ADMIN</span>
          </h1>
          <p className="text-xs text-slate-200/80 mt-1">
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
              <label className="block text-xs font-bold text-[#133B4A] mb-1.5">
                Authenticator Code
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-[#C59B3B] absolute left-3.5 top-3" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456"
                  className="w-full pl-10 pr-4 py-2.5 text-sm tracking-widest border border-[#E2DBD0] rounded-xl focus:outline-none focus:border-[#133B4A]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#133B4A] hover:bg-[#C59B3B] text-white hover:text-[#133B4A] font-extrabold text-sm py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
              <label className="block text-xs font-bold text-[#133B4A] mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#C59B3B] absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="abanoub.abbady@gmail.com"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-[#E2DBD0] rounded-xl focus:outline-none focus:border-[#133B4A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#133B4A] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#C59B3B] absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-[#E2DBD0] rounded-xl focus:outline-none focus:border-[#133B4A]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#133B4A] hover:bg-[#C59B3B] text-white hover:text-[#133B4A] font-extrabold text-sm py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
