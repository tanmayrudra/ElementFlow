import Link from "next/link";
import { LayoutTemplate, Plus, Settings, FolderOpen } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ACTIONS = [
  { href: "/projects/new", label: "New project", icon: Plus },
  { href: "/projects", label: "Browse projects", icon: FolderOpen },
  { href: "/templates", label: "Start from a template", icon: LayoutTemplate },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick actions</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
          {ACTIONS.map((action) => (
            <li key={action.href}>
              <Link
                href={action.href}
                className="flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
              >
                <action.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                {action.label}
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
