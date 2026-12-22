import type { Metadata } from "next";
import { Suspense } from "react";
import { parseComponentDocument } from "@/core/schema/component.schema";
import { ComponentPreview } from "@/features/code-export/components/component-preview";
import { ComponentNotFound } from "@/features/component-library/components/component-not-found";
import { getComponentDocument } from "@/features/component-library/services/component-library.service";
import { requireUser } from "@/services/auth/current-user";
import { loadComponent } from "@/services/documents/component-workspace";
import { getDocumentStore } from "@/services/documents/document-store";

export const metadata: Metadata = { title: "Preview" };

// Opened from the editor toolbar in a new tab, showing the saved document.
async function PreviewContent({
  params,
}: {
  params: PageProps<"/editor/[componentId]/preview">["params"];
}) {
  const { componentId } = await params;
  const user = await requireUser();
  const sampleRaw = await getComponentDocument(componentId);
  const sample = sampleRaw ? parseComponentDocument(sampleRaw) : null;
  const view = await loadComponent(
    getDocumentStore(),
    user.id,
    componentId,
    sample?.success ? sample.data : null,
  );
  if (!view) return <ComponentNotFound />;
  return <ComponentPreview source={view.current} />;
}

export default function PreviewPage({
  params,
}: PageProps<"/editor/[componentId]/preview">) {
  return (
    <Suspense
      fallback={
        <div role="status" aria-label="Loading preview" className="h-dvh animate-pulse bg-muted" />
      }
    >
      <PreviewContent params={params} />
    </Suspense>
  );
}
