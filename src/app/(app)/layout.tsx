import { BottomNav, Sidebar } from "@/components/Nav";
import { requireUserId } from "@/lib/user";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireUserId();
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <main className="min-w-0 flex-1 pb-(--bottom-nav) md:pb-0">{children}</main>
      <BottomNav />
    </div>
  );
}
