"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ensureSession, api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { supabaseBrowser } from "@/lib/supabase/browser";
import { countryFlag, countryOptions } from "@/lib/countries";
import { Field, FormMessage, SelectField, SubmitButton } from "@/components/ui/form";
import { StreakFlame } from "@/components/social/streak-flame";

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
  if (m.includes("invalid login credentials")) return "That email and password don't match an account.";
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
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Free account</p>
        <h1 className="mt-3 font-display text-[2.4rem] leading-[1.05] tracking-[-0.02em] text-ink sm:text-5xl">
          Keep your streak.
          <br />
          <span className="italic text-ink-2">Claim your rank.</span>
        </h1>
        <p className="mt-5 max-w-md text-[1.02rem] leading-relaxed text-ink-2">
          You can play every puzzle without an account. Creating one takes your progress as a guest with
          you, so nothing you&apos;ve solved is lost.
        </p>
        <ul className="mt-8 max-w-md divide-y divide-line border-y border-line">
          <Benefit title="Streaks that last" body="Your daily streak and streak freezes follow you to any device." />
          <Benefit title="The daily leaderboard" body="Pick a username and race everyone on the same six puzzles." />
          <Benefit title="Your full history" body="Every day you've played, with times, results and personal bests." />
        </ul>
        <p className="mt-5 text-sm text-muted">No ads in your inbox. We only email you to confirm or sign in.</p>
      </section>

      <section aria-label="Account" className="rounded-2xl border border-line bg-card p-6 shadow-card sm:p-8">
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

function Benefit({ title, body }: { title: string; body: string }) {
  return (
    <li className="flex gap-4 py-4">
      <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rotate-45 bg-accent" />
      <div>
        <p className="font-semibold text-ink">{title}</p>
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
    <div role="tablist" aria-label="Account options" className="grid grid-cols-2 rounded-lg bg-paper-2 p-1">
      {tabs.map((t) => {
        const on = t.id === mode;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={`h-9 rounded-md text-sm font-semibold transition-colors ${
              on ? "bg-card text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-muted hover:text-ink"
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
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) next.email = "Enter a valid email address.";
    if (password.length < MIN_PASSWORD) next.password = `Use at least ${MIN_PASSWORD} characters.`;
    setErrors(next);
    if (next.email || next.password) return;
    setBusy(true);
    try {
      // Upgrade the guest session in place so today's progress carries over.
      await ensureSession();
      const { error } = await supabaseBrowser().auth.updateUser(
        { email: email.trim(), password },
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
      <Field
        label="Password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
        hint={`At least ${MIN_PASSWORD} characters.`}
        required
      />
      {errors.form && <FormMessage tone="error">{errors.form}</FormMessage>}
      <SubmitButton busy={busy}>Create account</SubmitButton>
      <p className="text-center text-xs leading-relaxed text-muted">
        We&apos;ll send a link to confirm your email. By creating an account you agree to the{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-ink">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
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
          <button type="button" onClick={onForgot} className="text-xs font-medium text-muted hover:text-ink">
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
        className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-line-2 text-[0.95rem] font-semibold text-ink transition-colors hover:bg-paper-2"
      >
        Email me a sign-in link
      </button>
    </form>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 py-1 text-xs uppercase tracking-[0.14em] text-muted" aria-hidden="true">
      <span className="h-px flex-1 bg-line" />
      or
      <span className="h-px flex-1 bg-line" />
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
        <h2 className="font-display text-2xl text-ink">Check your inbox</h2>
        <p className="text-sm leading-relaxed text-ink-2">
          We sent a sign-in link to <strong className="text-ink">{sentTo}</strong>. Open it on this device
          to sign in. It expires in an hour.
        </p>
        <button type="button" onClick={() => setSentTo(null)} className="text-sm font-medium text-accent hover:underline">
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
      <button type="button" onClick={onPassword} className="w-full text-center text-sm font-medium text-muted hover:text-ink">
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
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
          <path d="M7.5 3 4.5 6l3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        Back to sign in
      </button>
      <h2 className="mt-4 font-display text-2xl text-ink">Reset your password</h2>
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
      <h2 className="font-display text-2xl text-ink">Confirm your email</h2>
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
    <span className="grid size-11 place-items-center rounded-full bg-paper-2 text-accent" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7">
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
      const { error } = await supabaseBrowser().auth.updateUser({ password });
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
      <section className="rounded-2xl border border-line bg-card p-6 shadow-card sm:p-8">
        <h1 className="font-display text-3xl text-ink">Choose a new password</h1>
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
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">Your account</p>
          <h1 className="mt-2 font-display text-4xl tracking-[-0.02em] text-ink sm:text-5xl">
            {profile.username ?? "Welcome"}
            {profile.country && (
              <span className="ml-3 align-middle text-3xl" role="img" aria-label={profile.country}>
                {countryFlag(profile.country)}
              </span>
            )}
          </h1>
        </div>
        <dl className="flex gap-6 text-sm">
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

      <Section title="Sign-in" description="How you get back into your account on any device.">
        <dl className="divide-y divide-line rounded-xl border border-line bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
            <dt className="text-sm text-muted">Email</dt>
            <dd className="text-sm font-medium text-ink">{profile.email ?? user?.email ?? "—"}</dd>
          </div>
          {user?.new_email && (
            <div className="px-4 py-3.5 text-sm text-ink-2">
              Waiting for you to confirm <strong className="text-ink">{user.new_email}</strong>.
            </div>
          )}
        </dl>
        <ChangePassword />
      </Section>

      <Section title="Your games" description="Streaks, history and every day you've played.">
        <div className="flex flex-wrap gap-3">
          <Link
            href="/stats"
            className="inline-flex h-10 items-center rounded-lg border border-line-2 bg-card px-4 text-sm font-semibold text-ink hover:bg-paper-2"
          >
            View stats
          </Link>
          <Link
            href="/leaderboard"
            className="inline-flex h-10 items-center rounded-lg border border-line-2 bg-card px-4 text-sm font-semibold text-ink hover:bg-paper-2"
          >
            Leaderboard
          </Link>
        </div>
      </Section>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <p className="text-sm text-muted">Signing out keeps your account safe. Your progress stays saved.</p>
        <button
          type="button"
          disabled={signingOut}
          onClick={async () => {
            setSigningOut(true);
            await signOut();
          }}
          className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-semibold text-bad transition-colors hover:bg-bad/8 disabled:opacity-60"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

function StreakOrZero({ n }: { n: number }) {
  return n > 0 ? <StreakFlame n={n} className="!text-base !font-semibold !text-ink" /> : <>0</>;
}

function QuickStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="text-right">
      <dt className="text-xs uppercase tracking-[0.12em] text-muted">{label}</dt>
      <dd className="mt-1 font-display text-2xl leading-none text-ink tabular">{value}</dd>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-line py-8 md:grid-cols-[13rem_1fr] md:gap-10">
      <div>
        <h2 className="font-display text-xl text-ink">{title}</h2>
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

function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm font-medium text-accent hover:underline">
        Change password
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
      const { error: err } = await supabaseBrowser().auth.updateUser({ password });
      if (err) throw err;
      setPassword("");
      setStatus({ tone: "success", text: "Password updated." });
    } catch (err) {
      setStatus({ tone: "error", text: friendly(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-xl border border-line bg-card p-4">
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={error}
        hint={`At least ${MIN_PASSWORD} characters.`}
      />
      {status && <FormMessage tone={status.tone}>{status.text}</FormMessage>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-lg px-4 text-sm font-semibold text-muted hover:text-ink">
          Cancel
        </button>
        <SubmitButton busy={busy} className="w-auto">
          Update password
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
