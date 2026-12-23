import type { LucideIcon } from "lucide-react";
import {
  ALargeSmall,
  AlignLeft,
  AlignCenter,
  AlignHorizontalDistributeCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignHorizontalSpaceAround,
  AlignHorizontalSpaceBetween,
  AlignJustify,
  AlignRight,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  Baseline,
  Bold,
  CaseUpper,
  StretchVertical,
  Italic,
  MoveVertical,
  Spline,
  Type,
  Underline,
} from "lucide-react";
import type { NodeType } from "@/core/schema/node-types";
import type { StyleProperty } from "@/core/schema/style-properties";

export interface StyleFieldContext {
  type: NodeType;
  /** Effective `display` at the active breakpoint. */
  display: string | undefined;
}

export interface StyleFieldConfig {
  property: StyleProperty;
  label: string;
  kind: "text" | "select" | "color" | "image" | "font" | "size" | "icons" | "transform" | "gradient" | "box";
  /** Icon choices for kind "icons". */
  choices?: readonly { value: string; label: string; icon: LucideIcon }[];
  /** Icon shown before the label. */
  icon?: LucideIcon;
  options?: readonly string[];
  placeholder?: string;
  /** Hide the field unless this returns true. */
  when?: (context: StyleFieldContext) => boolean;
}

export interface StyleSectionConfig {
  id: string;
  title: string;
  defaultOpen: boolean;
  fields: readonly StyleFieldConfig[];
}

/** Containers choose a fixed max width or "none", which makes them fluid (full width). */
const isContainer = ({ type }: StyleFieldContext) => type === "container";
const isNotContainer = ({ type }: StyleFieldContext) => type !== "container";

const isFlex = ({ display }: StyleFieldContext) =>
  display === "flex" || display === "inline-flex";
const isGrid = ({ display }: StyleFieldContext) =>
  display === "grid" || display === "inline-grid";

/** Effects and motion apply to every element except the layout containers. */
const isNotLayoutContainer = ({ type }: StyleFieldContext) =>
  type !== "section" && type !== "container" && type !== "flex";

/** Elements that cannot show text (an image, a divider): their text and text-colour fields stay hidden. */
const isTextual = ({ type }: StyleFieldContext) => type !== "image" && type !== "divider";

const TEXT_PROPERTIES: ReadonlySet<string> = new Set([
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "lineHeight",
  "letterSpacing",
  "textAlign",
  "textTransform",
  "textDecoration",
  "color",
  "caretColor",
  "accentColor",
]);

const SECTIONS: readonly StyleSectionConfig[] = [
  {
    id: "layout",
    title: "Layout",
    defaultOpen: true,
    fields: [
      {
        property: "display",
        label: "Display",
        kind: "select",
        options: ["block", "flex", "grid", "inline-block", "inline", "none"],
      },
      {
        property: "flexDirection",
        label: "Direction",
        kind: "select",
        options: ["row", "column", "row-reverse", "column-reverse"],
        when: isFlex,
      },
      {
        property: "flexWrap",
        label: "Wrap",
        kind: "select",
        options: ["nowrap", "wrap"],
        when: isFlex,
      },
      {
        property: "justifyContent",
        label: "Justify",
        kind: "icons",
        choices: [
          { value: "flex-start", label: "Start", icon: AlignHorizontalJustifyStart },
          { value: "center", label: "Center", icon: AlignHorizontalJustifyCenter },
          { value: "flex-end", label: "End", icon: AlignHorizontalJustifyEnd },
          { value: "space-between", label: "Space between", icon: AlignHorizontalSpaceBetween },
          { value: "space-around", label: "Space around", icon: AlignHorizontalSpaceAround },
          { value: "space-evenly", label: "Space evenly", icon: AlignHorizontalDistributeCenter },
        ],
        when: (c) => isFlex(c) || isGrid(c),
      },
      {
        property: "alignItems",
        label: "Align items",
        kind: "icons",
        choices: [
          { value: "stretch", label: "Stretch", icon: StretchVertical },
          { value: "flex-start", label: "Start", icon: AlignVerticalJustifyStart },
          { value: "center", label: "Center", icon: AlignVerticalJustifyCenter },
          { value: "flex-end", label: "End", icon: AlignVerticalJustifyEnd },
          { value: "baseline", label: "Baseline", icon: Baseline },
        ],
        when: (c) => isFlex(c) || isGrid(c),
      },
      {
        property: "gap",
        label: "Gap",
        kind: "text",
        placeholder: "16px",
        when: (c) => isFlex(c) || isGrid(c),
      },
      {
        property: "gridTemplateColumns",
        label: "Columns",
        kind: "text",
        placeholder: "repeat(3, 1fr)",
        when: isGrid,
      },
      { property: "width", label: "Width", kind: "text", placeholder: "auto" },
      {
        property: "height",
        label: "Height",
        kind: "text",
        placeholder: "auto",
      },
      {
        property: "maxWidth",
        label: "Max width",
        kind: "text",
        placeholder: "none",
        when: isNotContainer,
      },
      {
        property: "maxWidth",
        label: "Width mode",
        kind: "select",
        options: ["1170px", "1280px", "960px", "none"],
        when: isContainer,
      },
      {
        property: "minHeight",
        label: "Min height",
        kind: "text",
        placeholder: "0",
      },
      {
        property: "objectFit",
        label: "Object fit",
        kind: "select",
        options: ["cover", "contain", "fill", "none"],
        when: ({ type }) => type === "image",
      },
    ],
  },
  {
    id: "position",
    title: "Position",
    defaultOpen: false,
    fields: [
      {
        property: "position",
        label: "Position",
        kind: "select",
        options: ["static", "relative", "absolute", "fixed", "sticky"],
      },
      { property: "top", label: "Top", kind: "text", placeholder: "0" },
      { property: "right", label: "Right", kind: "text", placeholder: "0" },
      { property: "bottom", label: "Bottom", kind: "text", placeholder: "0" },
      { property: "left", label: "Left", kind: "text", placeholder: "0" },
      { property: "zIndex", label: "Z-index", kind: "text", placeholder: "auto" },
    ],
  },
  {
    id: "spacing",
    title: "Spacing",
    defaultOpen: true,
    fields: [
      {
        property: "margin",
        label: "Margin",
        kind: "box",
        placeholder: "0 auto",
      },
      {
        property: "padding",
        label: "Padding",
        kind: "box",
        placeholder: "16px 24px",
      },
    ],
  },
  {
    id: "typography",
    title: "Typography",
    defaultOpen: true,
    fields: [
      {
        property: "fontFamily",
        label: "Font family",
        kind: "font",
        icon: Type,
      },
      {
        property: "fontSize",
        label: "Font size",
        kind: "size",
        placeholder: "16px",
        icon: ALargeSmall,
      },
      {
        property: "fontWeight",
        label: "Weight",
        kind: "select",
        options: ["300", "400", "500", "600", "700", "800"],
        icon: Bold,
      },
      {
        property: "fontStyle",
        label: "Style",
        kind: "select",
        options: ["normal", "italic", "oblique"],
        icon: Italic,
      },
      {
        property: "lineHeight",
        label: "Line height",
        kind: "text",
        placeholder: "1.5",
        icon: MoveVertical,
      },
      {
        property: "letterSpacing",
        label: "Letter spacing",
        kind: "text",
        placeholder: "0",
        icon: Spline,
      },
      {
        property: "textAlign",
        label: "Text align",
        kind: "icons",
        choices: [
          { value: "left", label: "Left", icon: AlignLeft },
          { value: "center", label: "Center", icon: AlignCenter },
          { value: "right", label: "Right", icon: AlignRight },
          { value: "justify", label: "Justify", icon: AlignJustify },
        ],
        icon: AlignLeft,
      },
      {
        property: "textTransform",
        label: "Transform",
        kind: "select",
        options: ["none", "uppercase", "lowercase", "capitalize"],
        icon: CaseUpper,
      },
      {
        property: "textDecoration",
        label: "Decoration",
        kind: "select",
        options: ["none", "underline", "line-through"],
        icon: Underline,
      },
    ],
  },
  {
    id: "colors",
    title: "Colors and background",
    defaultOpen: true,
    fields: [
      { property: "color", label: "Text color", kind: "color" },
      { property: "backgroundColor", label: "Background", kind: "color" },
      { property: "backgroundGradient", label: "Gradient", kind: "gradient" },
      { property: "backgroundImage", label: "Background image", kind: "image" },
      { property: "borderColor", label: "Border color", kind: "color" },
      { property: "outlineColor", label: "Outline color", kind: "color" },
      { property: "accentColor", label: "Accent color", kind: "color" },
      { property: "caretColor", label: "Caret color", kind: "color" },
      { property: "opacity", label: "Opacity", kind: "text", placeholder: "1" },
    ],
  },
  {
    id: "motion",
    title: "Effects and motion",
    defaultOpen: false,
    fields: [
      {
        property: "animation",
        label: "Animation",
        kind: "select",
        options: [
          "fade-in 0.6s ease-out both",
          "slide-up 0.6s ease-out both",
          "zoom-in 0.4s ease-out both",
          "spin 1s linear infinite",
          "pulse 2s ease-in-out infinite",
          "bounce 1.2s ease-in-out infinite",
        ],
        when: isNotLayoutContainer,
      },
      {
        property: "transition",
        label: "Transition",
        kind: "text",
        placeholder: "all 0.2s ease",
        when: isNotLayoutContainer,
      },
      {
        property: "transform",
        label: "Transform",
        kind: "transform",
        placeholder: "translateY(-4px) scale(1.02)",
      },
      {
        property: "transformOrigin",
        label: "Transform origin",
        kind: "text",
        placeholder: "center",
      },
      {
        property: "filter",
        label: "Filter",
        kind: "text",
        placeholder: "blur(4px) brightness(1.1)",
        when: isNotLayoutContainer,
      },
      {
        property: "backdropFilter",
        label: "Backdrop filter",
        kind: "text",
        placeholder: "blur(8px)",
        when: isNotLayoutContainer,
      },
      {
        property: "mixBlendMode",
        label: "Blend mode",
        kind: "select",
        options: ["normal", "multiply", "screen", "overlay", "darken", "lighten"],
        when: isNotLayoutContainer,
      },
      {
        property: "cursor",
        label: "Cursor",
        kind: "select",
        options: ["pointer", "default", "not-allowed", "grab", "text", "help"],
        when: isNotLayoutContainer,
      },
      {
        property: "outline",
        label: "Outline",
        kind: "text",
        placeholder: "2px solid #4f46e5",
        when: isNotLayoutContainer,
      },
      {
        property: "outlineOffset",
        label: "Outline offset",
        kind: "text",
        placeholder: "2px",
        when: isNotLayoutContainer,
      },
    ],
  },
  {
    id: "borders",
    title: "Borders and shadow",
    defaultOpen: false,
    fields: [
      {
        property: "border",
        label: "Border",
        kind: "text",
        placeholder: "1px solid #e5e7eb",
      },
      {
        property: "borderWidth",
        label: "Border width",
        kind: "text",
        placeholder: "1px",
      },
      {
        property: "borderStyle",
        label: "Border style",
        kind: "select",
        options: ["none", "solid", "dashed", "dotted", "double"],
      },
      {
        property: "borderRadius",
        label: "Radius",
        kind: "text",
        placeholder: "8px",
      },
      {
        property: "boxShadow",
        label: "Shadow",
        kind: "text",
        placeholder: "0 1px 3px rgb(0 0 0 / 0.1)",
      },
    ],
  },
];

export const STYLE_SECTIONS: readonly StyleSectionConfig[] = SECTIONS.map((section) => ({
  ...section,
  fields: section.fields.map((field) =>
    TEXT_PROPERTIES.has(field.property) && !field.when
      ? { ...field, when: isTextual }
      : field,
  ),
}));

/** Properties whose numeric values are stored as numbers (unitless in CSS). */
export const UNITLESS_PROPERTIES: ReadonlySet<StyleProperty> = new Set([
  "fontWeight",
  "lineHeight",
  "opacity",
  "zIndex",
  "flexGrow",
  "flexShrink",
]);
