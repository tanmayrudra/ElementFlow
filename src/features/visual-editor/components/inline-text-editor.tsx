"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import type { ComponentNode } from "@/core/schema/node.schema";
import { useEditorStoreApi } from "../store/editor-store-context";

/** The prop each text-bearing element edits in place. */
export const INLINE_TEXT_PROP: Readonly<Record<string, string>> = {
  heading: "text",
  paragraph: "text",
  badge: "text",
  link: "text",
  button: "label",
  accordion: "title",
};

/**
 * Edits a text element where it sits on the canvas. The box copies the
 * element's font and colour, and the element is hidden underneath while
 * editing. Blur or Enter saves; Escape discards.
 */
export function InlineTextEditor({
  containerRef,
  node,
  onDone,
}: {
  containerRef: RefObject<HTMLElement | null>;
  node: ComponentNode;
  onDone: () => void;
}) {
  const store = useEditorStoreApi();
  const boxRef = useRef<HTMLDivElement>(null);
  const finished = useRef(false);
  // The latest typed text. Read on unmount, when the React handlers are gone.
  const draft = useRef<string | null>(null);
  const key = INLINE_TEXT_PROP[node.type];
  const original = typeof node.props[key] === "string" ? (node.props[key] as string) : "";

  // Saves once: on blur, on Enter, on unmount, or never after Escape.
  const commit = (save: boolean) => {
    if (finished.current) return;
    finished.current = true;
    if (save) {
      const next = (draft.current ?? original).trim();
      if (next && next !== original) {
        store.getState().updateNode(node.id, { props: { [key]: next } });
      }
    }
    onDone();
  };

  useLayoutEffect(() => {
    const container = containerRef.current;
    const box = boxRef.current;
    if (!container || !box) return;
    const target = container.querySelector<HTMLElement>(
      `[data-node-id="${CSS.escape(node.id)}"]`,
    );
    if (!target) {
      onDone();
      return;
    }

    const base = container.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const style = getComputedStyle(target);
    Object.assign(box.style, {
      left: `${rect.left - base.left + container.scrollLeft}px`,
      top: `${rect.top - base.top + container.scrollTop}px`,
      minWidth: `${Math.max(rect.width, 80)}px`,
      minHeight: `${rect.height}px`,
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      fontStyle: style.fontStyle,
      lineHeight: style.lineHeight,
      letterSpacing: style.letterSpacing,
      textAlign: style.textAlign,
      textTransform: style.textTransform,
      color: style.color,
    });

    const previousVisibility = target.style.visibility;
    target.style.visibility = "hidden";
    box.textContent = original;
    box.focus();
    const range = document.createRange();
    range.selectNodeContents(box);
    range.collapse(false);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);

    // Saves on a press outside the box. This runs before the click clears the
    // selection (which would unmount the box first), and it runs in capture
    // phase so it does not depend on focus.
    const onPress = (event: PointerEvent) => {
      if (!box.contains(event.target as Node)) commit(true);
    };
    document.addEventListener("pointerdown", onPress, true);

    return () => {
      document.removeEventListener("pointerdown", onPress, true);
      target.style.visibility = previousVisibility;
    };
    // The box is set up once per element. `original` is read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, node.id]);

  return (
    <div
      ref={boxRef}
      role="textbox"
      aria-label={`Edit ${node.type} text`}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      className="absolute z-20 cursor-text whitespace-pre-wrap rounded-sm bg-white/90 px-0.5 outline-2 outline-dashed outline-primary/70 outline-offset-2"
      onInput={(event) => {
        draft.current = event.currentTarget.innerText;
      }}
      onBlur={() => commit(true)}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          commit(false);
        } else if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          commit(true);
        }
      }}
    />
  );
}
