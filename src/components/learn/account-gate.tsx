"use client";
import { useEffect, useRef } from "react";
import { AuthBox } from "@/app/account/account-view";
import { useAuth } from "@/lib/auth";
import { FlameIcon } from "@/components/social/streak-flame";
import { StarIcon } from "./lesson-icon";

/**
 * The sign-up step after the free levels. A guest's progress is saved under
 * their guest session, which becomes the account when they confirm the email,
 * so nothing done so far is lost.
 */
export function AccountGate({ open, onClose, done }: { open: boolean; onClose: () => void; done: number }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { isAnonymous, user } = useAuth();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // a real account arrived: nothing left to ask
  useEffect(() => {
    if (open && user && !isAnonymous) onClose();
  }, [open, user, isAnonymous, onClose]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current || (e.target as HTMLElement).dataset.backdrop) onClose();
      }}
      aria-labelledby="gate-title"
      className="m-0 h-full max-h-none w-full max-w-none overflow-y-auto bg-transparent p-0 outline-none backdrop:bg-[rgb(20_21_24/0.72)]"
    >
      {open && (
        <div data-backdrop="1" className="flex min-h-full items-center justify-center px-4 py-10">
          <div className="relative w-full max-w-md">
            <div className="panel px-5 pb-6 pt-10 sm:px-7">
              <h2 id="gate-title" className="plaque plaque-go">
                Save your progress
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="ibtn ibtn-sm absolute -right-3 -top-3.5 z-10 !bg-[linear-gradient(180deg,#e4574f_0_50%,#cc3f38_50%_100%)] text-white"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" aria-hidden="true">
                  <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
                </svg>
              </button>
              <p className="text-center text-ink-2">
                {done > 0 ? (
                  <>
                    <strong className="text-ink">{done} levels</strong> done. Make a free account to unlock the rest and
                    keep what you&apos;ve done.
                  </>
                ) : (
                  <>Make a free account to unlock every level.</>
                )}
              </p>
              <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Perk icon={<StarIcon className="size-6" />} label="28 levels" />
                <Perk icon={<FlameIcon className="size-6" />} label="Your streak" />
                <Perk icon={<Devices />} label="Any device" />
              </ul>
              <div className="mt-6">
                <AuthBox />
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mx-auto mt-5 block text-sm font-semibold text-muted underline underline-offset-4 hover:text-ink"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

function Perk({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <li className="well flex flex-col items-center gap-1 px-2 py-2.5">
      <span className="grid size-10 place-items-center rounded-full border-[2.5px] border-ui bg-white text-[#2c2e33] shadow-[0_2px_0_var(--ui)]">
        {icon}
      </span>
      <span className="font-display text-sm text-ink">{label}</span>
    </li>
  );
}

function Devices() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="4" width="14" height="10" rx="1.5" />
      <path d="M1.5 17h16" strokeLinecap="round" />
      <rect x="17" y="8" width="5" height="11" rx="1.2" fill="var(--card)" />
    </svg>
  );
}
