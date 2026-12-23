import type { Framework } from "@/core/schema/framework";
import type { ActivityItem, Project, ProjectStatus } from "../types";
import { SAMPLE_ACTIVITY, SAMPLE_PROJECTS } from "./sample-data";

/**
 * Data-access boundary for projects. Currently backed by static sample data;
 * replace the bodies (not the signatures) when the API/database lands.
 */

export async function getProjects(): Promise<Project[]> {
  return [...SAMPLE_PROJECTS].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
}

export async function getProject(id: string): Promise<Project | null> {
  return SAMPLE_PROJECTS.find((project) => project.id === id) ?? null;
}

export async function getProjectIds(): Promise<string[]> {
  return SAMPLE_PROJECTS.map((project) => project.id);
}

export async function getRecentActivity(): Promise<ActivityItem[]> {
  return [...SAMPLE_ACTIVITY];
}

export interface ProjectStats {
  totalProjects: number;
  activeProjects: number;
  totalComponents: number;
  exportTargets: number;
}

export async function getProjectStats(): Promise<ProjectStats> {
  const projects = SAMPLE_PROJECTS.filter((p) => p.status !== "archived");
  return {
    totalProjects: projects.length,
    activeProjects: projects.filter((p) => p.status === "active").length,
    totalComponents: projects.reduce((sum, p) => sum + p.componentCount, 0),
    exportTargets: new Set(projects.flatMap((p) => p.frameworks)).size,
  };
}

export interface DashboardBreakdown {
  statusCounts: Record<ProjectStatus, number>;
  /** Export targets across non-archived projects, most used first. */
  frameworkCounts: { framework: Framework; count: number }[];
}

export async function getDashboardBreakdown(): Promise<DashboardBreakdown> {
  const statusCounts: Record<ProjectStatus, number> = {
    draft: 0,
    active: 0,
    archived: 0,
  };
  const frameworkTally = new Map<Framework, number>();

  for (const project of SAMPLE_PROJECTS) {
    statusCounts[project.status] += 1;
    if (project.status === "archived") continue;
    for (const framework of project.frameworks) {
      frameworkTally.set(framework, (frameworkTally.get(framework) ?? 0) + 1);
    }
  }

  const frameworkCounts = [...frameworkTally.entries()]
    .map(([framework, count]) => ({ framework, count }))
    .sort((a, b) => b.count - a.count);

  return { statusCounts, frameworkCounts };
}
