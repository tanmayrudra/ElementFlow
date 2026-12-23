import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FRAMEWORK_LABELS } from "@/core/schema/framework";
import type { DashboardBreakdown } from "@/features/projects/services/projects.service";

export function ExportTargets({
  frameworks,
}: {
  frameworks: DashboardBreakdown["frameworkCounts"];
}) {
  const max = Math.max(1, ...frameworks.map((item) => item.count));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Export targets</CardTitle>
      </CardHeader>
      <CardContent>
        {frameworks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No export targets yet. Add a project to start exporting.
          </p>
        ) : (
          <ul className="space-y-3">
            {frameworks.map((item) => (
              <li key={item.framework} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span>{FRAMEWORK_LABELS[item.framework]}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {item.count} {item.count === 1 ? "project" : "projects"}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(item.count / max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
