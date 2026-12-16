import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Loader2, Eye, EyeOff, ArrowRight, ChevronRight } from "lucide-react";
import GoogleIcon from "@/components/GoogleIcon";
import AppleIcon from "@/components/AppleIcon";
import AuthShell from "@/components/auth/AuthShell";
import { useAuth } from "@/lib/AuthContext";
import { safeReturnTo } from "@/lib/authReturnTo";

export default function Login() {
  const { enterGuest } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const ios =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setIsIOS(ios);
  }, []);

  const returnTo = safeReturnTo();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      localStorage.removeItem("ukart_guest");
      await base44.auth.loginViaEmailPassword(email, password);
      window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = () => {
    localStorage.removeItem("ukart_guest");
    try {
      base44.auth.loginWithProvider("google", returnTo);
    } catch (err) {
      setError(
        err?.message ||
          "Google sign-in could not start. Please try again or use email login."
      );
    }
  };

  const handleApple = () => {
    localStorage.removeItem("ukart_guest");
    base44.auth.loginWithProvider("apple", returnTo);
  };

  const handleGuest = () => {
    enterGuest();
    navigate("/");
  };
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Fresh groceries are just a few taps away."
    >
      {error && (
        <div className="mb-5 p-3 rounded-2xl bg-red-50 text-red-600 text-xs font-medium text-center">
          {error}
        </div>
      )}

      {/* Minimalist Bottom-Underline Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 bg-transparent border-0 border-b border-gray-200 focus:border-[#1B7A43] focus:outline-none text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
            required
          />
        </div>

        <div>
          <div className="relative">
            <input
              type={showPwd ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-11 pr-9 bg-transparent border-0 border-b border-gray-200 focus:border-[#1B7A43] focus:outline-none text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
              required
            />
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
              aria-label="Toggle password"
            >
              {showPwd ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
          <div className="flex justify-end mt-2">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#1B7A43] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
        </div>

        {/* Pill Primary Action Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(27,122,67,0.24)] active:scale-[0.98] transition-all mt-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Logging in...
            </>
          ) : (
            <>
              Log In <ArrowRight className="w-4 h-4 stroke-[2.2]" />
            </>
          )}
        </button>
      </form>

      {/* Subtle Divider */}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-100" />
        </div>
        <div className="relative flex justify-center text-[11px]">
          <span className="bg-white px-3 text-gray-400 font-medium">or</span>
        </div>
      </div>

      {/* Social Pill Buttons */}
      <div className="space-y-2.5">
        {isIOS && (
          <button
            type="button"
            onClick={handleApple}
            className="w-full h-11 rounded-full bg-[#F4F7F5] hover:bg-gray-200/70 text-gray-800 text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <AppleIcon className="w-4 h-4" />
            Continue with Apple
          </button>
        )}
        <button
          type="button"
          onClick={handleGoogle}
          className="w-full h-11 rounded-full bg-[#F4F7F5] hover:bg-gray-200/70 text-gray-800 text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
        >
          <GoogleIcon className="w-4 h-4" />
          Continue with Google
        </button>
      </div>

      {/* Bottom Links */}
      <p className="text-center text-xs text-gray-500 mt-7">
        Don&apos;t have an account?{" "}
        <Link
          to={`/register?returnTo=${encodeURIComponent(returnTo)}`}
          className="text-[#1B7A43] font-bold hover:underline"
        >
          Create Account
        </Link>
      </p>

      <button
        type="button"
        onClick={handleGuest}
        className="w-full mt-3.5 flex items-center justify-center gap-1 text-xs font-semibold text-gray-400 hover:text-[#1B7A43] transition-colors"
      >
        Continue as Guest <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </AuthShell>
  );
}
