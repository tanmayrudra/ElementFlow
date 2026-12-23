import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/feedback/page-header";
import { buttonVariants } from "@/components/ui/button";
import { ExportTargets } from "@/features/dashboard/components/export-targets";
import { QuickActions } from "@/features/dashboard/components/quick-actions";
import { RecentActivity } from "@/features/dashboard/components/recent-activity";
import { StatusBreakdown } from "@/features/dashboard/components/status-breakdown";
import { StatCards } from "@/features/dashboard/components/stat-cards";
import { ProjectGrid } from "@/features/projects/components/project-grid";
import {
  getDashboardBreakdown,
  getProjectStats,
  getProjects,
  getRecentActivity,
} from "@/features/projects/services/projects.service";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [stats, projects, activity, breakdown] = await Promise.all([
    getProjectStats(),
    getProjects(),
    getRecentActivity(),
    getDashboardBreakdown(),
  ]);

  const recent = projects.filter((p) => p.status !== "archived").slice(0, 3);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your projects and recent activity."
        actions={
          <Link href="/projects/new" className={buttonVariants()}>
            <Plus aria-hidden="true" />
            New project
          </Link>
        }
      />
      <StatCards stats={stats} />
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <StatusBreakdown counts={breakdown.statusCounts} />
        <ExportTargets frameworks={breakdown.frameworkCounts} />
        <QuickActions />
      </div>
      <div className="grid gap-8 xl:grid-cols-[2fr_1fr]">
        <section aria-labelledby="recent-projects" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="recent-projects" className="text-lg font-semibold">
              Recent projects
            </h2>
            <Link
              href="/projects"
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <ProjectGrid projects={recent} />
        </section>
        <RecentActivity items={activity} />
      </div>
    </>
  );
}
