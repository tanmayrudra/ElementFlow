import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Header for pages outside the signed-in workspace (marketing, sign-in, errors). */
export function PublicHeader() {
  return (
    <header className="shrink-0 border-b bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Brand />
        <nav aria-label="Account" className="flex items-center gap-2">
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "ghost" }), "h-10 md:h-9")}
          >
            Sign in
          </Link>
          <Link href="/register" className={cn(buttonVariants(), "h-10 md:h-9")}>
            Get started
          </Link>
        </nav>
      </div>
    </header>
  );
}
