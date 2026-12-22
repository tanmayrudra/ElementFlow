"use client";

import { ICONS } from "@/core/renderer/component-registry";
import { ICON_NAMES } from "@/core/schema/node-types";
import { cn } from "@/lib/utils";

/**
 * A grid of icon tiles. Each tile shows the icon, so the choice is made by
 * sight. Optional props get a "None" tile that removes the value.
 */
export function IconPickerField({
  label,
  hint,
  value,
  optional,
  onCommit,
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  optional?: boolean;
  onCommit: (raw: string) => void;
}) {
  return (
    <div className="space-y-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div role="group" aria-label={label} className="grid grid-cols-6 gap-1">
        {optional ? (
          <button
            type="button"
            aria-label="No icon"
            aria-pressed={value === ""}
            title="No icon"
            onClick={() => onCommit("")}
            className={cn(
              "inline-flex h-8 items-center justify-center rounded-md border text-[10px] text-muted-foreground hover:bg-muted",
              value === "" && "border-primary bg-primary-soft text-primary",
            )}
          >
            None
          </button>
        ) : null}
        {ICON_NAMES.map((name) => {
          const Icon = ICONS[name];
          const active = value === name;
          return (
            <button
              key={name}
              type="button"
              aria-label={name}
              aria-pressed={active}
              title={name}
              onClick={() => onCommit(name)}
              className={cn(
                "inline-flex h-8 items-center justify-center rounded-md border text-muted-foreground hover:bg-muted hover:text-foreground",
                active && "border-primary bg-primary-soft text-primary",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
