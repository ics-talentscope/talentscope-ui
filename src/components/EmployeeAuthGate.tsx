"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { LogOut, BookOpen, Sparkles, ShieldAlert, BarChart3, KeyRound, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CenteredPageLoading } from "@/components/ui/skeleton";
import { PasswordInput } from "@/components/ui/password-input";

const passwordInputClass =
  "w-full text-sm rounded-xl border-2 border-border bg-muted/40 px-4 py-2.5 text-foreground font-medium outline-none focus:border-indigo-500 transition-all";

const profileInputClass =
  "w-full text-sm rounded-xl border-2 border-border bg-muted/40 px-4 py-2.5 text-foreground font-medium outline-none focus:border-indigo-500 transition-all";

function EditProfileDialog({
  initialName,
  employeeId,
  onClose,
  onSaved,
}: {
  initialName: string;
  employeeId: string;
  onClose: () => void;
  onSaved: (profile: { employee_id: string; full_name: string }) => void;
}) {
  const [fullName, setFullName] = useState(initialName);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const name = fullName.trim();
    if (!name) {
      setError("Name is required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/employee/auth/profile", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${window.localStorage.getItem("employee_token") ?? ""}`,
        },
        body: JSON.stringify({ full_name: name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Failed to update profile.");
        return;
      }
      const nextName = data?.employee?.full_name || name;
      const nextId = data?.employee?.employee_id || employeeId;
      if (typeof data?.token === "string" && data.token) {
        window.localStorage.setItem("employee_token", data.token);
      }
      onSaved({ employee_id: nextId, full_name: nextName });
      onClose();
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
      <Card className="w-full max-w-md p-6 bg-card border border-border shadow-2xl rounded-3xl relative text-left">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground font-bold"
          aria-label="Close"
        >
          ✕
        </button>
        <div className="text-center mb-4">
          <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/10 text-primary">
            <UserRound className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-foreground">Edit profile</h2>
          <p className="text-xs text-muted-foreground mt-1">Update your display name. Employee ID is managed by HR.</p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/25 px-4 py-2.5 text-xs text-red-500 mb-4 font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-foreground mb-1.5">Name</label>
            <input
              required
              maxLength={120}
              autoComplete="name"
              className={profileInputClass}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5">Employee ID</label>
            <input readOnly className={profileInputClass + " opacity-70 cursor-not-allowed"} value={employeeId} />
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} disabled={submitting} className="flex-1 py-2.5 rounded-xl text-xs font-bold">
              Cancel
            </Button>
            <Button type="submit" disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-primary text-white font-bold">
              {submitting ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function requestCode() {
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/employee/auth/request-password-change-otp", {
        method: "POST",
        headers: { Authorization: `Bearer ${window.localStorage.getItem("employee_token") ?? ""}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Could not send a verification code.");
        return;
      }
      setOtpSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send a verification code.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    if (!otpSent || !/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit verification code sent to your registered email.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/employee/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${window.localStorage.getItem("employee_token") ?? ""}`,
        },
        body: JSON.stringify({ otp, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Failed to update password.");
        return;
      }
      setDone(true);
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
      <Card className="w-full max-w-md p-6 bg-card border border-border shadow-2xl rounded-3xl relative text-left">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-muted-foreground hover:text-foreground font-bold"
          aria-label="Close"
        >
          ✕
        </button>
        <div className="text-center mb-4">
          <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/10 text-primary">
            <KeyRound className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-foreground">Change password</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Verify your registered email, then use at least 8 characters with uppercase, lowercase, a number and a special character.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/25 px-4 py-2.5 text-xs text-red-500 mb-4 font-semibold">
            {error}
          </div>
        )}

        {done ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-2.5 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              Password updated. Use the new password next time you sign in.
            </div>
            <Button onClick={onClose} className="w-full py-2.5 rounded-xl bg-primary text-white font-bold">
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor="password-change-otp" className="block text-xs font-bold text-foreground">Email verification code</label>
                <Button type="button" size="sm" variant="outline" onClick={requestCode} disabled={submitting}>
                  {submitting ? "Sending…" : otpSent ? "Resend code" : "Send code"}
                </Button>
              </div>
              <input
                id="password-change-otp"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                className={passwordInputClass}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5">New password</label>
              <PasswordInput
                required
                autoComplete="new-password"
                className={passwordInputClass}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5">Confirm new password</label>
              <PasswordInput
                required
                autoComplete="new-password"
                className={passwordInputClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={onClose} disabled={submitting} className="flex-1 py-2.5 rounded-xl text-xs font-bold">
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || !otpSent} className="flex-1 py-2.5 rounded-xl bg-primary text-white font-bold">
                {submitting ? "Saving..." : "Update password"}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

function employeeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) ?? "EP").toUpperCase();
}

function navLinkClass(isActive: boolean): string {
  return [
    "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm sm:px-3.5",
    isActive
      ? "bg-primary text-primary-foreground shadow-sm"
      : "text-muted-foreground hover:bg-background hover:text-foreground",
  ].join(" ");
}

export default function EmployeeAuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [assessmentOnly, setAssessmentOnly] = useState(false);
  const [employeeProfile, setEmployeeProfile] = useState<{
    employee_id: string;
    full_name: string;
  } | null>(null);

  const [isIdle, setIsIdle] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showEditProfile, setShowEditProfile] = useState(false);

  const isIdleRef = useRef(false);
  const resetTimerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isIdleRef.current = isIdle;
  }, [isIdle]);

  useEffect(() => {
    if (loading) return;
    const isLearn = pathname === "/employee/learn" || pathname.startsWith("/employee/learn/");

    if (assessmentOnly && isLearn) {
      router.replace("/employee/dashboard");
    }
  }, [pathname, loading, router, assessmentOnly]);

  useEffect(() => {
    const token = window.localStorage.getItem("employee_token");
    if (!token) {
      router.replace("/employee");
      return;
    }

    fetch("/api/employee/auth/validate", {
      credentials: "include",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) {
          window.localStorage.removeItem("employee_token");
          router.replace("/employee");
          return;
        }
        const data = await res.json();
        setAssessmentOnly(data?.employee?.assessment_only === true);
        setEmployeeProfile({
          employee_id: data?.employee?.employee_id ?? "",
          full_name: data?.employee?.full_name ?? "",
        });
        setLoading(false);
      })
      .catch(() => {
        window.localStorage.removeItem("employee_token");
        router.replace("/employee");
      });
  }, [router]);

  async function handleLogout(reason?: string) {
    window.localStorage.removeItem("employee_token");
    const reasonQuery =
      reason && typeof reason === "string" ? `?reason=${encodeURIComponent(reason)}` : "";
    const fallback =
      reason && typeof reason === "string"
        ? `/employee?reason=${encodeURIComponent(reason)}`
        : "/employee";
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(`/api/employee/auth/logout${reasonQuery}`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        signal: controller.signal,
      });
      const data = await res.json().catch(() => ({}));
      const microsoftLogoutUrl =
        typeof data?.microsoftLogoutUrl === "string" ? data.microsoftLogoutUrl.trim() : "";
      // End the Microsoft Entra session so the next Infinite Login asks for credentials.
      if (microsoftLogoutUrl) {
        window.location.replace(microsoftLogoutUrl);
        return;
      }
    } catch (error) {
      console.warn("Employee logout service was unavailable; returning to the portal home.", error);
    } finally {
      window.clearTimeout(timeout);
    }
    window.location.replace(fallback);
  }

  const employeeName =
    employeeProfile?.full_name?.trim() &&
    employeeProfile.full_name.trim() !== employeeProfile.employee_id
      ? employeeProfile.full_name.trim()
      : employeeProfile?.full_name?.trim() || employeeProfile?.employee_id || "Employee";

  const employeeId = employeeProfile?.employee_id?.trim() || "—";
  const initials = employeeInitials(employeeName);

  const isLearnActive =
    pathname === "/employee/learn" || pathname.startsWith("/employee/learn/");
  const isDashboardActive = pathname === "/employee/dashboard" || pathname.startsWith("/employee/tests/");

  const isOnLiveTest = pathname.startsWith("/employee/tests/");

  useEffect(() => {
    if (loading) return;
    // Do not idle-logout during a live assessment — reading questions can look idle
    // and would kick people out mid-exam (and conflict with proctoring).
    if (isOnLiveTest) {
      setIsIdle(false);
      setCountdown(30);
      return;
    }

    let idleTimer: any;

    const resetTimer = () => {
      if (isIdleRef.current) return;

      setIsIdle(false);
      setCountdown(30);
      clearTimeout(idleTimer);
      
      // Start 3 minute idle timeout (180,000 ms) — dashboard / learn only
      idleTimer = setTimeout(() => {
        setIsIdle(true);
      }, 180000);
    };

    resetTimerRef.current = resetTimer;

    const events = ["mousemove", "keydown", "click", "scroll"];
    events.forEach(event => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer();

    return () => {
      clearTimeout(idleTimer);
      events.forEach(event => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [loading, isOnLiveTest]);

  useEffect(() => {
    let countdownTimer: any;
    if (isIdle && !isOnLiveTest) {
      countdownTimer = setInterval(() => {
        setCountdown(prev => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => clearInterval(countdownTimer);
  }, [isIdle, isOnLiveTest]);

  useEffect(() => {
    if (isIdle && !isOnLiveTest && countdown <= 0) {
      handleLogout("inactivity");
    }
  }, [isIdle, isOnLiveTest, countdown]);

  if (loading) {
    return <CenteredPageLoading label="Verifying your portal access" />;
  }

  return (
    <div className="min-h-screen app-canvas text-foreground transition-colors duration-300">
      <header className="app-nav">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-[4.25rem] items-center justify-between gap-3">
            <Link href="/employee/dashboard" className="flex min-w-0 items-center gap-3 shrink-0">
              <div className="app-brand-mark h-10 w-10">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0 hidden sm:block">
                <p className="truncate text-sm font-bold tracking-tight text-foreground sm:text-[15px]">
                  TalentScope
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  Assessments, analytics & growth
                </p>
              </div>
            </Link>

            {employeeProfile && (
              <button
                type="button"
                onClick={() => setShowEditProfile(true)}
                title="Edit profile"
                className="hidden lg:flex min-w-0 max-w-xs xl:max-w-sm items-center gap-3 rounded-xl border border-border/80 bg-muted/40 px-3 py-2 text-left transition hover:border-primary/40 hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {initials}
                </div>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-semibold text-foreground">{employeeName}</p>
                  <p className="truncate text-[11px] font-medium text-muted-foreground">
                    Emp ID · <span className="font-semibold text-foreground/80">{employeeId}</span>
                  </p>
                </div>
              </button>
            )}

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <nav className="flex items-center gap-0.5 rounded-xl border border-border/80 bg-muted/50 p-1">
                {!assessmentOnly && (
                  <Link href="/employee/learn" className={navLinkClass(isLearnActive)}>
                    <BookOpen className="h-4 w-4 shrink-0" />
                    <span className="hidden sm:inline">Topics</span>
                  </Link>
                )}
                <Link href="/employee/dashboard" className={navLinkClass(isDashboardActive)}>
                  <BarChart3 className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">{assessmentOnly ? "Assessment" : "Analytics"}</span>
                </Link>
              </nav>

              {!isOnLiveTest && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 gap-1.5 rounded-xl px-2.5 text-muted-foreground hover:bg-background hover:text-foreground sm:px-3"
                  onClick={() => setShowChangePassword(true)}
                  title="Change password"
                >
                  <KeyRound className="h-4 w-4" />
                  <span className="hidden md:inline text-xs font-semibold">Change password</span>
                </Button>
              )}

              <Button
                variant="ghost"
                size="sm"
                className="h-9 gap-1.5 rounded-xl px-2.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:px-3"
                onClick={() => handleLogout()}
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline text-xs font-semibold">Logout</span>
              </Button>
            </div>
          </div>

          {employeeProfile && (
            <button
              type="button"
              onClick={() => setShowEditProfile(true)}
              title="Edit profile"
              className="lg:hidden flex w-full items-center gap-2.5 border-t border-border/70 px-1 py-2.5 text-left transition hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">{employeeName}</p>
                <p className="text-[11px] text-muted-foreground">
                  Emp ID · <span className="font-semibold text-foreground/80">{employeeId}</span>
                </p>
              </div>
            </button>
          )}
        </div>
      </header>
      <main>{children}</main>

      {showEditProfile && employeeProfile && (
        <EditProfileDialog
          initialName={employeeName}
          employeeId={employeeProfile.employee_id}
          onClose={() => setShowEditProfile(false)}
          onSaved={(profile) => {
            setEmployeeProfile(profile);
            router.refresh();
            window.location.reload();
          }}
        />
      )}
      {showChangePassword && <ChangePasswordDialog onClose={() => setShowChangePassword(false)} />}

      {isIdle && !isOnLiveTest && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm animate-fade-in">
          <Card className="w-full max-w-sm p-6 bg-card border border-amber-250 dark:border-amber-900/50 shadow-2xl rounded-3xl text-center transform scale-100 transition-all duration-300">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <ShieldAlert className="w-6 h-6 text-white animate-bounce" />
              </div>
              <h2 className="text-xl font-black text-foreground">Inactivity Warning</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                You have been inactive for a while. For security, you will be logged out in:
              </p>
              <span className="text-4xl font-extrabold text-amber-500 dark:text-amber-400 my-2 block">
                {countdown}s
              </span>
              <Button
                onClick={() => {
                  setIsIdle(false);
                  setCountdown(30);
                  if (resetTimerRef.current) {
                    resetTimerRef.current();
                  }
                }}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-500/25 transition duration-200 font-bold text-xs py-2.5"
              >
                Stay Connected
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
