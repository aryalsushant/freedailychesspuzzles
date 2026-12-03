"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ensureSession, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { countryFlag, countryOptions } from "@/lib/countries";
import { Field, FormMessage, SelectField, SubmitButton } from "@/components/ui/form";
import { StreakFlame } from "@/components/social/streak-flame";
import { Following } from "./following";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;
const MIN_PASSWORD = 8;

function redirectUrl() {
  return `${window.location.origin}/account`;
}

/** Turn Supabase auth errors into plain sentences. */
function friendly(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === "string" ? e : "Something went wrong.";
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials"))
    return "That email and password don't match an account. If you never set a password, sign in with an email link.";
  if (m.includes("email not confirmed")) return "Confirm your email first. Check your inbox for the link we sent.";
  if (m.includes("already been registered") || m.includes("already registered") || m.includes("already exists"))
    return "An account already uses this email. Sign in instead.";
  if (m.includes("signups not allowed for otp") || m.includes("user not found"))
    return "No account uses that email yet. Create one instead.";
  if (m.includes("same_password") || m.includes("should be different"))
    return "Choose a password you haven't used here before.";
  if (m.includes("weak") || m.includes("password should")) return msg;
  if (m.includes("rate limit") || m.includes("for security purposes"))
    return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("taken")) return "That username is taken.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Can't reach the server. Check your connection.";
  return msg;
}

export function AccountView() {
  const { ready, user, isAnonymous, recovery } = useAuth();

  if (!ready) return <AccountSkeleton />;
  if (recovery && user) return <NewPasswordCard />;
  if (user && !isAnonymous) return <SignedIn />;
  return <Guest />;
}

/* -------------------------------------------------------------------------- */
/* Guests                                                                      */
/* -------------------------------------------------------------------------- */

type Mode = "create" | "signin" | "magic" | "forgot";

function Guest() {
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>("create");
  const pendingEmail = user?.is_anonymous ? user.new_email : undefined;

  return (
    <div className="grid gap-12 md:grid-cols-[1fr_minmax(0,26rem)] md:gap-16">
      <section className="md:pt-4">
        <span className="chip">Free account</span>
        <h1 className="mt-3 font-display text-[2.5rem] font-black leading-[0.98] tracking-tight text-ink sm:text-[3.4rem]">
          Keep your streak.
          <br />
          <span className="text-brand">Claim your rank.</span>
        </h1>
        <p className="mt-5 max-w-md text-[1.05rem] leading-relaxed text-ink-2">
          You can play every puzzle without an account. Creating one takes your progress as a guest with
          you, so nothing you&apos;ve solved is lost.
        </p>
        <ul className="mt-8 max-w-md space-y-3">
          <Benefit n={1} title="Streaks that last" body="Your daily streak and streak freezes follow you to any device." />
          <Benefit n={2} title="The daily leaderboard" body="Pick a username and race everyone on the same six puzzles." />
          <Benefit n={3} title="Your full history" body="Every day you've played, with times, results and personal bests." />
        </ul>
        <p className="mt-5 text-sm text-muted">No ads in your inbox. We only email you to confirm or sign in.</p>
      </section>

      <section aria-label="Account" className="card self-start p-6 sm:p-8">
        {pendingEmail ? (
          <CheckInbox email={pendingEmail} />
        ) : mode === "forgot" ? (
          <ForgotForm onBack={() => setMode("signin")} />
        ) : (
          <>
            <Tabs mode={mode === "magic" ? "signin" : mode} onChange={setMode} />
            <div className="mt-6">
              {mode === "create" && <CreateForm />}
              {mode === "signin" && (
                <SignInForm onMagic={() => setMode("magic")} onForgot={() => setMode("forgot")} />
              )}
              {mode === "magic" && <MagicLinkForm onPassword={() => setMode("signin")} />}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

const BENEFIT_COLORS = ["var(--lvl-1)", "var(--lvl-3)", "var(--lvl-2)"];

function Benefit({ n, title, body }: { n: number; title: string; body: string }) {
  return (
    <li className="flex gap-4 rounded-2xl border-2 border-edge bg-card p-4">
      <span
        aria-hidden="true"
        className="tabular grid size-9 shrink-0 place-items-center rounded-full border-2 border-edge font-mono text-sm font-bold text-[#14152b]"
        style={{ background: BENEFIT_COLORS[n - 1] }}
      >
        {n}
      </span>
      <div>
        <p className="font-display text-lg font-extrabold leading-tight text-ink">{title}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-muted">{body}</p>
      </div>
    </li>
  );
}

function Tabs({ mode, onChange }: { mode: "create" | "signin"; onChange: (m: Mode) => void }) {
  const tabs = [
    { id: "create", label: "Create account" },
    { id: "signin", label: "Sign in" },
  ] as const;
  return (
    <div role="tablist" aria-label="Account options" className="grid grid-cols-2 gap-1 rounded-full border-2 border-edge bg-paper-2 p-1">
      {tabs.map((t) => {
        const on = t.id === mode;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={`h-9 rounded-full text-sm font-semibold transition-colors ${
              on ? "bg-ink text-paper" : "text-ink-2 hover:bg-card hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}

function GuestProgressNote() {
  const { profile } = useAuth();
  if (!profile || profile.daysPlayed === 0) return null;
  return (
    <FormMessage tone="info">
      You have guest progress on this device
      {profile.streak > 0 ? ` (a ${profile.streak}-day streak)` : ""}. Signing in to a different account
      leaves it behind. To keep it, create a new account instead.
    </FormMessage>
  );
}

function CreateForm() {
  const { profile } = useAuth();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ email?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    setErrors(next);
    if (next.email) return;
    setBusy(true);
    try {
      // Upgrade the guest session in place so today's progress carries over.
      // Supabase only lets a guest set a password once the email is confirmed,
      // so the password comes after the link (see SetPassword).
      await ensureSession();
      const { error } = await supabaseBrowser().auth.updateUser(
        { email: email.trim() },
        { emailRedirectTo: redirectUrl() },
      );
      if (error) throw error;
    } catch (err) {
      setErrors({ form: friendly(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {profile && profile.daysPlayed > 0 && (
        <FormMessage tone="success">
          Your guest progress
          {profile.streak > 0 ? `, including your ${profile.streak}-day streak,` : ""} moves to your new
          account.
        </FormMessage>
      )}
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
        required
      />
      {errors.form && <FormMessage tone="error">{errors.form}</FormMessage>}
      <SubmitButton busy={busy}>Email me a link</SubmitButton>
      <p className="text-center text-xs leading-relaxed text-muted">
        Open the link to finish. You can add a password afterwards, or keep signing in with email links. By creating an account you agree to the{" "}
        <Link href="/terms" className="font-semibold text-ink-2 underline underline-offset-2 hover:text-accent">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="font-semibold text-ink-2 underline underline-offset-2 hover:text-accent">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}

function SignInForm({ onMagic, onForgot }: { onMagic: () => void; onForgot: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    if (!password) next.password = "Enter your password.";
    setErrors(next);
    if (next.email || next.password) return;
    setBusy(true);
    try {
      const { error } = await supabaseBrowser().auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    } catch (err) {
      setErrors({ form: friendly(err) });
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <GuestProgressNote />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
        required
      />
      <Field
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
        required
        aside={
          <button type="button" onClick={onForgot} className="text-xs font-semibold text-accent underline-offset-2 hover:underline">
            Forgot password?
          </button>
        }
      />
      {errors.form && <FormMessage tone="error">{errors.form}</FormMessage>}
      <SubmitButton busy={busy}>Sign in</SubmitButton>
      <Divider />
      <button
        type="button"
        onClick={onMagic}
        className="btn btn-secondary w-full"
      >
        Email me a sign-in link
      </button>
    </form>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 py-1 text-sm font-semibold text-muted" aria-hidden="true">
      <span className="h-0.5 flex-1 rounded-full bg-line" />
      or
      <span className="h-0.5 flex-1 rounded-full bg-line" />
    </div>
  );
}

function MagicLinkForm({ onPassword }: { onPassword: () => void }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const addr = email.trim();
    if (!EMAIL_RE.test(addr)) return setError("Enter a valid email address.");
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabaseBrowser().auth.signInWithOtp({
        email: addr,
        options: { emailRedirectTo: redirectUrl(), shouldCreateUser: false },
      });
      if (err) throw err;
      setSentTo(addr);
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div className="space-y-4">
        <MailGlyph />
        <h2 className="font-display text-2xl font-extrabold text-ink">Check your inbox</h2>
        <p className="text-sm leading-relaxed text-ink-2">
          We sent a sign-in link to <strong className="text-ink">{sentTo}</strong>. Open it on this device
          to sign in. It expires in an hour.
        </p>
        <button type="button" onClick={() => setSentTo(null)} className="link text-sm">
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <GuestProgressNote />
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={error}
        hint="We'll email you a one-time link. No password needed."
        required
      />
      <SubmitButton busy={busy}>Send sign-in link</SubmitButton>
      <button type="button" onClick={onPassword} className="w-full text-center text-sm font-semibold text-ink-2 underline-offset-4 hover:text-accent hover:underline">
        Sign in with a password instead
      </button>
    </form>
  );
}

function ForgotForm({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const addr = email.trim();
    if (!EMAIL_RE.test(addr)) return setError("Enter a valid email address.");
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabaseBrowser().auth.resetPasswordForEmail(addr, { redirectTo: redirectUrl() });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError(friendly(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-2 hover:text-accent">
        <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
          <path d="M7.5 3 4.5 6l3 3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Back to sign in
      </button>
      <h2 className="mt-4 font-display text-2xl font-extrabold text-ink">Reset your password</h2>
      {sent ? (
        <p role="status" className="mt-3 text-sm leading-relaxed text-ink-2">
          If an account uses <strong className="text-ink">{email.trim()}</strong>, a reset link is on its way.
          Open it to choose a new password.
        </p>
      ) : (
        <form onSubmit={submit} noValidate className="mt-4 space-y-4">
          <p className="text-sm leading-relaxed text-ink-2">
            Enter the email you signed up with and we&apos;ll send you a link to set a new password.
          </p>
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            required
          />
          <SubmitButton busy={busy}>Send reset link</SubmitButton>
        </form>
      )}
    </div>
  );
}

function CheckInbox({ email }: { email: string }) {
  const [note, setNote] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function resend() {
    setBusy(true);
    setNote(null);
    try {
      const { error } = await supabaseBrowser().auth.resend({
        type: "email_change",
        email,
        options: { emailRedirectTo: redirectUrl() },
      });
      if (error) throw error;
      setNote({ tone: "success", text: "Sent again. It can take a minute to arrive." });
    } catch (err) {
      setNote({ tone: "error", text: friendly(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4" role="status">
      <MailGlyph />
      <h2 className="font-display text-2xl font-extrabold text-ink">Confirm your email</h2>
      <p className="text-sm leading-relaxed text-ink-2">
        We sent a confirmation link to <strong className="text-ink">{email}</strong>. Open it to finish
        creating your account. Keep playing in the meantime; your progress is saved.
      </p>
      <p className="text-xs leading-relaxed text-muted">Not there? Check spam or promotions, or send it again.</p>
      {note && <FormMessage tone={note.tone}>{note.text}</FormMessage>}
      <SubmitButton type="button" variant="secondary" busy={busy} onClick={resend}>
        Resend email
      </SubmitButton>
    </div>
  );
}

function MailGlyph() {
  return (
    <span className="grid size-12 place-items-center rounded-full border-2 border-edge bg-sun text-[#14152b] shadow-[0_3px_0_var(--edge)]" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Password recovery                                                           */
/* -------------------------------------------------------------------------- */

function NewPasswordCard() {
  const { endRecovery } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (password.length < MIN_PASSWORD) next.password = `Use at least ${MIN_PASSWORD} characters.`;
    else if (password !== confirm) next.confirm = "Passwords don't match.";
    setErrors(next);
    if (next.password || next.confirm) return;
    setBusy(true);
    try {
      const { error } = await supabaseBrowser().auth.updateUser({ password, data: { has_password: true } });
      if (error) throw error;
      setDone(true);
    } catch (err) {
      setErrors({ form: friendly(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <section className="card p-6 sm:p-8">
        <h1 className="font-display text-3xl font-black tracking-tight text-ink">Choose a new password</h1>
        {done ? (
          <div className="mt-4 space-y-4">
            <FormMessage tone="success">Your password has been updated. You&apos;re signed in.</FormMessage>
            <SubmitButton type="button" onClick={endRecovery}>
              Continue to your account
            </SubmitButton>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-6 space-y-4">
            <Field
              label="New password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              hint={`At least ${MIN_PASSWORD} characters.`}
              required
            />
            <Field
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              error={errors.confirm}
              required
            />
            {errors.form && <FormMessage tone="error">{errors.form}</FormMessage>}
            <SubmitButton busy={busy}>Update password</SubmitButton>
          </form>
        )}
      </section>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Signed in                                                                   */
/* -------------------------------------------------------------------------- */

function SignedIn() {
  const { user, profile, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  if (!profile) return <AccountSkeleton />;

  return (
    <div className="mx-auto max-w-3xl">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <span className="chip">Your account</span>
          <h1 className="mt-3 font-display text-[2.4rem] font-black leading-none tracking-tight text-ink sm:text-[3.25rem]">
            {profile.username ?? "Welcome"}
            {profile.country && (
              <span className="ml-3 align-middle text-3xl" role="img" aria-label={profile.country}>
                {countryFlag(profile.country)}
              </span>
            )}
          </h1>
        </div>
        <dl className="flex gap-2.5">
          <QuickStat label="Streak" value={<StreakOrZero n={profile.streak} />} />
          <QuickStat label="Best" value={profile.bestStreak} />
          <QuickStat label="Days" value={profile.daysPlayed} />
        </dl>
      </header>

      {!profile.username && (
        <div className="mt-6">
          <FormMessage tone="info">
            <strong className="text-ink">One more step.</strong> Pick a username to appear on the daily
            leaderboard.
          </FormMessage>
        </div>
      )}

      <Section title="Profile" description="Shown next to your times on the leaderboard.">
        <ProfileForm initialUsername={profile.username ?? ""} initialCountry={profile.country ?? ""} />
      </Section>

      <Section title="Following" description="Pick Following on any daily leaderboard to rank against just these players.">
        <Following />
      </Section>

      <Section title="Sign-in" description="How you get back into your account on any device.">
        <dl className="divide-y-2 divide-edge overflow-hidden rounded-xl border-2 border-edge bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
            <dt className="label">Email</dt>
            <dd className="text-sm font-semibold text-ink">{profile.email ?? user?.email ?? "—"}</dd>
          </div>
          {user?.new_email && (
            <div className="px-4 py-3.5 text-sm text-ink-2">
              Waiting for you to confirm <strong className="text-ink">{user.new_email}</strong>.
            </div>
          )}
        </dl>
        <ChangePassword first={!user?.user_metadata?.has_password} />
      </Section>

      <Section title="Your games" description="Streaks, history and every day you've played.">
        <div className="flex flex-wrap gap-3">
          <Link
            href="/stats"
            className="btn btn-sm btn-secondary"
          >
            View stats
          </Link>
          <Link
            href="/leaderboard"
            className="btn btn-sm btn-secondary"
          >
            Leaderboard
          </Link>
        </div>
      </Section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted">Signing out keeps your account safe. Your progress stays saved.</p>
        <button
          type="button"
          disabled={signingOut}
          onClick={async () => {
            setSigningOut(true);
            await signOut();
          }}
          className="btn btn-sm bg-bad text-bad-ink"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function StreakOrZero({ n }: { n: number }) {
  return n > 0 ? <StreakFlame n={n} className="!text-xl !text-ink" /> : <>0</>;
}

function QuickStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="card min-w-[4.75rem] px-3.5 py-2.5">
      <dt className="label">{label}</dt>
      <dd className="tabular mt-1 font-mono text-xl font-bold leading-none text-ink">{value}</dd>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="card mt-5 grid gap-4 p-5 sm:p-6 md:grid-cols-[12rem_1fr] md:gap-8">
      <div>
        <h2 className="font-display text-xl font-extrabold text-ink">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>
      </div>
      <div className="min-w-0 space-y-4">{children}</div>
    </section>
  );
}

function ProfileForm({ initialUsername, initialCountry }: { initialUsername: string; initialCountry: string }) {
  const { refreshProfile } = useAuth();
  const [username, setUsername] = useState(initialUsername);
  const [country, setCountry] = useState(initialCountry);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const options = useMemo(() => countryOptions(), []);
  const dirty = username !== initialUsername || country !== initialCountry;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = username.trim();
    setStatus(null);
    if (!USERNAME_RE.test(name)) {
      setError("Use 3 to 20 letters, numbers or underscores.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await api.setProfile(name, country || null);
      await refreshProfile();
      setStatus({ tone: "success", text: "Saved." });
    } catch (err) {
      const text = friendly(err);
      if (text.toLowerCase().includes("username")) setError(text);
      else setStatus({ tone: "error", text });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field
        label="Username"
        value={username}
        onChange={(e) => {
          setUsername(e.target.value);
          setStatus(null);
        }}
        error={error}
        hint="3 to 20 letters, numbers or underscores. Public."
        autoComplete="username"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={20}
        required
      />
      <SelectField
        label="Country"
        value={country}
        onChange={(e) => {
          setCountry(e.target.value);
          setStatus(null);
        }}
        hint="Optional. Shows a flag next to your name."
      >
        <option value="">No country</option>
        {options.map((o) => (
          <option key={o.code} value={o.code}>
            {countryFlag(o.code)} {o.name}
          </option>
        ))}
      </SelectField>
      {status && <FormMessage tone={status.tone}>{status.text}</FormMessage>}
      <div className="flex justify-end">
        <SubmitButton busy={busy} disabled={!dirty} className="sm:w-auto sm:min-w-32">
          Save profile
        </SubmitButton>
      </div>
    </form>
  );
}

function ChangePassword({ first }: { first: boolean }) {
  const [open, setOpen] = useState(first);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="link text-sm">
        {first ? "Set a password" : "Change password"}
      </button>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    if (password.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters.`);
    setError(null);
    setBusy(true);
    try {
      const { error: err } = await supabaseBrowser().auth.updateUser({ password, data: { has_password: true } });
      if (err) throw err;
      setPassword("");
      setStatus({ tone: "success", text: first ? "Password set. You can sign in with it from now on." : "Password updated." });
    } catch (err) {
      setStatus({ tone: "error", text: friendly(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border-2 border-edge bg-paper p-4">
      {first && (
        <p className="text-sm text-ink-2">
          Optional. Add a password to sign in without waiting for an email link.
        </p>
      )}
      <Field
        label={first ? "Password" : "New password"}
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={error}
        hint={`At least ${MIN_PASSWORD} characters.`}
      />
      {status && <FormMessage tone={status.tone}>{status.text}</FormMessage>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="btn btn-secondary">
          {first ? "Not now" : "Cancel"}
        </button>
        <SubmitButton busy={busy} className="w-auto">
          {first ? "Set password" : "Update password"}
        </SubmitButton>
      </div>
    </form>
  );
}

function AccountSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading account" className="grid gap-12 md:grid-cols-[1fr_minmax(0,26rem)]">
      <div className="space-y-4">
        <div className="h-3 w-24 animate-pulse rounded bg-paper-2" />
        <div className="h-12 w-3/4 animate-pulse rounded bg-paper-2" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-paper-2" />
      </div>
      <div className="h-[26rem] animate-pulse rounded-2xl bg-paper-2" />
    </div>
  );
}
