import React, { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Mail,
  Loader2,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import GoogleIcon from "@/components/GoogleIcon";
import AuthShell from "@/components/auth/AuthShell";
import { toast } from "@/components/ui/use-toast";
import { safeReturnTo } from "@/lib/authReturnTo";
import { isValidNigerianPhone } from "@/lib/phoneValidation";

export default function Register() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [resending, setResending] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState(null);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(300);
  const otpTimerRef = useRef(null);

  const returnTo = safeReturnTo();
  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
  const todayStr = new Date().toISOString().split("T")[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!firstName.trim()) {
      setError("Enter your first name");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (!agree) {
      setError("Please accept the Terms & Conditions and Privacy Policy");
      return;
    }
    if (phone && !isValidNigerianPhone(phone)) {
      setError("Enter a valid Nigerian phone number (e.g. 0803 123 4567)");
      return;
    }
    if (dateOfBirth) {
      const dob = new Date(dateOfBirth);
      if (isNaN(dob.getTime())) {
        setError("Enter a valid date of birth");
        return;
      }
      if (dob > new Date()) {
        setError("Date of birth cannot be in the future");
        return;
      }
    }
    setLoading(true);
    try {
      localStorage.removeItem("ukart_guest");
      const result = await base44.auth.register({
        email: email.trim(),
        password,
        full_name: fullName,
        phone,
        date_of_birth: dateOfBirth || "",
        referral_code: referralCode.trim(),
      });
      if (result?.needsVerification) {
        setOtpStep(true);
        setError("");
        setOtpExpiresAt(Date.now() + 5 * 60 * 1000);
        return;
      }
      try {
        await base44.auth.updateMe({
          phone,
          date_of_birth: dateOfBirth || undefined,
        });
      } catch {}
      try {
        if (dateOfBirth) {
          const me = await base44.auth.me();
          const existing = await base44.entities.CustomerDOB.filter(
            { customer_id: me.id },
            { limit: 1 }
          );
          if (existing.items && existing.items.length > 0) {
            await base44.entities.CustomerDOB.update(existing.items[0].id, {
              date_of_birth: dateOfBirth,
              customer_name: me.full_name,
            });
          } else {
            await base44.entities.CustomerDOB.create({
              customer_id: me.id,
              customer_email: me.email,
              customer_name: me.full_name,
              date_of_birth: dateOfBirth,
            });
          }
        }
      } catch {}
      try {
        const ref = localStorage.getItem("ukart_ref");
        if (ref) {
          await base44.functions.invoke("recordReferral", { referrerId: ref });
          localStorage.removeItem("ukart_ref");
        }
      } catch {}
      window.location.href = returnTo;
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    const code = otpCode.trim();
    if (!/^\d{6,8}$/.test(code)) {
      setError("Enter the verification code sent to your email.");
      return;
    }
    setLoading(true);
    try {
      const verified = await base44.auth.verifyOtp({ email: email.trim(), otpCode: code });
      if (!verified?.user) throw new Error("We couldn't verify that code. Please try again.");
      await base44.auth.updateMe({
        full_name: fullName,
        phone,
        date_of_birth: dateOfBirth || undefined,
      });
      if (dateOfBirth) {
        try {
          const me = await base44.auth.me();
          const existing = await base44.entities.CustomerDOB.filter(
            { customer_id: me.id },
            { limit: 1 }
          );
          if (existing.items && existing.items.length > 0) {
            await base44.entities.CustomerDOB.update(existing.items[0].id, {
              date_of_birth: dateOfBirth,
              customer_name: me.full_name,
            });
          } else {
            await base44.entities.CustomerDOB.create({
              customer_id: me.id,
              customer_email: me.email,
              customer_name: me.full_name,
              date_of_birth: dateOfBirth,
            });
          }
        } catch (dobError) {
          console.warn("Birthday profile setup skipped:", dobError?.message || dobError);
        }
      }
      try {
        const ref = localStorage.getItem("ukart_ref");
        if (ref) {
          await base44.functions.invoke("recordReferral", { referrerId: ref });
          localStorage.removeItem("ukart_ref");
        }
      } catch (refError) {
        console.warn("Referral recording skipped:", refError?.message || refError);
      }
      localStorage.removeItem("ukart_guest");
      window.location.href = returnTo;
    } catch (err) {
      const msg = err?.message || "";
      if (/expired|invalid|token/i.test(msg)) {
        setError('This code has expired or is invalid. Tap "Resend code" to get a new one.');
      } else {
        setError(msg || "Email verification failed. Check the code and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setResending(true);
    try {
      await base44.auth.resendOtp(email.trim());
      setOtpExpiresAt(Date.now() + 5 * 60 * 1000);
      setOtpSecondsLeft(300);
      toast({
        title: "New code sent",
        description: "Check your email for a fresh verification code. It expires in 5 minutes.",
      });
    } catch (err) {
      setError(err.message || "We couldn't resend the code. Please try again shortly.");
    } finally {
      setResending(false);
    }
  };

  const handleGoogle = () => {
    localStorage.removeItem("ukart_guest");
    try {
      base44.auth.loginWithProvider("google", returnTo);
    } catch (err) {
      setError(
        err?.message ||
          "Google sign-in could not start. Please try again or use email signup."
      );
    }
  };

  useEffect(() => {
    if (otpStep && otpExpiresAt) {
      const tick = () => {
        const remaining = Math.max(0, Math.round((otpExpiresAt - Date.now()) / 1000));
        setOtpSecondsLeft(remaining);
        if (remaining <= 0) {
          clearInterval(otpTimerRef.current);
          otpTimerRef.current = null;
        }
      };
      tick();
      otpTimerRef.current = setInterval(tick, 1000);
      return () => {
        if (otpTimerRef.current) {
          clearInterval(otpTimerRef.current);
          otpTimerRef.current = null;
        }
      };
    }
  }, [otpStep, otpExpiresAt]);

  const otpExpired = otpSecondsLeft <= 0;
  const otpTimeLabel = `${Math.floor(otpSecondsLeft / 60)}:${String(otpSecondsLeft % 60).padStart(2, "0")}`;

  return (
    <AuthShell
      showBack
      title={otpStep ? "Verify your email" : "Create account"}
      subtitle={
        otpStep
          ? `Enter the 8-digit code sent to ${email}`
          : "Let's get you shopping in minutes."
      }
    >
      {error && (
        <div className="mb-5 p-3 rounded-2xl bg-red-50 text-red-600 text-xs font-medium text-center">
          {error}
        </div>
      )}

      {otpStep ? (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div className="text-center space-y-1.5 mb-2">
            <div className="w-11 h-11 rounded-full bg-[#EBF6EF] text-[#1B7A43] flex items-center justify-center mx-auto">
              <Mail className="w-5 h-5" />
            </div>
            {otpExpired ? (
              <p className="text-xs text-red-600 font-semibold">
                Your code has expired. Tap &quot;Resend code&quot; below.
              </p>
            ) : (
              <p className="text-xs text-gray-500">
                Code expires in{" "}
                <span className="font-bold text-gray-900">{otpTimeLabel}</span>
              </p>
            )}
          </div>

          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            placeholder="00000000"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 8))}
            className="w-full h-14 bg-transparent border-0 border-b-2 border-gray-200 focus:border-[#1B7A43] focus:outline-none text-center text-2xl tracking-[0.3em] font-extrabold text-gray-900 transition-colors"
            required
          />

          <button
            type="submit"
            disabled={loading || otpCode.length < 6 || otpExpired}
            className="w-full h-12 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(27,122,67,0.24)] active:scale-[0.98] transition-all mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Verifying...
              </>
            ) : (
              "Verify email & continue"
            )}
          </button>

          <button
            type="button"
            onClick={handleResendOtp}
            disabled={resending || loading}
            className="w-full h-11 rounded-full bg-[#F4F7F5] hover:bg-gray-200/70 text-gray-800 text-xs font-bold transition-all"
          >
            {resending ? "Sending..." : "Resend code"}
          </button>

          <button
            type="button"
            className="w-full text-xs font-semibold text-gray-400 hover:text-[#1B7A43] pt-1"
            onClick={() => {
              setOtpStep(false);
              setOtpCode("");
              setError("");
            }}
          >
            Back to registration
          </button>
        </form>
      ) : (
        <>
          {/* Minimalist Bottom-Underline Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <input
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full h-11 bg-transparent border-0 border-b border-gray-200 focus:border-[#1B7A43] focus:outline-none text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
                required
              />
              <input
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full h-11 bg-transparent border-0 border-b border-gray-200 focus:border-[#1B7A43] focus:outline-none text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
                required
              />
            </div>

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 bg-transparent border-0 border-b border-gray-200 focus:border-[#1B7A43] focus:outline-none text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
              required
            />

            <input
              type="tel"
              placeholder="Phone number (e.g. 0803 123 4567)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 bg-transparent border-0 border-b border-gray-200 focus:border-[#1B7A43] focus:outline-none text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
            />

            <div>
              <div className="flex items-center justify-between border-b border-gray-200 focus-within:border-[#1B7A43] transition-colors h-11">
                <span className="text-xs text-gray-400 shrink-0">
                  Date of birth
                </span>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  max={todayStr}
                  className="bg-transparent border-0 focus:outline-none text-xs font-medium text-gray-700 text-right"
                />
              </div>
              <p className="text-[10.5px] text-gray-400 mt-1">
                Used to celebrate your birthday with a special Ukart reward.
              </p>
            </div>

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

            <input
              type="password"
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-11 bg-transparent border-0 border-b border-gray-200 focus:border-[#1B7A43] focus:outline-none text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
              required
            />

            <input
              placeholder="Referral code (optional)"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              className="w-full h-11 bg-transparent border-0 border-b border-gray-200 focus:border-[#1B7A43] focus:outline-none text-sm text-gray-900 placeholder:text-gray-400 transition-colors"
            />

            <div className="flex items-start gap-2.5 pt-2">
              <Checkbox
                id="terms"
                checked={agree}
                onCheckedChange={setAgree}
                className="mt-0.5 data-[state=checked]:bg-[#1B7A43] data-[state=checked]:border-[#1B7A43]"
              />
              <label
                htmlFor="terms"
                className="text-xs text-gray-500 leading-relaxed cursor-pointer"
              >
                I agree to the{" "}
                <Link
                  to="/terms"
                  className="text-[#1B7A43] font-semibold hover:underline"
                >
                  Terms &amp; Conditions
                </Link>{" "}
                and{" "}
                <Link
                  to="/privacy"
                  className="text-[#1B7A43] font-semibold hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-full bg-[#1B7A43] hover:bg-[#0F3D24] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(27,122,67,0.24)] active:scale-[0.98] transition-all mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create Account <ArrowRight className="w-4 h-4 stroke-[2.2]" />
                </>
              )}
            </button>
          </form>

          {/* Subtle Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-100" />
            </div>
            <div className="relative flex justify-center text-[11px]">
              <span className="bg-white px-3 text-gray-400 font-medium">or</span>
            </div>
          </div>

          {/* Google Pill Button */}
          <button
            type="button"
            onClick={handleGoogle}
            className="w-full h-11 rounded-full bg-[#F4F7F5] hover:bg-gray-200/70 text-gray-800 text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
          >
            <GoogleIcon className="w-4 h-4" />
            Continue with Google
          </button>

          <p className="text-center text-xs text-gray-500 mt-6">
            Already have an account?{" "}
            <Link
              to={`/login?returnTo=${encodeURIComponent(returnTo)}`}
              className="text-[#1B7A43] font-bold hover:underline"
            >
              Log in
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
