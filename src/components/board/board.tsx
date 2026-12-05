"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Square } from "chess.js";
import { Chess } from "chess.js";
import { type Color, type PieceRole, FILES, squareXY, xyToSquare } from "@/lib/chess-utils";

export type BadgeKind = "good" | "bad";
type Brush = "green" | "red" | "blue" | "yellow";
interface Shape {
  from: Square;
  to: Square;
  brush: Brush;
}

export interface BoardProps {
  fen: string;
  orientation: Color;
  /** Side the user may move ("w" | "b"), or null to lock the board. */
  movable: "w" | "b" | null;
  /** Legal destinations for the movable side. */
  dests: Map<Square, Square[]>;
  lastMove?: [Square, Square] | null;
  check?: Square | null;
  badge?: { square: Square; kind: BadgeKind; key: number } | null;
  /** Square to highlight as a hint (piece to move). */
  hintSquare?: Square | null;
  /** Arrow for a level-two hint or a solution preview. */
  hintArrow?: [Square, Square] | null;
  onMove?: (from: Square, to: Square, promotion?: PieceRole) => void;
  /** Bump to shake the board (wrong move). */
  shakeKey?: number;
  animationMs?: number;
  coordinates?: boolean;
  /** Colour of the stripe on the frame (the puzzle's difficulty colour). */
  accent?: string;
  ariaLabel?: string;
  /** Lessons: a square was tapped (used when the board is locked for moves). */
  onSquareClick?: (sq: Square) => void;
  /** Lessons: squares to light up softly. */
  highlights?: Square[];
  /** Lessons: stars to collect. */
  stars?: Square[];
  /** Lessons: squares marked right or wrong after a tap. */
  marks?: { square: Square; kind: BadgeKind }[];
  /** Lessons: arrows drawn by the lesson, not the player. */
  arrows?: [Square, Square][];
}

interface PieceEl {
  id: number;
  square: Square;
  color: "w" | "b";
  type: PieceRole;
}

let nextId = 1;

function parsePieces(fen: string): Omit<PieceEl, "id">[] {
  const out: Omit<PieceEl, "id">[] = [];
  const rows = fen.split(" ")[0].split("/");
  rows.forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        f += +ch;
        continue;
      }
      const color = ch === ch.toUpperCase() ? "w" : "b";
      out.push({ square: (FILES[f] + (8 - r)) as Square, color, type: ch.toLowerCase() as PieceRole });
      f++;
    }
  });
  return out;
}

/** Keeps stable ids for pieces that moved so they animate instead of popping. */
function matchPieces(prev: PieceEl[], next: Omit<PieceEl, "id">[]): { pieces: PieceEl[]; gone: PieceEl[] } {
  const remaining = [...prev];
  const result: (PieceEl | null)[] = next.map(() => null);
  next.forEach((p, i) => {
    const j = remaining.findIndex((q) => q.square === p.square && q.color === p.color && q.type === p.type);
    if (j >= 0) {
      result[i] = { ...p, id: remaining[j].id };
      remaining.splice(j, 1);
    }
  });
  next.forEach((p, i) => {
    if (result[i]) return;
    const [px, py] = squareXY(p.square);
    let best = -1;
    let bestD = Infinity;
    remaining.forEach((q, j) => {
      if (q.color !== p.color) return;
      // a pawn that promoted keeps its id so it slides to the last rank
      if (q.type !== p.type && !(q.type === "p" && (p.square[1] === "8" || p.square[1] === "1"))) return;
      const [qx, qy] = squareXY(q.square);
      const d = (qx - px) ** 2 + (qy - py) ** 2;
      if (d < bestD) {
        bestD = d;
        best = j;
      }
    });
    if (best >= 0) {
      result[i] = { ...p, id: remaining[best].id };
      remaining.splice(best, 1);
    } else {
      result[i] = { ...p, id: nextId++ };
    }
  });
  return { pieces: result as PieceEl[], gone: remaining };
}

const BRUSH: Record<Brush, string> = {
  green: "rgba(21, 120, 27, 0.8)",
  red: "rgba(190, 50, 40, 0.8)",
  blue: "rgba(0, 72, 160, 0.8)",
  yellow: "rgba(230, 143, 0, 0.85)",
};

const PROMO_ROLES: PieceRole[] = ["q", "n", "r", "b"];

export function pieceSrc(color: "w" | "b", type: PieceRole) {
  return `/pieces/${color}${type.toUpperCase()}.svg`;
}

export function Board({
  fen,
  orientation,
  movable,
  dests,
  lastMove,
  check,
  badge,
  hintSquare,
  hintArrow,
  onMove,
  shakeKey = 0,
  animationMs = 220,
  coordinates = true,
  accent,
  ariaLabel = "Chess board",
  onSquareClick,
  highlights,
  stars,
  marks,
  arrows: lessonArrows,
}: BoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const dragElRef = useRef<HTMLDivElement | null>(null);

  // --- piece identity tracking (derived state, updated during render) ---
  const [state, setState] = useState(() => ({
    fen,
    pieces: parsePieces(fen).map((p) => ({ ...p, id: nextId++ })),
    gone: [] as PieceEl[],
    noAnim: null as Square | null,
    pendingDrop: null as Square | null,
  }));
  if (state.fen !== fen) {
    const { pieces, gone } = matchPieces(state.pieces, parsePieces(fen));
    setState({ fen, pieces, gone, noAnim: state.pendingDrop, pendingDrop: null });
  }

  const [selected, setSelected] = useState<Square | null>(null);
  const [drag, setDrag] = useState<{ id: number; from: Square } | null>(null);
  const [hover, setHover] = useState<Square | null>(null);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [promo, setPromo] = useState<{ from: Square; to: Square; color: "w" | "b" } | null>(null);
  const [shaking, setShaking] = useState(false);
  const pointer = useRef<{
    id: number;
    from: Square;
    x: number;
    y: number;
    dragging: boolean;
    wasSelected: boolean;
  } | null>(null);
  const rightStart = useRef<Square | null>(null);

  // deselect when the position changes or the board locks
  const [selFen, setSelFen] = useState(fen);
  if (selFen !== fen || (movable === null && selected)) {
    setSelFen(fen);
    if (selected) setSelected(null);
    if (promo && movable === null) setPromo(null);
  }

  // shake on wrong move
  const [lastShake, setLastShake] = useState(shakeKey);
  if (lastShake !== shakeKey) {
    setLastShake(shakeKey);
    setShaking(true);
  }
  useEffect(() => {
    if (!shaking) return;
    const t = setTimeout(() => setShaking(false), 380);
    return () => clearTimeout(t);
  }, [shaking]);

  // hint selects the piece, like Lichess
  const [lastHint, setLastHint] = useState<Square | null>(null);
  if ((hintSquare ?? null) !== lastHint) {
    setLastHint(hintSquare ?? null);
    if (hintSquare && movable) setSelected(hintSquare);
  }

  const pieceAt = useMemo(() => {
    const m = new Map<Square, PieceEl>();
    for (const p of state.pieces) m.set(p.square, p);
    return m;
  }, [state.pieces]);

  const flipped = orientation === "black";
  const pos = useCallback(
    (sq: Square): [number, number] => {
      const [x, y] = squareXY(sq);
      return flipped ? [7 - x, y] : [x, 7 - y];
    },
    [flipped],
  );

  const squareFromPoint = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const el = boardRef.current;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cx = Math.floor(((clientX - r.left) / r.width) * 8);
      const cy = Math.floor(((clientY - r.top) / r.height) * 8);
      if (cx < 0 || cx > 7 || cy < 0 || cy > 7) return null;
      return flipped ? xyToSquare(7 - cx, cy) : xyToSquare(cx, 7 - cy);
    },
    [flipped],
  );

  const tryMove = useCallback(
    (from: Square, to: Square, dropped: boolean) => {
      const piece = pieceAt.get(from);
      if (!piece) return;
      const legal = dests.get(from)?.includes(to);
      if (!legal) return;
      setSelected(null);
      if (piece.type === "p" && (to[1] === "8" || to[1] === "1")) {
        setPromo({ from, to, color: piece.color });
        return;
      }
      if (dropped) setState((s) => ({ ...s, pendingDrop: to }));
      onMove?.(from, to);
    },
    [dests, onMove, pieceAt],
  );

  const moveDragEl = (clientX: number, clientY: number) => {
    const el = dragElRef.current;
    const board = boardRef.current;
    if (!el || !board) return;
    const r = board.getBoundingClientRect();
    const size = r.width / 8;
    el.style.transform = `translate(${clientX - r.left - size / 2}px, ${clientY - r.top - size / 2}px) scale(1.12)`;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (!sq) return;
    if (e.button === 2) {
      rightStart.current = sq;
      return;
    }
    if (e.button !== 0) return;
    if (shapes.length) setShapes([]);
    if (promo) return;
    if (!movable) {
      onSquareClick?.(sq);
      return;
    }
    if (selected && selected !== sq && dests.get(selected)?.includes(sq)) {
      tryMove(selected, sq, false);
      return;
    }
    const piece = pieceAt.get(sq);
    if (piece && piece.color === movable && dests.has(sq)) {
      const wasSelected = selected === sq;
      setSelected(sq);
      pointer.current = { id: e.pointerId, from: sq, x: e.clientX, y: e.clientY, dragging: false, wasSelected };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      e.preventDefault();
    } else {
      setSelected(null);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.dragging) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 4) return;
      p.dragging = true;
      const piece = pieceAt.get(p.from);
      if (piece) setDrag({ id: piece.id, from: p.from });
    }
    moveDragEl(e.clientX, e.clientY);
    const sq = squareFromPoint(e.clientX, e.clientY);
    setHover((h) => (h === sq ? h : sq));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (e.button === 2) {
      const start = rightStart.current;
      rightStart.current = null;
      const end = squareFromPoint(e.clientX, e.clientY);
      if (!start || !end) return;
      const brush: Brush =
        (["green", "red", "blue", "yellow"] as Brush[])[
          (e.shiftKey || e.ctrlKey ? 1 : 0) + (e.altKey || e.metaKey ? 2 : 0)
        ];
      setShapes((list) => {
        const i = list.findIndex((s) => s.from === start && s.to === end);
        if (i >= 0) return list.filter((_, j) => j !== i);
        return [...list.filter((s) => !(s.from === start && s.to === end)), { from: start, to: end, brush }];
      });
      return;
    }
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    pointer.current = null;
    setHover(null);
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (p.dragging) {
      setDrag(null);
      if (sq && sq !== p.from) tryMove(p.from, sq, true);
      return;
    }
    if (sq === p.from && p.wasSelected) setSelected(null);
  };

  const onPointerCancel = () => {
    pointer.current = null;
    setDrag(null);
    setHover(null);
  };

  // Escape cancels a selection or promotion
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelected(null);
        setPromo(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const selDests = selected ? (dests.get(selected) ?? []) : [];
  const sqStyle = (sq: Square): React.CSSProperties => {
    const [x, y] = pos(sq);
    return { left: `${x * 12.5}%`, top: `${y * 12.5}%`, width: "12.5%", height: "12.5%" };
  };

  // Board squares as one SVG
  const squaresSvg = useMemo(() => {
    const rects = [];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const dark = (x + y) % 2 === 1;
        rects.push(
          <rect key={`${x}${y}`} x={x} y={y} width={1} height={1} fill={dark ? "var(--sq-dark)" : "var(--sq-light)"} />,
        );
      }
    }
    return (
      <svg viewBox="0 0 8 8" className="absolute inset-0 size-full" aria-hidden="true" shapeRendering="crispEdges">
        {rects}
      </svg>
    );
  }, []);

  const center = (sq: Square) => {
    const [x, y] = pos(sq);
    return [x + 0.5, y + 0.5];
  };

  const arrows: { from: Square; to: Square; color: string; key: string }[] = shapes
    .filter((s) => s.from !== s.to)
    .map((s) => ({ ...s, color: BRUSH[s.brush], key: `${s.from}${s.to}` }));
  for (const [from, to] of lessonArrows ?? []) {
    arrows.push({ from, to, color: "rgba(230, 143, 0, 0.85)", key: `l${from}${to}` });
  }
  if (hintArrow) arrows.push({ from: hintArrow[0], to: hintArrow[1], color: "rgba(40, 110, 200, 0.85)", key: "hint" });
  const circles = shapes.filter((s) => s.from === s.to);

  const transition = `transform ${animationMs}ms cubic-bezier(0.25, 0.8, 0.3, 1)`;

  return (
    <div
      className={`relative w-full select-none rounded-[22px] border-2 border-edge p-[3.6%] shadow-board ${shaking ? "animate-shake" : ""}`}
      style={{ touchAction: "none", background: "var(--frame)" }}
    >
      {accent && (
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-0 h-[1.1%] w-1/3 -translate-x-1/2 rounded-b-full transition-colors duration-300"
          style={{ background: accent }}
        />
      )}
      {coordinates && <FrameCoords flipped={flipped} />}
      <div className="relative aspect-square w-full">
      <div
        ref={boardRef}
        role="application"
        aria-label={ariaLabel}
        className={`absolute inset-0 overflow-hidden rounded-[8px] ${onSquareClick && !movable ? "cursor-pointer" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onContextMenu={(e) => e.preventDefault()}
      >
        {squaresSvg}

        {/* lesson marks: soft highlights, right and wrong taps */}
        {highlights?.map((sq) => (
          <div
            key={`hl${sq}`}
            className="pointer-events-none absolute"
            style={{ ...sqStyle(sq), background: "rgba(255, 200, 61, 0.5)", boxShadow: "inset 0 0 0 3px rgba(230, 143, 0, 0.9)" }}
          />
        ))}
        {marks?.map((m) => (
          <div
            key={`mk${m.square}${m.kind}`}
            className="pointer-events-none absolute animate-fade"
            style={{ ...sqStyle(m.square), background: m.kind === "good" ? "rgba(79, 154, 72, 0.55)" : "rgba(201, 48, 62, 0.5)" }}
          />
        ))}

        {/* highlights */}
        {lastMove &&
          lastMove.map((sq) => (
            <div key={`lm${sq}`} className="pointer-events-none absolute" style={{ ...sqStyle(sq), background: "var(--sq-last)" }} />
          ))}
        {selected && (
          <div className="pointer-events-none absolute" style={{ ...sqStyle(selected), background: "var(--sq-selected)" }} />
        )}
        {hintSquare && (
          <div className="pointer-events-none absolute" style={sqStyle(hintSquare)}>
            <div className="absolute inset-0 animate-pulse" style={{ boxShadow: "inset 0 0 0 4px var(--sq-hint)" }} />
          </div>
        )}
        {check && (
          <div
            className="pointer-events-none absolute"
            style={{
              ...sqStyle(check),
              background:
                "radial-gradient(ellipse at center, rgba(255,40,20,0.95) 0%, rgba(231,30,0,0.75) 28%, rgba(169,0,0,0) 80%)",
            }}
          />
        )}
        {selDests.map((sq) => {
          const occupied = pieceAt.has(sq);
          const isHover = hover === sq;
          return (
            <div key={`d${sq}`} className="pointer-events-none absolute" style={sqStyle(sq)}>
              {isHover ? (
                <div className="absolute inset-0" style={{ background: "var(--sq-selected)" }} />
              ) : occupied ? (
                <div
                  className="absolute inset-0"
                  style={{ background: "radial-gradient(transparent 0, transparent 79%, var(--sq-dot) 80%)" }}
                />
              ) : (
                <div className="absolute left-1/2 top-1/2 size-[30%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: "var(--sq-dot)" }} />
              )}
            </div>
          );
        })}
        {drag && hover && !selDests.includes(hover) && hover !== drag.from && (
          <div className="pointer-events-none absolute" style={{ ...sqStyle(hover), boxShadow: "inset 0 0 0 3px rgba(255,255,255,0.55)" }} />
        )}

        {/* captured pieces fade out */}
        {state.gone.map((p) => {
          const [x, y] = pos(p.square);
          return (
            <div
              key={`g${p.id}`}
              className="pointer-events-none absolute left-0 top-0"
              style={{
                width: "12.5%",
                height: "12.5%",
                transform: `translate(${x * 100}%, ${y * 100}%)`,
                animation: `fade ${animationMs}ms ease-out reverse forwards`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pieceSrc(p.color, p.type)} alt="" draggable={false} className="size-full" />
            </div>
          );
        })}

        {/* pieces */}
        {state.pieces.map((p) => {
          const [x, y] = pos(p.square);
          const isDragged = drag?.id === p.id;
          const grabbable = movable === p.color && dests.has(p.square);
          return (
            <div
              key={p.id}
              ref={isDragged ? dragElRef : undefined}
              className={`pointer-events-none absolute left-0 top-0 ${isDragged ? "z-20 drop-shadow-[0_8px_10px_rgba(0,0,0,0.35)]" : "z-10"}`}
              style={{
                width: "12.5%",
                height: "12.5%",
                transform: isDragged ? undefined : `translate(${x * 100}%, ${y * 100}%)`,
                transition: isDragged || state.noAnim === p.square ? "none" : transition,
                cursor: grabbable ? "grab" : undefined,
                willChange: "transform",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pieceSrc(p.color, p.type)} alt="" draggable={false} className="size-full" />
            </div>
          );
        })}

        {/* stars to collect */}
        {stars?.map((sq) => (
          <div key={`st${sq}`} className="pointer-events-none absolute z-[15] grid place-items-center" style={sqStyle(sq)}>
            <svg viewBox="0 0 24 24" className="size-[62%] animate-pop drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]" aria-hidden="true">
              <path
                d="M12 2.8l2.75 5.6 6.15.9-4.45 4.33 1.05 6.12L12 16.87l-5.5 2.9 1.05-6.13L3.1 9.3l6.15-.9L12 2.8z"
                fill="var(--sun)"
                stroke="var(--edge)"
                strokeWidth={1.6}
                strokeLinejoin="round"
              />
            </svg>
          </div>
        ))}

        {/* user drawings and hint arrow */}
        {(arrows.length > 0 || circles.length > 0) && (
          <svg viewBox="0 0 8 8" className="pointer-events-none absolute inset-0 z-30 size-full" aria-hidden="true">
            <defs>
              {arrows.map((a) => (
                <marker
                  key={`m${a.key}`}
                  id={`ah-${a.key}`}
                  orient="auto"
                  markerWidth="4"
                  markerHeight="4"
                  refX="2.05"
                  refY="2"
                  markerUnits="strokeWidth"
                >
                  <path d="M0,0 V4 L3,2 Z" fill={a.color} />
                </marker>
              ))}
            </defs>
            {circles.map((c) => {
              const [cx, cy] = center(c.from);
              return (
                <circle key={`c${c.from}`} cx={cx} cy={cy} r={0.45} fill="none" stroke={BRUSH[c.brush]} strokeWidth={0.07} />
              );
            })}
            {arrows.map((a) => {
              const [x1, y1] = center(a.from);
              const [x2, y2] = center(a.to);
              const len = Math.hypot(x2 - x1, y2 - y1);
              const sx = x1 + ((x2 - x1) / len) * 0.25;
              const sy = y1 + ((y2 - y1) / len) * 0.25;
              const ex = x2 - ((x2 - x1) / len) * 0.4;
              const ey = y2 - ((y2 - y1) / len) * 0.4;
              return (
                <line
                  key={a.key}
                  x1={sx}
                  y1={sy}
                  x2={ex}
                  y2={ey}
                  stroke={a.color}
                  strokeWidth={0.17}
                  strokeLinecap="round"
                  markerEnd={`url(#ah-${a.key})`}
                />
              );
            })}
          </svg>
        )}

      </div>

      {/* move feedback badge */}
      {badge && (
        <div key={badge.key} className="pointer-events-none absolute z-40" style={sqStyle(badge.square)}>
          <div
            className="absolute -right-[14%] -top-[14%] grid size-[46%] animate-pop place-items-center rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
            style={{ background: badge.kind === "good" ? "var(--good)" : "var(--bad)", border: "2px solid var(--edge)" }}
          >
            <svg viewBox="0 0 24 24" className="size-[62%]" fill="none" stroke="white" strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {badge.kind === "good" ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />}
            </svg>
          </div>
        </div>
      )}

      {/* promotion picker */}
      {promo && (
        <div
          className="absolute inset-0 z-50 animate-fade rounded-[6px] bg-black/35"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setPromo(null);
          }}
        >
          {PROMO_ROLES.map((role, i) => {
            const [x, y] = pos(promo.to);
            const dir = y === 0 ? 1 : -1;
            return (
              <button
                key={role}
                type="button"
                aria-label={`Promote to ${{ q: "queen", n: "knight", r: "rook", b: "bishop" }[role as "q"]}`}
                className="absolute grid place-items-center rounded-full bg-card/95 shadow-card hover:scale-105 hover:bg-card focus-visible:scale-105"
                style={{
                  left: `${x * 12.5}%`,
                  top: `${(y + dir * i) * 12.5}%`,
                  width: "12.5%",
                  height: "12.5%",
                }}
                onClick={() => {
                  const p = promo;
                  setPromo(null);
                  onMove?.(p.from, p.to, role);
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pieceSrc(promo.color, role)} alt="" className="size-[88%]" draggable={false} />
              </button>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}

function FrameCoords({ flipped }: { flipped: boolean }) {
  const files = flipped ? [...FILES].reverse() : [...FILES];
  const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const text = "font-mono font-semibold leading-none text-[clamp(7px,1.25vw,11px)]";
  return (
    <div aria-hidden="true" className="pointer-events-none">
      <div className="absolute inset-x-[3.6%] bottom-0 flex h-[3.6%] items-center">
        {files.map((f) => (
          <span key={f} className={`flex-1 text-center ${text}`} style={{ color: "var(--frame-coord)" }}>
            {f}
          </span>
        ))}
      </div>
      <div className="absolute inset-y-[3.6%] left-0 flex w-[3.6%] flex-col items-center">
        {ranks.map((r) => (
          <span key={r} className={`flex flex-1 items-center ${text}`} style={{ color: "var(--frame-coord)" }}>
            {r}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Convenience: legal destinations for a FEN. */
export function destsFromFen(fen: string): Map<Square, Square[]> {
  const c = new Chess(fen);
  const m = new Map<Square, Square[]>();
  for (const mv of c.moves({ verbose: true })) {
    const l = m.get(mv.from) ?? [];
    if (!l.includes(mv.to)) l.push(mv.to);
    m.set(mv.from, l);
  }
  return m;
}
