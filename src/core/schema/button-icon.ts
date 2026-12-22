import type { ComponentDocument } from "./component.schema";
import type { ComponentNode } from "./node.schema";
import type { StyleMap } from "./style-properties";

/*
 * A button with an icon lays its icon and label out in a row, centred, with a
 * small gap. The preview and every export use this one rule, so an existing
 * button gets the same spacing as a new one. Styles the user has set win.
 */

export const BUTTON_ICON_LAYOUT: StyleMap = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "0.5em",
};

export function buttonHasIcon(node: ComponentNode): boolean {
  return node.type === "button" && typeof node.props.icon === "string";
}

/** The node with the icon row layout added as defaults, when it has an icon. */
export function withButtonIconLayout(node: ComponentNode): ComponentNode {
  if (!buttonHasIcon(node)) return node;
  return {
    ...node,
    styles: {
      ...node.styles,
      base: { ...BUTTON_ICON_LAYOUT, ...node.styles.base },
    },
  };
}

/** The whole document with the icon row layout applied to every icon button. */
export function applyButtonIconLayout(document: ComponentDocument): ComponentDocument {
  const mapNode = (node: ComponentNode): ComponentNode => {
    const next = withButtonIconLayout(node);
    return next.children.length === 0
      ? next
      : { ...next, children: next.children.map(mapNode) };
  };
  return { ...document, root: mapNode(document.root) };
}
