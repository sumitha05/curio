import { BottomNav, Sidebar } from "@/components/Nav";
import { Zone } from "@/components/Zone";
import { getUserId } from "@/lib/user";

/** The frame around every page of Curio. Shared brains (/u) also open without signing in, and then have a frame of their own.
 * All other pages ask for a sign-in themselves. */
export default async function AppLayout({ children, sheet }: LayoutProps<"/"> & { sheet: React.ReactNode }) {
  if (!(await getUserId())) return children;
  return (
    <div className="flex min-h-dvh [--sidebar:204px]">
      <Sidebar />
      <main className="min-w-0 flex-1 pb-(--bottom-nav) md:pb-0">{children}</main>
      <BottomNav />
      {sheet}
      <Zone />
    </div>
  );
}
