"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseBrowser } from "@/lib/supabase/browser";

const TYPES: EmailOtpType[] = ["signup", "magiclink", "recovery", "email_change", "email", "invite"];

/**
 * Email links land here (on our own domain) with a one-time token hash.
 * Verifying it signs the visitor in; a recovery link fires PASSWORD_RECOVERY,
 * which the account page turns into the new-password form.
 */
export function ConfirmView() {
  const router = useRouter();
  const ran = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const params = new URLSearchParams(window.location.search);
    const tokenHash = params.get("token_hash");
    const type = params.get("type") as EmailOtpType | null;
    const check =
      tokenHash && type && TYPES.includes(type)
        ? supabaseBrowser().auth.verifyOtp({ token_hash: tokenHash, type })
        : Promise.resolve({ error: new Error("bad link") });
    check
      .then(({ error }) => {
        if (error) setFailed(true);
        else router.replace("/account");
      })
      .catch(() => setFailed(true));
  }, [router]);

  if (!failed) {
    return (
      <p className="text-center text-ink-2" role="status">
        Signing you in
      </p>
    );
  }
  return (
    <div className="panel px-5 pb-6 pt-10 text-center">
      <h1 className="plaque">Link expired</h1>
      <p className="text-ink-2">This link has already been used or is too old. Ask for a new one.</p>
      <Link href="/account" className="btn btn-go mt-5">
        Account
      </Link>
    </div>
  );
}
