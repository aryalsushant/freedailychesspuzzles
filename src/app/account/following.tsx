"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { countryFlag, countryName } from "@/lib/countries";
import { Field, FormMessage, SubmitButton } from "@/components/ui/form";

const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

type Followee = { username: string; country: string | null };

function message(e: unknown) {
  return e instanceof Error ? e.message : "Something went wrong. Try again.";
}

/** Who you follow, with unfollow buttons and a box to follow by username. */
export function Following() {
  const [list, setList] = useState<Followee[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);

  const load = () =>
    api.myFollowing().then(
      (rows) => {
        setList(rows);
        setLoadError(null);
        return rows;
      },
      (e) => {
        setLoadError(message(e));
        return null;
      },
    );

  useEffect(() => {
    void load();
  }, []);

  async function follow(e: React.FormEvent) {
    e.preventDefault();
    const username = name.trim();
    setStatus(null);
    if (!USERNAME_RE.test(username)) {
      setError("Usernames are 3 to 20 letters, numbers or underscores.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await api.follow(username);
      const rows = await load();
      // Usernames match case-insensitively; confirm with the name as it's stored.
      const stored = rows?.find((f) => f.username.toLowerCase() === username.toLowerCase())?.username ?? username;
      setName("");
      setStatus(`You now follow ${stored}.`);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  async function unfollow(username: string) {
    setRemoving(username);
    setStatus(null);
    try {
      await api.unfollow(username);
      setList((l) => l?.filter((f) => f.username !== username) ?? null);
      setStatus(`Unfollowed ${username}.`);
    } catch (err) {
      setStatus(message(err));
    } finally {
      setRemoving(null);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={follow} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <Field
          label="Follow a player"
          className="flex-1"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          error={error}
          placeholder="username"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          maxLength={20}
        />
        <SubmitButton busy={busy} disabled={!name.trim()} className="sm:mt-7 sm:w-auto sm:min-w-28">
          Follow
        </SubmitButton>
      </form>

      {status && (
        <p role="status" className="text-sm font-semibold text-ink-2">
          {status}
        </p>
      )}

      {loadError ? (
        <FormMessage tone="error">{loadError}</FormMessage>
      ) : list == null ? (
        <div className="h-14 animate-pulse rounded-xl border-2 border-edge bg-paper-2" aria-busy="true" />
      ) : list.length === 0 ? (
        <p className="text-sm leading-relaxed text-ink-2">
          You don&apos;t follow anyone yet. Follow players here or from any{" "}
          <Link href="/leaderboard" className="link">
            leaderboard
          </Link>
          , then pick <strong className="text-ink">Following</strong> to rank against just them.
        </p>
      ) : (
        <ul className="divide-y-2 divide-edge overflow-hidden rounded-xl border-2 border-edge bg-card" aria-label="Players you follow">
          {list.map((f) => (
            <li key={f.username} className="flex items-center gap-3 px-4 py-2.5">
              <span className="w-5 shrink-0 text-base leading-none" role={f.country ? "img" : undefined} aria-label={f.country ? countryName(f.country) : undefined}>
                {countryFlag(f.country)}
              </span>
              <span className="min-w-0 flex-1 truncate font-semibold text-ink">{f.username}</span>
              <button
                type="button"
                onClick={() => unfollow(f.username)}
                disabled={removing === f.username}
                aria-label={`Unfollow ${f.username}`}
                className="btn btn-sm btn-secondary h-8 px-3 text-xs"
              >
                {removing === f.username ? "Removing…" : "Unfollow"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
