"use client";

import { useState } from "react";
import {
  Box,
  Move3d,
  MoveHorizontal,
  MoveVertical,
  RotateCw,
  Scaling,
  Slash,
  type LucideIcon,
} from "lucide-react";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Commit } from "./field-controls";

/**
 * Every transform function with a single numeric argument, each with its
 * unit. translate(x, y) is handled as the two boxes "x" and "y" together.
 */
export const TRANSFORM_CONTROLS = [
  { key: "perspective", fn: "perspective", unit: "px", label: "Perspective (px)", icon: Box },
  { key: "x", fn: "translateX", unit: "px", label: "Move X (px)", icon: MoveHorizontal },
  { key: "y", fn: "translateY", unit: "px", label: "Move Y (px)", icon: MoveVertical },
  { key: "z", fn: "translateZ", unit: "px", label: "Move Z (px)", icon: Move3d },
  { key: "rotate", fn: "rotate", unit: "deg", label: "Rotate Z (deg)", icon: RotateCw },
  { key: "rotateX", fn: "rotateX", unit: "deg", label: "Rotate X (deg)", icon: RotateCw },
  { key: "rotateY", fn: "rotateY", unit: "deg", label: "Rotate Y (deg)", icon: RotateCw },
  { key: "scale", fn: "scale", unit: "", label: "Scale", icon: Scaling },
  { key: "scaleX", fn: "scaleX", unit: "", label: "Scale X", icon: Scaling },
  { key: "scaleY", fn: "scaleY", unit: "", label: "Scale Y", icon: Scaling },
  { key: "skewX", fn: "skewX", unit: "deg", label: "Skew X (deg)", icon: Slash },
  { key: "skewY", fn: "skewY", unit: "deg", label: "Skew Y (deg)", icon: Slash },
] as const satisfies readonly {
  key: string;
  fn: string;
  unit: string;
  label: string;
  icon: LucideIcon;
}[];

export type ControlKey = (typeof TRANSFORM_CONTROLS)[number]["key"];

export type TransformParts = Record<ControlKey, string> & {
  /** Any other transform functions (matrix, translate3d, skew, ...). */
  other: string;
};

const NUMBER = "(-?\\d*\\.?\\d+)";
const TRANSLATE_XY = new RegExp(`translate\\(\\s*${NUMBER}px\\s*(?:,\\s*${NUMBER}px\\s*)?\\)`);

function pattern(fn: string, unit: string) {
  return new RegExp(`${fn}\\(\\s*${NUMBER}${unit}\\s*\\)`);
}

/** Splits a transform value into the controls and the text they do not cover. */
export function parseTransform(value: string): TransformParts {
  let rest = value;
  const take = (regex: RegExp) => {
    const match = regex.exec(rest);
    if (!match) return null;
    rest = rest.replace(match[0], " ");
    return match;
  };

  const translate = take(TRANSLATE_XY);
  const parts = { other: "" } as TransformParts;
  for (const control of TRANSFORM_CONTROLS) {
    const match = take(pattern(control.fn, control.unit));
    parts[control.key] = match?.[1] ?? "";
  }
  // translate(x, y) fills the X and Y boxes; a single translateX/Y already set them.
  if (translate) {
    parts.x = translate[1] ?? parts.x;
    parts.y = translate[2] ?? parts.y;
  }
  parts.other = rest.replace(/\s+/g, " ").trim();
  return parts;
}

/** Joins the controls and other functions back into a transform value. */
export function buildTransform(parts: TransformParts): string {
  const out: string[] = [];
  const x = parts.x.trim();
  const y = parts.y.trim();
  if (x || y) out.push(`translate(${x || 0}px, ${y || 0}px)`);
  for (const control of TRANSFORM_CONTROLS) {
    if (control.key === "x" || control.key === "y") continue;
    const value = parts[control.key].trim();
    if (value) out.push(`${control.fn}(${value}${control.unit})`);
  }
  if (parts.other.trim()) out.push(parts.other.trim());
  return out.join(" ");
}

const DECIMAL = /^-?(\d+\.?\d*|\.\d+)?$/;

function NumberBox({
  id,
  label,
  icon: Icon,
  value,
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  icon: LucideIcon;
  value: string;
  placeholder: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="flex items-center gap-1.5 text-xs">
        <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
        {label}
      </Label>
      <Input
        id={id}
        inputMode="decimal"
        className="h-8"
        value={value}
        placeholder={placeholder}
        onChange={(event) => {
          if (DECIMAL.test(event.target.value)) onChange(event.target.value);
        }}
      />
    </div>
  );
}

/**
 * Transform as numeric controls for each transform function, plus a box for
 * anything else. The controls write the same single value the text form does,
 * so the export and preview need no change.
 */
export function TransformField({
  id,
  label,
  value,
  overridden,
  onCommit,
}: {
  id: string;
  label: string;
  value: string;
  overridden: boolean;
  onCommit: Commit<string>;
}) {
  const [parts, setParts] = useState<TransformParts>(() => parseTransform(value));
  const [error, setError] = useState<string | null>(null);

  // Follow changes made elsewhere (undo, another selection, the text box).
  // Adjusted during render, which React handles without an extra pass.
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    if (buildTransform(parts) !== value) setParts(parseTransform(value));
  }

  const update = (next: TransformParts) => {
    setParts(next);
    const result = onCommit(buildTransform(next));
    setError(result.ok ? null : result.error);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {label}
        {overridden ? <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" /> : null}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {TRANSFORM_CONTROLS.map((control) => (
          <NumberBox
            key={control.key}
            id={`${id}-${control.key}`}
            label={control.label}
            icon={control.icon}
            value={parts[control.key]}
            placeholder={control.unit === "" ? "1" : "0"}
            onChange={(next) => update({ ...parts, [control.key]: next })}
          />
        ))}
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-other`} className="text-xs">
          Other functions
        </Label>
        <Textarea
          id={`${id}-other`}
          rows={2}
          value={parts.other}
          placeholder="matrix(1, 0, 0, 1, 0, 0)"
          onChange={(event) => update({ ...parts, other: event.target.value })}
        />
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
