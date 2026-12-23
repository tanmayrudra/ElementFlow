"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  buildGradient,
  parseGradient,
  type GradientKind,
  type GradientParts,
} from "@/core/schema/gradient";
import type { Commit } from "./field-controls";

const DEFAULT_GRADIENT: GradientParts = {
  kind: "linear",
  angle: 135,
  from: "#4f46e5",
  to: "#ec4899",
};

/**
 * Gradient controls for the background. The only value it writes is a
 * validated gradient string built from a kind, an angle and two colours.
 */
export function GradientField({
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
  const parts = parseGradient(value);
  const draft = parts ?? DEFAULT_GRADIENT;
  const [error, setError] = useState<string | null>(null);

  const save = (next: GradientParts) => {
    const result = onCommit(buildGradient(next));
    setError(result.ok ? null : result.error);
  };

  if (!parts) {
    return (
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <Button
          size="sm"
          variant="secondary"
          className="w-full"
          onClick={() => save(DEFAULT_GRADIENT)}
        >
          Add gradient
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {label}
        {overridden ? <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" /> : null}
      </div>
      <div
        aria-hidden="true"
        className="h-8 rounded-md border"
        style={{ backgroundImage: buildGradient(draft) }}
      />
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor={`${id}-kind`} className="text-xs">Type</Label>
          <Select
            id={`${id}-kind`}
            className="h-8"
            value={draft.kind}
            onChange={(event) =>
              save({ ...draft, kind: event.target.value as GradientKind })
            }
          >
            <option value="linear">Linear</option>
            <option value="radial">Radial</option>
          </Select>
        </div>
        {draft.kind === "linear" ? (
          <div className="space-y-1">
            <Label htmlFor={`${id}-angle`} className="text-xs">Angle (deg)</Label>
            <Input
              id={`${id}-angle`}
              type="number"
              min={0}
              max={360}
              className="h-8"
              value={draft.angle}
              onChange={(event) => {
                const angle = Number(event.target.value);
                if (Number.isFinite(angle)) save({ ...draft, angle });
              }}
            />
          </div>
        ) : null}
        <div className="space-y-1">
          <Label htmlFor={`${id}-from`} className="text-xs">From</Label>
          <Input
            id={`${id}-from`}
            type="color"
            className="h-8 p-1"
            value={draft.from}
            onChange={(event) => save({ ...draft, from: event.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`${id}-to`} className="text-xs">To</Label>
          <Input
            id={`${id}-to`}
            type="color"
            className="h-8 p-1"
            value={draft.to}
            onChange={(event) => save({ ...draft, to: event.target.value })}
          />
        </div>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">{error}</p>
      ) : null}
      <Button size="sm" variant="ghost" className="w-full" onClick={() => onCommit("")}>
        Remove gradient
      </Button>
    </div>
  );
}
