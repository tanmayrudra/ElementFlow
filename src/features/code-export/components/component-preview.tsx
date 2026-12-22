"use client";

import type { ComponentDocument } from "@/core/schema/component.schema";
import { useGeneratedExport } from "../hooks/use-generated-export";

const STYLESHEET_LINK = /<link rel="stylesheet" href="styles\.css"\s*\/?>/;

/**
 * Shows the saved component as its exported starter page, in a frame that
 * fills the tab. Responsive styles behave as they will in the exported code.
 * The frame is sandboxed without scripts, since the page has none.
 */
export function ComponentPreview({ source }: { source: ComponentDocument }) {
  const { state, retry } = useGeneratedExport(source, "html", "starter");

  if (state.status === "loading") {
    return (
      <div
        role="status"
        aria-label="Loading preview"
        className="h-dvh animate-pulse bg-muted"
      />
    );
  }
  if (state.status === "error") {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
        <p role="alert" className="text-sm text-destructive">
          This preview could not be generated: {state.message}
        </p>
        <button type="button" onClick={retry} className="text-sm underline">
          Try again
        </button>
      </div>
    );
  }

  const files = state.result.files;
  const page = files.find((file) => file.path === "index.html")?.content ?? "";
  const css = files.find((file) => file.path === "styles.css")?.content ?? "";
  // Inline the stylesheet so the frame needs no second request. Generated
  // values cannot contain "<", so the style text cannot close the element.
  const srcDoc = page.replace(STYLESHEET_LINK, () => `<style>${css}</style>`);

  return (
    <iframe
      title={`Preview of ${source.name}`}
      srcDoc={srcDoc}
      sandbox=""
      className="block h-dvh w-full border-0 bg-white"
    />
  );
}
