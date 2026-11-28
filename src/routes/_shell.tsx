import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { currentUser, navItems } from "@/data/organization";
import { PrinciplesFooter } from "@/components/PrinciplesFooter";

export const Route = createFileRoute("/_shell")({
  component: ShellLayout,
});

function ShellLayout() {
  return (
    <div className="flex min-h-screen w-full">
      <aside className="flex w-64 shrink-0 flex-col border-r border-hairline bg-surface px-5 py-7">
        <Link to="/inicio" className="px-3 font-heading text-lg font-semibold tracking-tight">
          Mycelium AI
        </Link>
        <nav className="mt-10 flex flex-col gap-1">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "bg-accent font-medium !text-foreground" }}
            >
              {item.title}
            </Link>
          ))}
        </nav>
        <p className="mt-auto px-3 text-xs text-muted-foreground">Bolete · agente de operaciones</p>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-end border-b border-hairline px-10">
          <span className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{currentUser.name}</span> · {currentUser.role} · {currentUser.company}
          </span>
        </header>
        <main className="flex-1">
          <Outlet />
        </main>
        <PrinciplesFooter />
      </div>
    </div>
  );
}
