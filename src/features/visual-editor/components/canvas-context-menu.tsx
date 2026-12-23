"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Paintbrush,
  PaintRoller,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { useEditorStoreApi, useEditorStore } from "../store/editor-store-context";
import type { ActionResult } from "../store/editor.store";

export interface CanvasMenuTarget {
  /** Viewport coordinates of the right-click. */
  x: number;
  y: number;
  nodeId: string;
}

interface CanvasContextMenuProps extends CanvasMenuTarget {
  onClose: () => void;
}

interface MenuItem {
  key: string;
  label: string;
  icon: LucideIcon;
  disabled: boolean;
  danger?: boolean;
  run: () => ActionResult;
  /** Shown after a successful run. */
  done?: string;
}

const MENU_WIDTH = 208;
const EDGE_GAP = 8;

/**
 * Right-click menu for a canvas element. It acts on the element that was
 * right-clicked. The root element can be neither copied, duplicated, moved nor
 * deleted, so those items are disabled for it.
 */
export function CanvasContextMenu({ x, y, nodeId, onClose }: CanvasContextMenuProps) {
  const store = useEditorStoreApi();
  const toast = useToast();
  const rootId = useEditorStore((s) => s.history.present.root.id);
  const hasClipboard = useEditorStore((s) => s.clipboard !== null);
  const hasStyleClipboard = useEditorStore((s) => s.styleClipboard !== null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isRoot = nodeId === rootId;

  const items: MenuItem[] = [
    {
      key: "copy",
      label: "Copy",
      icon: Copy,
      disabled: isRoot,
      run: () => store.getState().copyNode(nodeId),
      done: "Element copied",
    },
    {
      key: "paste",
      label: isRoot ? "Paste inside" : "Paste after",
      icon: ClipboardPaste,
      disabled: !hasClipboard,
      run: () => store.getState().pasteNode(nodeId),
      done: "Element pasted",
    },
    {
      key: "copy-style",
      label: "Copy style",
      icon: Paintbrush,
      disabled: false,
      run: () => store.getState().copyStyle(nodeId),
      done: "Style copied",
    },
    {
      key: "paste-style",
      label: "Paste style",
      icon: PaintRoller,
      disabled: !hasStyleClipboard,
      run: () => store.getState().pasteStyle(nodeId),
      done: "Style applied",
    },
    {
      key: "duplicate",
      label: "Duplicate",
      icon: CopyPlus,
      disabled: isRoot,
      run: () => store.getState().duplicateNode(nodeId),
      done: "Element duplicated",
    },
    {
      key: "up",
      label: "Move up",
      icon: ArrowUp,
      disabled: isRoot,
      run: () => store.getState().moveNodeBy(nodeId, -1),
    },
    {
      key: "down",
      label: "Move down",
      icon: ArrowDown,
      disabled: isRoot,
      run: () => store.getState().moveNodeBy(nodeId, 1),
    },
    {
      key: "delete",
      label: "Delete",
      icon: Trash2,
      disabled: isRoot,
      danger: true,
      run: () => store.getState().removeNode(nodeId),
      done: "Element deleted",
    },
  ];

  // Keep the menu inside the window: measure once it is rendered and nudge it.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const { offsetWidth, offsetHeight } = menu;
    const left = Math.max(EDGE_GAP, Math.min(x, window.innerWidth - offsetWidth - EDGE_GAP));
    const top = Math.max(EDGE_GAP, Math.min(y, window.innerHeight - offsetHeight - EDGE_GAP));
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
  }, [x, y]);

  // Focus the first enabled item when the menu opens.
  useEffect(() => {
    menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();
  }, []);

  // Close on any press outside the menu, and when the page scrolls or resizes.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
    };
    const onDismiss = () => onClose();
    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("resize", onDismiss);
    window.addEventListener("scroll", onDismiss, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("resize", onDismiss);
      window.removeEventListener("scroll", onDismiss, true);
    };
  }, [onClose]);

  function runItem(item: MenuItem) {
    if (item.disabled) return;
    const result = item.run();
    onClose();
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (item.done) toast.success(item.done);
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const buttons = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)') ?? [],
    );
    if (buttons.length === 0) return;
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const step = event.key === "ArrowDown" ? 1 : -1;
    const next = (current + step + buttons.length) % buttons.length;
    buttons[next]?.focus();
  }

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label="Element actions"
      data-testid="canvas-context-menu"
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
      style={{ position: "fixed", left: x, top: y, width: MENU_WIDTH }}
      className="z-50 rounded-md border bg-surface p-1 text-sm text-surface-foreground shadow-lg"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={() => runItem(item)}
            className={
              "flex w-full items-center gap-2 rounded px-2.5 py-2 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none disabled:opacity-50 " +
              (item.danger ? "text-destructive" : "")
            }
          >
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {item.label}
          </button>
        );
      })}
    </div>,
    document.body,
  );
}
