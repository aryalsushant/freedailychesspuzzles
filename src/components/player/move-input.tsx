"use client";
import { useState } from "react";

/**
 * Play a move by typing it: standard notation (Nf3, exd5, O-O, e8=Q) or
 * coordinates (g1f3). For keyboard and screen-reader players, and anyone who
 * would rather type.
 */
export function MoveInput({ disabled, onSubmit }: { disabled: boolean; onSubmit: (text: string) => string | null }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        const err = onSubmit(value.trim());
        setError(err);
        if (!err) setValue("");
      }}
    >
      <label htmlFor="move-input" className="label">
        Or type your move
      </label>
      <div className="flex gap-2">
        <input
          id="move-input"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          disabled={disabled}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="e.g. Nf3 or g1f3"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "move-input-error" : undefined}
          className="h-10 min-w-0 flex-1 rounded-xl border-2 border-edge bg-card px-3 font-mono text-sm font-semibold text-ink placeholder:font-sans placeholder:font-normal placeholder:text-muted focus:outline-none focus-visible:ring-0 focus-visible:[box-shadow:0_0_0_3px_var(--focus)] disabled:opacity-45"
        />
        <button type="submit" disabled={disabled || !value.trim()} className="btn btn-sm btn-ink">
          Play
        </button>
      </div>
      {error && (
        <p id="move-input-error" role="alert" className="text-sm font-semibold text-bad">
          {error}
        </p>
      )}
    </form>
  );
}
