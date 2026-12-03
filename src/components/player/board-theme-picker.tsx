"use client";
import { useSyncExternalStore } from "react";
import { BOARD_THEMES, getBoardTheme, setBoardTheme, subscribeBoardTheme } from "@/lib/board-theme";

/** Four swatches; each shows its light and dark square. */
export function BoardThemePicker() {
  const current = useSyncExternalStore(subscribeBoardTheme, getBoardTheme, () => "periwinkle");
  return (
    <div role="radiogroup" aria-label="Board colours" className="flex items-center gap-2">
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
            className={`grid size-8 grid-cols-2 overflow-hidden rounded-lg border-[2.5px] border-ui shadow-[0_2px_0_var(--ui)] transition-transform ${
              on ? "-translate-y-0.5 outline-[3px] outline-offset-2 outline-good [outline-style:solid]" : "opacity-80 hover:opacity-100"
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
