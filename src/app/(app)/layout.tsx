import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-zinc-900 transition-colors">
      <Sidebar rol={session.user.rol} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <Header nombre={session.user.nombre} rol={session.user.rol} />
        <main className="flex-1 overflow-y-auto p-6 bg-gray-50 dark:bg-zinc-950 transition-colors">
          {children}
        </main>
      </div>
    </div>
  );
}
