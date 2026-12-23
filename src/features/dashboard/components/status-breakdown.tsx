import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardBreakdown } from "@/features/projects/services/projects.service";
import type { ProjectStatus } from "@/features/projects/types";

const ORDER: { status: ProjectStatus; label: string; bar: string }[] = [
  { status: "active", label: "Active", bar: "bg-primary" },
  { status: "draft", label: "Draft", bar: "bg-muted-foreground/50" },
  { status: "archived", label: "Archived", bar: "bg-border" },
];

export function StatusBreakdown({
  counts,
}: {
  counts: DashboardBreakdown["statusCounts"];
}) {
  const total = ORDER.reduce((sum, item) => sum + counts[item.status], 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Project status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {ORDER.map((item) => {
          const count = counts[item.status];
          const percent = total === 0 ? 0 : Math.round((count / total) * 100);
          return (
            <div key={item.status} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span>{item.label}</span>
                <span className="tabular-nums text-muted-foreground">
                  {count} · {percent}%
                </span>
              </div>
              <div
                role="meter"
                aria-label={`${item.label} projects`}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={count}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className={`h-full rounded-full ${item.bar}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
