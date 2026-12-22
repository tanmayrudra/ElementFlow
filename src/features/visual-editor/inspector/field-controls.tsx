"use client";

import { useState, type ReactNode } from "react";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Minus, Plus, type LucideIcon } from "lucide-react";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { ActionResult } from "../store/editor.store";

/** Called with the raw input; returns whether the editor accepted it. */
export type Commit<T> = (value: T) => ActionResult;

interface ShellProps {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  /** True when this value is set on the active (non-desktop) breakpoint layer. */
  overridden?: boolean;
  /** Small icon shown before the label (typography and other grouped controls). */
  icon?: ReactNode;
  children: ReactNode;
}

function FieldShell({
  id,
  label,
  hint,
  error,
  overridden,
  icon,
  children,
}: ShellProps) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="flex items-center gap-1.5 text-xs">
        {icon}
        {label}
        {overridden ? (
          <>
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-primary"
            />
            <span className="sr-only">(overridden at this breakpoint)</span>
          </>
        ) : null}
      </Label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hint?: string, error?: string | null) {
  if (error) return `${id}-error`;
  return hint ? `${id}-hint` : undefined;
}

interface TextFieldProps extends Omit<ShellProps, "children" | "error"> {
  value: string;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  onCommit: Commit<string>;
}

/**
 * Text input with a local draft. Valid input is committed on every keystroke
 * (the store merges those into one undo step); invalid input stays in the box
 * with an error until it is fixed or the field loses focus.
 */
export function TextField({
  id,
  label,
  hint,
  icon,
  overridden,
  value,
  placeholder,
  multiline,
  rows = 3,
  onCommit,
}: TextFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (next: string) => {
    setDraft(next);
    const result = onCommit(next);
    setError(result.ok ? null : result.error);
  };
  const handleBlur = () => {
    setDraft(null);
    setError(null);
  };

  const shared = {
    id,
    value: draft ?? value,
    placeholder,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy(id, hint, error),
    onBlur: handleBlur,
  } as const;

  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      overridden={overridden}
      icon={icon}
    >
      {multiline ? (
        <Textarea
          {...shared}
          rows={rows}
          onChange={(event) => handleChange(event.target.value)}
        />
      ) : (
        <Input
          {...shared}
          className="h-8"
          onChange={(event) => handleChange(event.target.value)}
        />
      )}
    </FieldShell>
  );
}

interface SelectFieldProps extends Omit<ShellProps, "children" | "error"> {
  value: string;
  options: readonly string[];
  /** Label for the "no value" option, e.g. "Default (flex)". */
  emptyLabel?: string;
  onCommit: Commit<string>;
}

export function SelectField({
  id,
  label,
  hint,
  icon,
  overridden,
  value,
  options,
  emptyLabel,
  onCommit,
}: SelectFieldProps) {
  const [error, setError] = useState<string | null>(null);
  // Keep a stored value selectable even if it is not one of the presets.
  const all = value && !options.includes(value) ? [...options, value] : options;

  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      overridden={overridden}
      icon={icon}
    >
      <Select
        id={id}
        className="h-8"
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        onChange={(event) => {
          const result = onCommit(event.target.value);
          setError(result.ok ? null : result.error);
        }}
      >
        {emptyLabel !== undefined ? (
          <option value="">{emptyLabel}</option>
        ) : null}
        {all.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </Select>
    </FieldShell>
  );
}

interface CheckboxFieldProps {
  id: string;
  label: string;
  checked: boolean;
  hint?: string;
  onCommit: Commit<boolean>;
}

export function CheckboxField({
  id,
  label,
  checked,
  hint,
  onCommit,
}: CheckboxFieldProps) {
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          aria-describedby={describedBy(id, hint, error)}
          onChange={(event) => {
            const result = onCommit(event.target.checked);
            setError(result.ok ? null : result.error);
          }}
          className="size-4 accent-(--primary)"
        />
        <Label htmlFor={id} className="text-xs">
          {label}
        </Label>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface ColorFieldProps extends Omit<ShellProps, "children" | "error"> {
  value: string;
  /** Value inherited from a larger breakpoint, for the swatch and placeholder. */
  effective?: string;
  onCommit: Commit<string>;
}

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** Free-form value (hex, rgb(), token(...)) plus a native picker for hex colours. */
export function ColorField({
  id,
  label,
  hint,
  icon,
  overridden,
  value,
  effective,
  onCommit,
}: ColorFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const swatch =
    [value, effective].find((v) => v && HEX_COLOR.test(v)) ?? "#000000";

  const commit = (next: string) => {
    const result = onCommit(next);
    setError(result.ok ? null : result.error);
  };

  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      overridden={overridden}
      icon={icon}
    >
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={swatch}
          onChange={(event) => commit(event.target.value)}
          className={cn(
            "h-8 w-9 shrink-0 cursor-pointer rounded-md border border-input bg-surface p-0.5",
          )}
        />
        <Input
          id={id}
          className="h-8"
          value={draft ?? value}
          placeholder={effective ?? "#000000"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          onChange={(event) => {
            setDraft(event.target.value);
            commit(event.target.value);
          }}
          onBlur={() => {
            setDraft(null);
            setError(null);
          }}
        />
      </div>
    </FieldShell>
  );
}

/**
 * Font stacks available without loading anything. Each stack ends in a
 * generic family, so a missing font falls back to something readable.
 */
export const FONT_FAMILIES: readonly { label: string; value: string }[] = [
  { label: "System sans", value: "system-ui, sans-serif" },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { label: "Trebuchet", value: "'Trebuchet MS', sans-serif" },
  { label: "Georgia (serif)", value: "Georgia, 'Times New Roman', serif" },
  { label: "Palatino (serif)", value: "'Palatino Linotype', Palatino, serif" },
  { label: "Monospace", value: "ui-monospace, SFMono-Regular, Menlo, monospace" },
  { label: "Courier", value: "'Courier New', Courier, monospace" },
];

const CUSTOM_FONT = "__custom__";

/**
 * Font family: a predefined stack, or a custom family the user types. A custom
 * family is only used if it is installed on the reader's device or loaded by
 * the site; the editor does not download fonts.
 */
export function FontFamilyField({
  id,
  label,
  icon,
  hint,
  overridden,
  value,
  onCommit,
}: Omit<ShellProps, "children" | "error"> & {
  value: string;
  onCommit: Commit<string>;
}) {
  const preset = FONT_FAMILIES.find((font) => font.value === value);
  const [customMode, setCustomMode] = useState(value !== "" && !preset);
  const [error, setError] = useState<string | null>(null);
  const selectValue = customMode ? CUSTOM_FONT : (preset?.value ?? "");

  const apply = (next: string) => {
    const result = onCommit(next);
    setError(result.ok ? null : result.error);
  };

  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      overridden={overridden}
      icon={icon}
    >
      <Select
        id={id}
        className="h-8"
        value={selectValue}
        onChange={(event) => {
          const next = event.target.value;
          if (next === CUSTOM_FONT) {
            setCustomMode(true);
            return;
          }
          setCustomMode(false);
          apply(next);
        }}
      >
        <option value="">Inherit</option>
        {FONT_FAMILIES.map((font) => (
          <option key={font.value} value={font.value}>
            {font.label}
          </option>
        ))}
        <option value={CUSTOM_FONT}>Custom font…</option>
      </Select>
      {customMode ? (
        <Input
          aria-label={`${label}, custom font`}
          className="h-8"
          placeholder="e.g. 'Playfair Display', serif"
          value={value}
          onChange={(event) => apply(event.target.value)}
        />
      ) : null}
    </FieldShell>
  );
}

const SIZE_VALUE = /^(-?\d*\.?\d+)(px|rem|em)?$/;

/**
 * Font size with − and + steppers. Steps are 1px, or 0.125 for rem/em values.
 * An empty field steps from the inherited size.
 */
export function SizeField({
  id,
  label,
  icon,
  hint,
  overridden,
  value,
  placeholder,
  effective,
  onCommit,
}: Omit<ShellProps, "children" | "error"> & {
  value: string;
  placeholder?: string;
  /** Size inherited from a larger breakpoint or the element's default. */
  effective?: string;
  onCommit: Commit<string>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = draft ?? value;

  const apply = (next: string) => {
    setDraft(null);
    const result = onCommit(next);
    setError(result.ok ? null : result.error);
  };

  const step = (direction: 1 | -1) => {
    const source = SIZE_VALUE.exec(current.trim()) ?? SIZE_VALUE.exec(effective ?? "16px");
    if (!source) return;
    const unit = source[2] ?? "px";
    const amount = Number(source[1]);
    const delta = unit === "px" ? 1 : 0.125;
    const next = Math.max(delta, Math.round((amount + direction * delta) * 1000) / 1000);
    apply(`${next}${unit}`);
  };

  const stepperClass =
    "inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-input text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50";

  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      overridden={overridden}
      icon={icon}
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={`Decrease ${label.toLowerCase()}`}
          className={stepperClass}
          onClick={() => step(-1)}
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <Input
          id={id}
          className="h-8 text-center"
          value={current}
          placeholder={effective ?? placeholder}
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            setDraft(event.target.value);
            const result = onCommit(event.target.value);
            setError(result.ok ? null : result.error);
          }}
          onBlur={() => setDraft(null)}
        />
        <button
          type="button"
          aria-label={`Increase ${label.toLowerCase()}`}
          className={stepperClass}
          onClick={() => step(1)}
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
    </FieldShell>
  );
}

export interface IconChoice {
  value: string;
  label: string;
  icon: LucideIcon;
}

/**
 * A row of icon buttons for a small set of values. Choosing the active
 * button again clears the property back to its inherited value.
 */
export function IconChoiceField({
  id,
  label,
  icon,
  hint,
  overridden,
  value,
  choices,
  onCommit,
}: Omit<ShellProps, "children" | "error"> & {
  value: string;
  choices: readonly IconChoice[];
  onCommit: Commit<string>;
}) {
  const [error, setError] = useState<string | null>(null);

  const choose = (next: string) => {
    const result = onCommit(next === value ? "" : next);
    setError(result.ok ? null : result.error);
  };

  return (
    <FieldShell
      id={id}
      label={label}
      hint={hint}
      error={error}
      overridden={overridden}
      icon={icon}
    >
      <div role="group" aria-label={label} className="flex gap-1">
        {choices.map((choice) => {
          const active = choice.value === value;
          const Icon = choice.icon;
          return (
            <button
              key={choice.value}
              type="button"
              title={choice.label}
              aria-label={choice.label}
              aria-pressed={active}
              onClick={() => choose(choice.value)}
              className={cn(
                "inline-flex h-8 flex-1 items-center justify-center rounded-md border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                active && "border-primary bg-primary-soft text-primary",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </FieldShell>
  );
}
