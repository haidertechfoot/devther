"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { authClient } from "@/shared/auth/auth-client";
import { cn } from "@/shared/lib/utils";
import { BrandLogo } from "@/shared/ui/brand-logo";

function safeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/feed";
  }
  return raw;
}

export function AuthView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "login";
  const redirectParam = searchParams.get("redirect");
  const redirectTarget = safeRedirectPath(redirectParam);

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [testRole, setTestRole] = useState("MEMBER");
  const [testRoleKey, setTestRoleKey] = useState("");

  const elevatedTestRoles = new Set([
    "SUPER_ADMIN",
    "PLATFORM_ADMIN",
    "COMMUNITY_MOD",
    "ORG_ADMIN",
    "UNI_ADMIN",
    "MENTOR",
    "RECRUITER",
  ]);

  const isSignUp = mode === "signup";

  const switchMode = (nextMode: "login" | "signup") => {
    setMode(nextMode);
    setError(null);
    setNotice(null);
    const params = new URLSearchParams();
    if (nextMode === "signup") params.set("mode", "signup");
    if (redirectParam) params.set("redirect", redirectParam);
    const qs = params.toString();
    router.replace(qs ? `/auth?${qs}` : "/auth", { scroll: false });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    try {
      if (isSignUp) {
        const displayName = name.trim() || email.split("@")[0] || "Builder";
        const { error: signUpError } = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: displayName,
        });
        if (signUpError) {
          setError(signUpError.message || "Could not create your account.");
          setLoading(false);
          return;
        }
        const dest = redirectParam
          ? `/onboarding?redirect=${encodeURIComponent(redirectTarget)}`
          : "/onboarding";
        router.push(dest);
        router.refresh();
      } else {
        const { error: signInError } = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message || "Invalid email or password.");
          setLoading(false);
          return;
        }
        router.push(redirectTarget);
        router.refresh();
      }

      if (testRole !== "MEMBER") {
        const roleResponse = await fetch("/api/v1/testing-role", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roleName: testRole, testRoleKey }),
        });
        const roleJson = await roleResponse.json();
        if (!roleResponse.ok) {
          setError(roleJson.error?.message || "Invalid administration key. Contact administration for testing access.");
          setLoading(false);
          return;
        }
      }

      if (
        isSignUp &&
        elevatedTestRoles.has(testRole) &&
        testRoleKey !== "echo!123@@@"
      ) {
        setError("Invalid administration key. Contact administration for testing access.");
        setLoading(false);
        return;
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed. Please try again.");
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError(null);
    setNotice(null);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: redirectTarget,
      });
      if (res?.error) {
        setNotice(
          "Google OAuth is not configured on this environment yet. Use email & password below."
        );
      }
    } catch {
      setNotice(
        "Google OAuth is not configured on this environment yet. Use email & password below."
      );
    }
  };

  const loginSubtitle =
    redirectParam === "/chat" || redirectParam === "/messages"
      ? "Sign in to open your messages and peer chats."
      : "Pick up where you left off.";

  return (
    <div className="min-h-screen bg-[#0c1320] text-[#edf2f7]">
      <div className="mx-auto min-h-screen w-full max-w-[1440px]">
        {/* Compact reference-style auth experience */}
        <div className="ink-block hidden" />

        {/* Right Auth Card Column */}
        <div className="relative flex min-h-screen flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
          <Link href="/" className="mb-6 animate-fade-up">
            <BrandLogo size={32} />
          </Link>

          <div
            data-slot="card"
            className="rounded-2xl border border-[#263247] bg-[#111827] text-[#edf2f7] relative w-full max-w-[560px] p-6 sm:p-8 space-y-5 animate-fade-up shadow-2xl shadow-black/20"
          >
            {/* Segmented Mode Toggle */}
            <div className="grid grid-cols-2 rounded-lg border border-border/60 bg-muted/40 p-1 text-sm">
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={cn(
                  "py-1.5 rounded-md border transition-colors cursor-pointer",
                  isSignUp
                    ? "border-border bg-background font-medium text-foreground"
                    : "border-transparent text-foreground/75 hover:text-foreground"
                )}
              >
                Sign up
              </button>
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={cn(
                  "py-1.5 rounded-md border transition-colors cursor-pointer",
                  !isSignUp
                    ? "border-border bg-background font-medium text-foreground"
                    : "border-transparent text-foreground/75 hover:text-foreground"
                )}
              >
                Log in
              </button>
            </div>

            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {isSignUp ? "Create your account." : "Welcome back."}
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                {isSignUp
                  ? "Join the global student-to-industry ecosystem."
                  : loginSubtitle}
              </p>
            </div>

            {/* Social OAuth */}
            <div className="space-y-1.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleAuth}
                className="w-full h-10"
              >
                <svg className="size-4 mr-1" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M21.35 11.1H12v3.2h5.35c-.23 1.4-1.6 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.85 3.95 14.65 3 12 3 6.95 3 2.9 7.05 2.9 12.1S6.95 21.2 12 21.2c6.93 0 9.4-4.85 9.4-7.4 0-.5-.05-.85-.05-1.2z"
                    fill="currentColor"
                  />
                </svg>
                Continue with Google
              </Button>
              <p className="text-[11px] text-muted-foreground/80 text-center">
                We only ever access your name and email, nothing else.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <div className="h-px flex-1 bg-border" />
              or with email
              <div className="h-px flex-1 bg-border" />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
              >
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="rounded-lg border border-border bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
                {notice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {isSignUp && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="name"
                    className="text-sm font-medium leading-none"
                  >
                    Full name
                  </label>
                  <Input
                    id="name"
                    type="text"
                    required
                    placeholder="Ada Lovelace"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="text-sm font-medium leading-none"
                >
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="you@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="text-sm font-medium leading-none"
                >
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    placeholder="at least 8 characters"
                    className="pr-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-0 top-0 h-full px-3 grid place-items-center text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() =>
                      setNotice(
                        "Enter your email above or contact support@devther.dev to reset your password."
                      )
                    }
                    className="text-[11px] text-muted-foreground hover:text-primary underline underline-offset-2 cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              {isSignUp && (
                <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 space-y-1.5">
                  <label htmlFor="test-role" className="text-xs font-semibold">
                    Select role
                  </label>
                  <select
                    id="test-role"
                    value={testRole}
                    onChange={(event) => setTestRole(event.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="MEMBER">Member</option>
                    <option value="STUDENT">Student</option>
                    <option value="GRADUATE">Graduate</option>
                    <option value="PROFESSIONAL">Professional</option>
                    <option value="MENTOR">Mentor</option>
                    <option value="RECRUITER">Recruiter</option>
                    <option value="COMMUNITY_MOD">Community Admin / Moderator</option>
                    <option value="ORG_ADMIN">Organization Admin</option>
                    <option value="UNI_ADMIN">University Admin</option>
                    <option value="PLATFORM_ADMIN">Platform Admin</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </select>
                  <p className="text-[11px] text-muted-foreground">
                    Testing mode: this role is assigned immediately.
                  </p>
                </div>
              )}

              {isSignUp && elevatedTestRoles.has(testRole) && (
                <div className="space-y-1.5 pt-1">
                  <label htmlFor="test-role-key" className="text-xs font-semibold">
                    Administration key
                  </label>
                  <Input
                    id="test-role-key"
                    type="password"
                    required
                    placeholder="Enter administration key"
                    value={testRoleKey}
                    onChange={(event) => setTestRoleKey(event.target.value)}
                    disabled={loading}
                  />
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11"
              >
                {loading && <Loader2 className="size-4 animate-spin" />}
                {isSignUp ? "Create my account" : "Log in"}
              </Button>
            </form>

            <p className="text-[11px] text-muted-foreground/80 text-center leading-relaxed pt-1 border-t border-border/40">
              By continuing you agree to our{" "}
              <Link
                href="/terms"
                className="hover:text-foreground underline underline-offset-2"
              >
                terms
              </Link>
              ,{" "}
              <Link
                href="/privacy"
                className="hover:text-foreground underline underline-offset-2"
              >
                privacy policy
              </Link>{" "}
              and{" "}
              <Link
                href="/about"
                className="hover:text-foreground underline underline-offset-2"
              >
                community guidelines
              </Link>
              . Real humans only.
            </p>
          </div>

          <p className="mt-5 text-xs text-muted-foreground text-center">
            You can browse everything without an account.{" "}
            <Link
              href="/communities"
              className="underline underline-offset-2 hover:text-foreground"
            >
              Browse communities
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
