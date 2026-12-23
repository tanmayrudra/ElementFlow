"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import type { Commit } from "./field-controls";

export interface BoxSides {
  top: string;
  right: string;
  bottom: string;
  left: string;
}

/** One length: 0, a number with a unit, a percentage, or auto. No spaces, no functions. */
const TOKEN = /^(0|-?\d*\.?\d+(px|em|rem|%|vh|vw)|auto)$/;

/** Splits a 1–4 value margin or padding shorthand into its sides, or null when it has other forms. */
export function parseBox(value: string): BoxSides | null {
  const tokens = value.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 4) return null;
  if (!tokens.every((token) => TOKEN.test(token))) return null;
  const [a, b = a, c = a, d = b] =
    tokens.length === 1
      ? [tokens[0], tokens[0], tokens[0], tokens[0]]
      : tokens.length === 2
        ? [tokens[0], tokens[1], tokens[0], tokens[1]]
        : tokens.length === 3
          ? [tokens[0], tokens[1], tokens[2], tokens[1]]
          : tokens;
  return { top: a, right: b, bottom: c, left: d };
}

const BLANK: BoxSides = { top: "", right: "", bottom: "", left: "" };

/** An empty value is four blank sides; anything else is parsed (or null when it cannot be shown). */
function sidesFor(value: string): BoxSides | null {
  return value.trim() === "" ? BLANK : parseBox(value);
}

/** The shortest CSS shorthand for four sides. Blank sides become 0. Blank everywhere is "". */
export function buildBox(sides: BoxSides): string {
  const s = {
    top: sides.top.trim() || "0",
    right: sides.right.trim() || "0",
    bottom: sides.bottom.trim() || "0",
    left: sides.left.trim() || "0",
  };
  if (!sides.top.trim() && !sides.right.trim() && !sides.bottom.trim() && !sides.left.trim()) {
    return "";
  }
  if (s.top === s.right && s.right === s.bottom && s.bottom === s.left) return s.top;
  if (s.top === s.bottom && s.right === s.left) return `${s.top} ${s.right}`;
  if (s.right === s.left) return `${s.top} ${s.right} ${s.bottom}`;
  return `${s.top} ${s.right} ${s.bottom} ${s.left}`;
}

const SIDE_LABELS: [keyof BoxSides, string][] = [
  ["top", "Top"],
  ["right", "Right"],
  ["bottom", "Bottom"],
  ["left", "Left"],
];

/**
 * One block for margin or padding: four side inputs that write a single
 * shorthand value. A value the side inputs cannot show (such as calc()) is
 * edited in one text box instead, so nothing is lost.
 */
export function BoxField({
  id,
  label,
  value,
  overridden,
  placeholder,
  onCommit,
}: {
  id: string;
  label: string;
  value: string;
  overridden: boolean;
  placeholder: string;
  onCommit: Commit<string>;
}) {
  // Side inputs are edited locally and saved only when every side is a valid
  // length, so half-typed values (such as "12" before "px") never reach the store.
  const stored = sidesFor(value);
  const [sides, setSides] = useState<BoxSides | null>(stored);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    setSides(sidesFor(value));
  }
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState<string | null>(null);
  if (value !== seen) setDraft(value);

  const save = (raw: string) => {
    const result = onCommit(raw);
    setError(result.ok ? null : result.error);
  };

  const editSide = (side: keyof BoxSides, text: string) => {
    if (!sides) return;
    const next = { ...sides, [side]: text };
    setSides(next);
    const bad = Object.values(next).find((v) => v.trim() && !TOKEN.test(v.trim()));
    if (bad !== undefined) {
      setError(`"${bad.trim()}" is not a length. Use 12px, 1.5rem, 50%, 0 or auto.`);
      return;
    }
    setError(null);
    save(buildBox(next));
  };

  return (
    <fieldset className="space-y-1.5">
      <legend className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {label}
        {overridden ? <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" /> : null}
      </legend>
      {sides ? (
        <div className="grid grid-cols-4 gap-1.5">
          {SIDE_LABELS.map(([side, sideLabel]) => (
            <div key={side} className="space-y-1">
              <label htmlFor={`${id}-${side}`} className="block text-center text-[10px] uppercase text-muted-foreground">
                {sideLabel}
              </label>
              <Input
                id={`${id}-${side}`}
                className="h-8 px-1.5 text-center text-xs"
                value={sides[side]}
                placeholder="0"
                onChange={(event) => editSide(side, event.target.value)}
              />
            </div>
          ))}
        </div>
      ) : (
        <Input
          id={`${id}-text`}
          className="h-8"
          value={draft}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => save(draft)}
        />
      )}
      {error ? (
        <p role="alert" className="text-xs text-destructive">{error}</p>
      ) : sides ? null : (
        <p className="text-xs text-muted-foreground">
          Custom value. Edit it here; the side boxes return when it is a plain length.
        </p>
      )}
    </fieldset>
  );
}
