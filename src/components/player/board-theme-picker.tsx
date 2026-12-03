"use client";
import { useSyncExternalStore } from "react";
import { BOARD_THEMES, getBoardTheme, setBoardTheme, subscribeBoardTheme } from "@/lib/board-theme";

/** Four swatches; each shows its light and dark square. */
export function BoardThemePicker() {
  const current = useSyncExternalStore(subscribeBoardTheme, getBoardTheme, () => "periwinkle");
  return (
    <div role="radiogroup" aria-label="Board colours" className="flex items-center gap-1.5">
      {BOARD_THEMES.map((t) => {
        const on = t.id === current;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`${t.label} board`}
            title={`${t.label} board`}
            onClick={() => setBoardTheme(t.id)}
            className={`grid size-6 grid-cols-2 overflow-hidden rounded-md border-2 border-edge transition-transform hover:-translate-y-px ${
              on ? "ring-2 ring-accent ring-offset-2 ring-offset-paper" : ""
            }`}
          >
            <span style={{ background: t.light }} />
            <span style={{ background: t.dark }} />
            <span style={{ background: t.dark }} />
            <span style={{ background: t.light }} />
          </button>
        );
      })}
    </div>
  );
}
