"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AssetLibrary } from "@/features/assets/components/asset-library";
import { TextField, type Commit } from "./field-controls";

/**
 * A section's background image: pick an uploaded image (or upload one), or
 * paste an https URL. The value is stored as a plain URL; the renderer and the
 * CSS output wrap it in url() after checking it.
 */
export function BackgroundImageField({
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
  const [browsing, setBrowsing] = useState(false);

  return (
    <div className="space-y-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          aria-expanded={browsing}
          onClick={() => setBrowsing((open) => !open)}
          className="flex-1"
        >
          {browsing ? "Hide images" : "Upload or choose image"}
        </Button>
        {value ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            aria-label="Remove background image"
            onClick={() => void onCommit("")}
          >
            Remove
          </Button>
        ) : null}
      </div>

      {browsing ? (
        <div className="rounded-md border p-2">
          <AssetLibrary
            mode="pick"
            selectedUrl={value}
            onPick={(asset) => void onCommit(asset.url)}
            onUploaded={(asset) => void onCommit(asset.url)}
          />
        </div>
      ) : null}

      <TextField
        id={id}
        label="Image URL"
        value={value}
        placeholder="https://… or /images/…"
        overridden={overridden}
        onCommit={onCommit}
      />
    </div>
  );
}
