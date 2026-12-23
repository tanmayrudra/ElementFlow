"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/input";
import { ArrowDown, ArrowUp, ChevronDown, Copy, Trash2 } from "lucide-react";
import { TransformField } from "../inspector/transform-field";
import { Button } from "@/components/ui/button";
import {
  countOverrides,
  mergeResponsiveStyles,
} from "@/core/responsive/responsive-styles";
import { BREAKPOINT_LABELS } from "@/core/schema/breakpoint";
import type { ComponentNode } from "@/core/schema/node.schema";
import { NODE_DEFINITIONS } from "@/core/schema/node-types";
import type { StyleProperty, StyleValue } from "@/core/schema/style-properties";
import {
  CheckboxField,
  ColorField,
  FontFamilyField,
  SelectField,
  IconChoiceField,
  SizeField,
  TextField,
} from "../inspector/field-controls";
import { BackgroundImageField } from "../inspector/background-image-field";
import { BoxField } from "../inspector/box-field";
import { GradientField } from "../inspector/gradient-field";
import { IconPickerField } from "../inspector/icon-picker-field";
import { ImageSourceField } from "../inspector/image-source-field";
import { PROP_FIELDS, type PropFieldConfig } from "../inspector/prop-fields";
import {
  STYLE_SECTIONS,
  UNITLESS_PROPERTIES,
  type StyleFieldConfig,
} from "../inspector/style-fields";
import { useEditorStore } from "../store/editor-store-context";
import { selectSelectedNode } from "../store/editor.store";
import { NODE_ICONS } from "../utils/node-display";

/** Raw input → stored style value; blank clears the declaration. */
function toStyleValue(property: StyleProperty, raw: string): StyleValue | null {
  const value = raw.trim();
  if (!value) return null;
  if (UNITLESS_PROPERTIES.has(property) && /^-?\d*\.?\d+$/.test(value)) {
    return Number(value);
  }
  return value;
}

function propDisplayValue(node: ComponentNode, field: PropFieldConfig): string {
  const value = node.props[field.key];
  if (Array.isArray(value)) return value.join("\n");
  return value === undefined || value === null ? "" : String(value);
}

function PropField({
  node,
  field,
}: {
  node: ComponentNode;
  field: PropFieldConfig;
}) {
  const updateNode = useEditorStore((s) => s.updateNode);
  const id = `prop-${node.id}-${field.key}`;
  const set = (value: unknown) =>
    updateNode(node.id, { props: { [field.key]: value } });

  switch (field.kind) {
    case "image-source":
      return <ImageSourceField node={node} field={field} />;
    case "checkbox":
      return (
        <CheckboxField
          id={id}
          label={field.label}
          hint={field.hint}
          checked={node.props[field.key] === true}
          onCommit={set}
        />
      );
    case "icon":
      return (
        <IconPickerField
          id={id}
          label={field.label}
          hint={field.hint}
          value={propDisplayValue(node, field)}
          optional={field.optional}
          onCommit={(raw) => set(raw === "" && field.optional ? undefined : raw)}
        />
      );
    case "select":
      return (
        <SelectField
          id={id}
          label={field.label}
          hint={field.hint}
          value={propDisplayValue(node, field)}
          options={field.options ?? []}
          emptyLabel={field.optional ? field.emptyLabel : undefined}
          onCommit={(raw) => {
            // A blank choice on an optional select removes the prop.
            if (field.optional && raw === "") return set(undefined);
            return set(field.numeric ? Number(raw) : raw);
          }}
        />
      );
    case "number":
      return (
        <TextField
          id={id}
          label={field.label}
          hint={field.hint}
          value={propDisplayValue(node, field)}
          onCommit={(raw) => set(raw.trim() === "" ? undefined : Number(raw))}
        />
      );
    case "lines":
      return (
        <TextField
          id={id}
          label={field.label}
          hint={field.hint}
          multiline
          rows={4}
          value={propDisplayValue(node, field)}
          onCommit={(raw) =>
            set(
              raw
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean),
            )
          }
        />
      );
    default:
      return (
        <TextField
          id={id}
          label={field.label}
          hint={field.hint}
          placeholder={field.placeholder}
          multiline={field.kind === "textarea"}
          value={propDisplayValue(node, field)}
          onCommit={(raw) =>
            set(field.optional && raw === "" ? undefined : raw)
          }
        />
      );
  }
}

function StyleField({
  node,
  field,
}: {
  node: ComponentNode;
  field: StyleFieldConfig;
}) {
  const updateNode = useEditorStore((s) => s.updateNode);
  const breakpoint = useEditorStore((s) => s.breakpoint);

  const ownLayer =
    breakpoint === "desktop"
      ? node.styles.base
      : (node.styles.responsive?.[breakpoint] ?? {});
  const own = ownLayer[field.property];
  const effective = mergeResponsiveStyles(node.styles, breakpoint)[
    field.property
  ];

  const id = `style-${node.id}-${breakpoint}-${field.property}`;
  const value = own === undefined ? "" : String(own);
  const inherited = effective === undefined ? undefined : String(effective);
  const overridden = breakpoint !== "desktop" && own !== undefined;
  const commit = (raw: string) =>
    updateNode(node.id, {
      styles: { [field.property]: toStyleValue(field.property, raw) },
    });

  const FieldIcon = field.icon;
  const icon = FieldIcon ? (
    <FieldIcon aria-hidden="true" className="size-3.5 text-muted-foreground" />
  ) : undefined;

  if (field.kind === "font") {
    return (
      <FontFamilyField
        id={id}
        label={field.label}
        icon={icon}
        value={value}
        overridden={overridden}
        onCommit={commit}
      />
    );
  }
  if (field.kind === "box") {
    return (
      <BoxField
        id={id}
        label={field.label}
        value={value}
        overridden={overridden}
        placeholder={field.placeholder ?? "0"}
        onCommit={commit}
      />
    );
  }
  if (field.kind === "gradient") {
    return (
      <GradientField
        id={id}
        label={field.label}
        value={value}
        overridden={overridden}
        onCommit={commit}
      />
    );
  }
  if (field.kind === "transform") {
    return (
      <TransformField
        id={id}
        label={field.label}
        value={value}
        overridden={overridden}
        onCommit={commit}
      />
    );
  }
  if (field.kind === "icons") {
    return (
      <IconChoiceField
        id={id}
        label={field.label}
        icon={icon}
        value={value}
        choices={field.choices ?? []}
        overridden={overridden}
        onCommit={commit}
      />
    );
  }
  if (field.kind === "size") {
    return (
      <SizeField
        id={id}
        label={field.label}
        icon={icon}
        value={value}
        placeholder={field.placeholder}
        effective={inherited}
        overridden={overridden}
        onCommit={commit}
      />
    );
  }
  if (field.kind === "select") {
    return (
      <SelectField
        id={id}
        label={field.label}
        icon={icon}
        value={value}
        options={field.options ?? []}
        emptyLabel={inherited ? `Default (${inherited})` : "Default"}
        overridden={overridden}
        onCommit={commit}
      />
    );
  }
  if (field.kind === "color") {
    return (
      <ColorField
        id={id}
        label={field.label}
        icon={icon}
        value={value}
        effective={inherited}
        overridden={overridden}
        onCommit={commit}
      />
    );
  }
  if (field.kind === "image") {
    return (
      <BackgroundImageField
        id={id}
        label={field.label}
        value={value}
        overridden={overridden}
        onCommit={commit}
      />
    );
  }
  return (
    <TextField
      id={id}
      label={field.label}
      icon={icon}
      value={value}
      placeholder={inherited ?? field.placeholder}
      overridden={overridden}
      onCommit={commit}
    />
  );
}

function NodeInspector({ node }: { node: ComponentNode }) {
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const rootId = useEditorStore((s) => s.history.present.root.id);
  // One selector per action: selectors must return stable values.
  const updateNode = useEditorStore((s) => s.updateNode);
  const duplicateNode = useEditorStore((s) => s.duplicateNode);
  const removeNode = useEditorStore((s) => s.removeNode);
  const moveNodeBy = useEditorStore((s) => s.moveNodeBy);
  const clearOverrides = useEditorStore((s) => s.clearOverrides);
  const overrideCount = countOverrides(node.styles, breakpoint);

  const definition = NODE_DEFINITIONS[node.type];
  const Icon = NODE_ICONS[node.type];
  const isRoot = node.id === rootId;
  const display = mergeResponsiveStyles(node.styles, breakpoint).display;
  const context = {
    type: node.type,
    display: display === undefined ? undefined : String(display),
  };
  const propFields = PROP_FIELDS[node.type];

  return (
    <div className="divide-y">
      <div className="space-y-3 p-3">
        <div className="flex items-center gap-2">
          <Icon className="size-4 text-primary" aria-hidden="true" />
          <h2 className="flex-1 text-sm font-semibold">{definition.label}</h2>
          <div
            className="flex gap-0.5"
            role="toolbar"
            aria-label="Element actions"
          >
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Move up"
              title="Move up (Alt+↑)"
              disabled={isRoot}
              onClick={() => moveNodeBy(node.id, -1)}
            >
              <ArrowUp />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Move down"
              title="Move down (Alt+↓)"
              disabled={isRoot}
              onClick={() => moveNodeBy(node.id, 1)}
            >
              <ArrowDown />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Duplicate"
              title="Duplicate (Ctrl+D)"
              disabled={isRoot}
              onClick={() => duplicateNode(node.id)}
            >
              <Copy />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-7 hover:text-destructive"
              aria-label="Delete"
              title="Delete (Del)"
              disabled={isRoot}
              onClick={() => removeNode(node.id)}
            >
              <Trash2 />
            </Button>
          </div>
        </div>
        <TextField
          id={`name-${node.id}`}
          label="Layer name"
          value={node.name ?? ""}
          placeholder={definition.label}
          onCommit={(raw) => updateNode(node.id, { name: raw })}
        />
        {breakpoint !== "desktop" ? (
          <p
            role="note"
            className="rounded-md bg-primary-soft px-2.5 py-2 text-xs text-primary"
          >
            Editing <strong>{BREAKPOINT_LABELS[breakpoint]}</strong> overrides.
            Style changes apply at this width and below. Clear a field to
            inherit from larger screens.
            <span className="mt-1.5 flex items-center justify-between gap-2 border-t border-primary/15 pt-1.5">
              <span>
                {overrideCount === 0
                  ? "No overrides on this element."
                  : `${overrideCount} override${overrideCount === 1 ? "" : "s"} on this element.`}
              </span>
              {overrideCount > 0 ? (
                <button
                  type="button"
                  onClick={() => clearOverrides(node.id)}
                  className="rounded-sm font-medium underline underline-offset-2 hover:no-underline"
                >
                  Clear all
                </button>
              ) : null}
            </span>
          </p>
        ) : null}
      </div>

      {propFields.length > 0 ? (
        <section aria-label="Content" className="space-y-3 p-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Content
          </h3>
          {propFields.map((field) => (
            <PropField key={field.key} node={node} field={field} />
          ))}
        </section>
      ) : null}

      {STYLE_SECTIONS.map((section) => {
        const fields = section.fields.filter((f) => !f.when || f.when(context));
        if (fields.length === 0) return null;
        return (
          <details
            key={section.id}
            open={section.defaultOpen}
            className="group border-b last:border-b-0"
          >
            <summary className="flex cursor-pointer list-none select-none items-center justify-between gap-2 px-3 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
              {section.title}
              <ChevronDown
                className="size-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="grid grid-cols-2 gap-x-3 gap-y-3.5 px-3 pb-4">
              {fields.map((field) => (
                <div
                  key={field.property}
                  className={
                    field.kind === "color" ||
                    field.kind === "image" ||
                    field.kind === "size" ||
                    field.kind === "transform" ||
                    field.kind === "gradient" ||
                    field.kind === "box" ||
                    field.kind === "icons"
                      ? "col-span-2"
                      : undefined
                  }
                >
                  <StyleField node={node} field={field} />
                </div>
              ))}
            </div>
          </details>
        );
      })}
      <CustomCssSection key={node.id} node={node} />
    </div>
  );
}

/** Free-form declarations for this element, checked before they are applied. */
function CustomCssSection({ node }: { node: ComponentNode }) {
  const updateNode = useEditorStore((s) => s.updateNode);
  const stored = node.styles.custom ?? "";
  const [text, setText] = useState(stored);
  const [error, setError] = useState<string | null>(null);

  const apply = () => {
    if (text.trim() === stored.trim()) return;
    const result = updateNode(node.id, { customCss: text });
    setError(result.ok ? null : result.error);
  };

  return (
    <details className="group border-b last:border-b-0">
      <summary className="flex cursor-pointer list-none select-none items-center justify-between gap-2 px-3 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 [&::-webkit-details-marker]:hidden">
        Custom CSS
        <ChevronDown
          className="size-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="space-y-2 px-3 pb-4">
        <Label htmlFor={`custom-css-${node.id}`} className="text-xs text-muted-foreground">
          Declarations for this element only, one per line. Example: transition: all 0.2s;
        </Label>
        <Textarea
          id={`custom-css-${node.id}`}
          rows={5}
          spellCheck={false}
          className="font-mono text-xs"
          placeholder={"outline: 2px dashed #4f46e5;\nbox-shadow: 0 4px 12px rgb(0 0 0 / 0.1);"}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
          }}
          onBlur={apply}
          onKeyDown={(event) => {
            if ((event.metaKey || event.ctrlKey) && event.key === "Enter") apply();
          }}
        />
        {error ? (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Applied when you leave the box or press Ctrl+Enter. Selectors, url() and other at-rules are not allowed.
          </p>
        )}
      </div>
    </details>
  );
}

/** Right panel: inspector for the selected node. */
export function PropertiesPanel() {
  const node = useEditorStore(selectSelectedNode);
  const breakpoint = useEditorStore((s) => s.breakpoint);

  return (
    <aside
      aria-label="Properties"
      className="w-72 shrink-0 overflow-y-auto border-l bg-surface"
    >
      {node ? (
        // Keyed so field drafts never leak between nodes or breakpoints.
        <NodeInspector key={`${node.id}:${breakpoint}`} node={node} />
      ) : (
        <div className="p-4 text-sm text-muted-foreground">
          <h2 className="mb-1 font-semibold text-foreground">Properties</h2>
          Select an element on the canvas or in the Layers tab to edit it.
        </div>
      )}
    </aside>
  );
}
