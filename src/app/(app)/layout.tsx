import { BottomNav, Sidebar } from "@/components/Nav";
import { ThemeToggle } from "@/components/ThemeToggle";
import { requireUserId } from "@/lib/user";

export default async function AppLayout({ children, sheet }: LayoutProps<"/"> & { sheet: React.ReactNode }) {
  await requireUserId();
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <main className="min-w-0 flex-1 pb-(--bottom-nav) md:pb-0">{children}</main>
      <ThemeToggle className="[view-transition-name:theme-toggle] absolute top-3 right-3 z-20 flex size-11 justify-center rounded-full bg-panel md:hidden" />
      <BottomNav />
      {sheet}
    </div>
  );
}
